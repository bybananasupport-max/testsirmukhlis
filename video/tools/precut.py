"""Tighten a talking-head part: cut long pauses, snapping cut points to real silence.

Usage: python3 -I precut.py <config.json>

The config lists clips (mp4 + Whisper JSON) and sentences
(clip index, first word index, last word index, corrected caption text).
Whisper word times only locate a sentence; the actual in/out points are
snapped to the surrounding silence found by ffmpeg, so no word is clipped.
Outputs a cut, constant-30fps mp4 with levelled audio, and a timeline JSON
(sentence times + cut points in the new timeline) for Remotion.
"""
import json, os, re, subprocess, sys

LEAD, TAIL, MAXGAP = 0.10, 0.18, 0.30
SIL_DB, SIL_MIN = -38, 0.12

AUDIO_CHAIN = (
    "highpass=f=80,lowpass=f=12000,afftdn=nf=-25,"
    "dynaudnorm=f=150:g=9:p=0.9:m=8:r=0.35,"
    "acompressor=threshold=-21dB:ratio=3:attack=4:release=90:makeup=1,"
    "loudnorm=I=-16:TP=-1.5:LRA=5,alimiter=limit=0.89"
)

cfg = json.load(open(sys.argv[1]))
base = os.path.dirname(os.path.abspath(sys.argv[1]))


def silences(path):
    out = subprocess.run(["ffmpeg", "-i", path, "-af", f"silencedetect=n={SIL_DB}dB:d={SIL_MIN}", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", out)]
    dur = float(re.search(r"Duration: (\d+):(\d+):([\d.]+)", out).group(3)) + 60 * int(re.search(r"Duration: (\d+):(\d+)", out).group(2))
    if len(ends) < len(starts):
        ends.append(dur)
    return list(zip(starts, ends)), dur


clip_info = []
for clip in cfg["clips"]:
    mp4 = os.path.join(base, clip["mp4"])
    sil, dur = silences(mp4)
    words = [w for seg in json.load(open(os.path.join(base, clip["json"])))["segments"] for w in seg["words"]]
    clip_info.append({"mp4": mp4, "sil": sil, "dur": dur, "words": words})


def snap_start(ci, t):
    """Speech onset for a word whisper places at t."""
    for s, e in ci["sil"]:
        if s <= t < e:
            return max(0.0, e - LEAD)
    prev = [e for s, e in ci["sil"] if e <= t and t - e <= 0.6]
    return max(0.0, (prev[-1] if prev else t - 0.15) - LEAD)


def snap_end(ci, t):
    """Speech offset for a word whisper ends at t (whisper often ends words early)."""
    for s, e in ci["sil"]:
        if s <= t < e:
            return min(ci["dur"], s + TAIL)
    nxt = [s for s, e in ci["sil"] if s > t and s - t <= 0.8]
    return min(ci["dur"], (nxt[0] if nxt else t + 0.3) + TAIL)


sent_src = []
for s in cfg["sentences"]:
    ci = clip_info[s["clip"]]
    a, b = ci["words"][s["from"]], ci["words"][s["to"]]
    st = s["in"] if "in" in s else snap_start(ci, a["start"])
    en = s["out"] if "out" in s else snap_end(ci, b["end"])
    se = min(en, s.get("speech_end", snap_end(ci, b["end"])))
    sent_src.append((s["clip"], st, en, se))

segments = []
for (c, st, en, _) in sent_src:
    if segments and segments[-1][0] == c and st - segments[-1][2] <= MAXGAP:
        segments[-1] = (c, segments[-1][1], max(en, segments[-1][2]))
    elif segments and segments[-1][0] == c and st < segments[-1][2]:
        segments[-1] = (c, segments[-1][1], max(en, segments[-1][2]))
    else:
        segments.append((c, st, en))

inputs, filters, labels = [], [], []
for ci in clip_info:
    inputs += ["-i", ci["mp4"]]
for k, (c, st, en) in enumerate(segments):
    filters.append(f"[{c}:v]trim={st:.3f}:{en:.3f},setpts=PTS-STARTPTS,fps=30[v{k}]")
    filters.append(f"[{c}:a]atrim={st:.3f}:{en:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,"
                   f"afade=t=out:st={max(0, en - st - 0.05):.3f}:d=0.05[a{k}]")
    labels.append(f"[v{k}][a{k}]")
filters.append("".join(labels) + f"concat=n={len(segments)}:v=1:a=1[vc][ac]")
grade = cfg.get("grade", "")
filters.append(f"[vc]{grade or 'null'}[vo]")
filters.append(f"[ac]{AUDIO_CHAIN}[ao]")
out = os.path.join(base, cfg["out"])
subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filters),
                "-map", "[vo]", "-map", "[ao]", "-c:v", "libx264", "-preset", "medium", "-crf", "16",
                "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", out], check=True)

offsets, t = [], 0.0
for (c, st, en) in segments:
    offsets.append((c, st, en, t))
    t += en - st


def remap(c, x):
    for (cc, st, en, o) in offsets:
        if cc == c and st - 1e-6 <= x <= en + 1e-6:
            return o + (x - st)
    raise ValueError((c, x))


timeline = {"duration": round(t, 3), "cuts": [round(o, 3) for (_, _, _, o) in offsets[1:]], "sentences": [],
            "segments": [{"clip": c, "in": round(st, 3), "out": round(en, 3)} for (c, st, en) in segments]}
for s, (c, st, en, se) in zip(cfg["sentences"], sent_src):
    ws = clip_info[c]["words"][s["from"]:s["to"] + 1]
    # word onsets in the new timeline, so visuals can land on a spoken word
    words = [round(remap(c, min(en, max(st, w["start"]))), 3) for w in ws]
    timeline["sentences"].append({"id": s["id"], "text": s["text"], "hl": s.get("hl", []),
                                  "start": round(remap(c, st), 3), "end": round(remap(c, en), 3),
                                  "speechEnd": round(remap(c, se), 3), "words": words})
json.dump(timeline, open(os.path.join(base, cfg["timeline"]), "w"), indent=1)
print(json.dumps({k: timeline[k] for k in ("duration", "cuts", "segments")}))
for s in timeline["sentences"]:
    print(f'{s["id"]:12s} {s["start"]:6.2f} {s["end"]:6.2f}')
