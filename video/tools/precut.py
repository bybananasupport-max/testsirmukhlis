"""Tighten a talking-head part: cut long pauses using Whisper word timestamps.

Usage: python3 -I precut.py <config.json>

The config lists clips (wav+json from Whisper, source mp4) and sentences
(clip index, first word index, last word index, corrected caption text).
Outputs a cut, constant-30fps mp4 with cleaned audio, and a timeline JSON
(sentence times + cut points in the new timeline) for Remotion.
"""
import json, subprocess, sys, os

PRE, POST, MAXGAP = 0.12, 0.22, 0.32

cfg = json.load(open(sys.argv[1]))
base = os.path.dirname(os.path.abspath(sys.argv[1]))

segments = []  # (clip, start, end)
sent_src = []
for s in cfg["sentences"]:
    clip = cfg["clips"][s["clip"]]
    words = [w for seg in json.load(open(os.path.join(base, clip["json"])))["segments"] for w in seg["words"]]
    a, b = words[s["from"]], words[s["to"]]
    st, en = max(0, a["start"] - PRE), b["end"] + POST
    st += s.get("trimStart", 0)
    en += s.get("extendEnd", 0)
    sent_src.append((s["clip"], st, en))

# merge consecutive sentences in the same clip whose gap is short
for (c, st, en) in sent_src:
    if segments and segments[-1][0] == c and st - segments[-1][2] <= MAXGAP:
        segments[-1] = (c, segments[-1][1], max(en, segments[-1][2]))
    else:
        segments.append((c, st, en))

# build ffmpeg filter graph
inputs, filters, labels = [], [], []
for i, clip in enumerate(cfg["clips"]):
    inputs += ["-i", os.path.join(base, clip["mp4"])]
for k, (c, st, en) in enumerate(segments):
    filters.append(f"[{c}:v]trim={st:.3f}:{en:.3f},setpts=PTS-STARTPTS,fps=30[v{k}]")
    filters.append(
        f"[{c}:a]atrim={st:.3f}:{en:.3f},asetpts=PTS-STARTPTS,"
        f"afade=t=in:d=0.03,afade=t=out:st={max(0,en-st-0.04):.3f}:d=0.04[a{k}]"
    )
    labels.append(f"[v{k}][a{k}]")
filters.append("".join(labels) + f"concat=n={len(segments)}:v=1:a=1[vc][ac]")
filters.append("[ac]highpass=f=80,afftdn=nf=-25,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,loudnorm=I=-16:TP=-1.5:LRA=7[ao]")
out = os.path.join(base, cfg["out"])
subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filters),
                "-map", "[vc]", "-map", "[ao]", "-c:v", "libx264", "-preset", "medium", "-crf", "16",
                "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", out], check=True)

# map sentence times into the new timeline
offsets, t = [], 0.0
for (c, st, en) in segments:
    offsets.append((c, st, en, t))
    t += en - st
def remap(c, x):
    for (cc, st, en, o) in offsets:
        if cc == c and st - 1e-6 <= x <= en + 1e-6:
            return o + (x - st)
    raise ValueError((c, x))

timeline = {"duration": round(t, 3), "cuts": [round(o, 3) for (_, _, _, o) in offsets[1:]], "sentences": []}
for s, (c, st, en) in zip(cfg["sentences"], sent_src):
    timeline["sentences"].append({"id": s["id"], "text": s["text"], "hl": s.get("hl", []),
                                  "start": round(remap(c, st), 3), "end": round(remap(c, en), 3)})
json.dump(timeline, open(os.path.join(base, cfg["timeline"]), "w"), indent=1)
print(json.dumps(timeline, indent=1))
