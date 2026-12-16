"""Compile the group deck: copy slides from several .pptx files into one base deck.

usage: python3 -I merge.py plan.json out.pptx

plan.json:
{
  "base": "Intro_q5_conclusion.pptx",          # deck the others are copied into
  "sources": {"q2": "...pptx", "extras": "...pptx"},
  "order": [["Intro - Amiinul", [["base", 1], ["base", 2]]], ...],   # sections
  "q2_presenter": {"slide": 1}                  # adds a PRESENTED BY label on Q2's cover
}
Slides are self-contained (no placeholders), so each copied slide is pointed at the
base deck's blank layout; its pictures are copied under new names, notes are dropped.
"""
import json, os, re, shutil, sys, tempfile, zipfile
from xml.sax.saxutils import escape

plan_file, out = sys.argv[1], sys.argv[2]
plan = json.load(open(plan_file))
tmp = tempfile.mkdtemp()


def unpack(src, name):
    d = os.path.join(tmp, name)
    zipfile.ZipFile(src).extractall(d)
    return d


B = unpack(plan["base"], "base")
SRC = {k: unpack(v, k) for k, v in plan["sources"].items()}

rd = lambda p: open(p, encoding="utf-8").read()
def wr(p, s):
    open(p, "w", encoding="utf-8").write(s)

pres_p = os.path.join(B, "ppt/presentation.xml")
prels_p = os.path.join(B, "ppt/_rels/presentation.xml.rels")
ct_p = os.path.join(B, "[Content_Types].xml")
pres, prels, ct = rd(pres_p), rd(prels_p), rd(ct_p)

# base slides in presentation order -> (sldId id, rId)
base_ids = re.findall(r'<p:sldId id="(\d+)" r:id="(rId\d+)"/>', pres)
rid_target = dict(re.findall(r'Id="(rId\d+)"[^>]*?Target="([^"]+)"', prels))
next_slide = 1 + max(int(re.search(r"slide(\d+)\.xml", rid_target[r]).group(1)) for _, r in base_ids)
next_rid = 1 + max(int(x) for x in re.findall(r'Id="rId(\d+)"', prels))
next_sid = 1 + max(int(i) for i, _ in base_ids)
media_dir = os.path.join(B, "ppt/media")
os.makedirs(media_dir, exist_ok=True)
next_media = 1 + max([int(m) for m in re.findall(r"image(\d+)\.", " ".join(os.listdir(media_dir)))] or [0])

# the base's blank layout: the one pptxgenjs named DEFAULT
blank_layout = None
for f in sorted(os.listdir(os.path.join(B, "ppt/slideLayouts"))):
    if f.endswith(".xml") and 'name="DEFAULT"' in rd(os.path.join(B, "ppt/slideLayouts", f)):
        blank_layout = f
assert blank_layout, "no blank layout in base"

def src_slide_files(d):
    p = rd(os.path.join(d, "ppt/presentation.xml"))
    rels = dict(re.findall(r'Id="(rId\d+)"[^>]*?Target="([^"]+)"', rd(os.path.join(d, "ppt/_rels/presentation.xml.rels"))))
    return [rels[r].split("/")[-1] for _, r in re.findall(r'<p:sldId id="(\d+)" r:id="(rId\d+)"/>', p)]

SRC_FILES = {k: src_slide_files(d) for k, d in SRC.items()}
base_by_num = {n + 1: (sid, rid) for n, (sid, rid) in enumerate(base_ids)}

def add_presenter_label(xml):
    """Q2 cover: 'PRESENTED BY' above the name, and 'Student ID:' before the ID, in Q2's style."""
    label = (
        '<p:sp><p:nvSpPr><p:cNvPr id="1049000" name="Presented By Label"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>'
        '<p:spPr><a:xfrm><a:off x="941832" y="3930000"/><a:ext cx="4480560" cy="210000"/></a:xfrm>'
        '<a:prstGeom prst="rect"/><a:noFill/></p:spPr><p:txBody><a:bodyPr anchor="ctr" bIns="18288" lIns="18288" '
        'rIns="18288" tIns="18288" wrap="square"/><a:p><a:pPr algn="l"/><a:r><a:rPr b="1" sz="900" spc="150">'
        '<a:solidFill><a:srgbClr val="2EE59D"/></a:solidFill><a:latin typeface="Aptos"/></a:rPr>'
        '<a:t>PRESENTED BY</a:t></a:r></a:p></p:txBody></p:sp>'
    )
    xml = xml.replace("</p:spTree>", label + "</p:spTree>", 1)
    # only the cover's own ID line (sz=1000), not the footer
    xml, n = re.subn(r'(<a:rPr b="0" sz="1000">.*?<a:t>)(ASK\d+)(</a:t>)', r"\1Student ID: \2\3", xml, count=1, flags=re.S)
    assert n == 1, "Q2 cover ID line not found"
    return xml

new_entries = {}  # (src, num) -> (sid, rid)
def import_slide(src, num):
    global next_slide, next_rid, next_sid, next_media, prels, ct
    d = SRC[src]
    fname = SRC_FILES[src][num - 1]
    xml = rd(os.path.join(d, "ppt/slides", fname))
    rels = rd(os.path.join(d, "ppt/slides/_rels", fname + ".rels"))
    out_rels = []
    for m in re.finditer(r"<Relationship [^>]*/>", rels):
        r = m.group(0)
        typ = re.search(r'Type="([^"]+)"', r).group(1)
        tgt = re.search(r'Target="([^"]+)"', r).group(1)
        if typ.endswith("/slideLayout"):
            r = r.replace(tgt, "../slideLayouts/" + blank_layout)
        elif typ.endswith("/notesSlide"):
            continue
        elif typ.endswith("/image") and 'TargetMode="External"' not in r:
            ext = tgt.rsplit(".", 1)[-1].lower()
            new = f"image{next_media}.{ext}"
            next_media += 1
            shutil.copy(os.path.normpath(os.path.join(d, "ppt/slides", tgt)), os.path.join(media_dir, new))
            r = r.replace(tgt, "../media/" + new)
            if f'Extension="{ext}"' not in ct:
                mime = {"jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png", "svg": "image/svg+xml", "gif": "image/gif"}[ext]
                ct = ct.replace("<Default ", f'<Default Extension="{ext}" ContentType="{mime}"/><Default ', 1)
        elif "TargetMode=\"External\"" not in r:
            raise SystemExit(f"unhandled relationship in {src} slide {num}: {typ}")
        out_rels.append(r)
    if src == "q2" and num == plan.get("q2_presenter", {}).get("slide"):
        xml = add_presenter_label(xml)
    name = f"slide{next_slide}.xml"
    next_slide += 1
    wr(os.path.join(B, "ppt/slides", name), xml)
    wr(os.path.join(B, "ppt/slides/_rels", name + ".rels"),
       '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
       + "".join(out_rels) + "</Relationships>")
    ct = ct.replace("</Types>", f'<Override PartName="/ppt/slides/{name}" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/></Types>')
    rid = f"rId{next_rid}"
    next_rid += 1
    prels = prels.replace("</Relationships>", f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/{name}"/></Relationships>')
    sid = str(next_sid)
    next_sid += 1
    return sid, rid

order, sections = [], []
for title, items in plan["order"]:
    ids = []
    for src, num in items:
        sid, rid = base_by_num[num] if src == "base" else import_slide(src, num)
        order.append((sid, rid))
        ids.append(sid)
    sections.append((title, ids))

used = {rid for _, rid in order}
for _, rid in base_ids:
    assert rid in used, f"base slide {rid} left out of the order"

lst = "<p:sldIdLst>" + "".join(f'<p:sldId id="{s}" r:id="{r}"/>' for s, r in order) + "</p:sldIdLst>"
pres = re.sub(r"<p:sldIdLst>.*?</p:sldIdLst>", lst, pres, flags=re.S)

# PowerPoint sections, one per part
sec = ('<p:ext uri="{521415D9-36F7-43E2-AB2F-B90AF26B5E84}"><p14:sectionLst xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main">'
       + "".join(
           f'<p14:section name="{escape(t, {chr(34): "&quot;"})}" id="{{6A1B3C2D-0000-4000-8000-{i:012d}}}"><p14:sldIdLst>'
           + "".join(f'<p14:sldId id="{s}"/>' for s in ids) + "</p14:sldIdLst></p14:section>"
           for i, (t, ids) in enumerate(sections, 1))
       + "</p14:sectionLst></p:ext>")
assert "sectionLst" not in pres
if "<p:extLst>" in pres:
    pres = pres.replace("<p:extLst>", "<p:extLst>" + sec, 1)
else:
    pres = pres.replace("</p:presentation>", "<p:extLst>" + sec + "</p:extLst></p:presentation>")

wr(pres_p, pres); wr(prels_p, prels); wr(ct_p, ct)

app_p = os.path.join(B, "docProps/app.xml")
if os.path.exists(app_p):
    wr(app_p, re.sub(r"<Slides>\d+</Slides>", f"<Slides>{len(order)}</Slides>", rd(app_p)))

# zip with [Content_Types].xml first
if os.path.exists(out):
    os.remove(out)
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    z.write(ct_p, "[Content_Types].xml")
    for root, _, files in os.walk(B):
        for f in sorted(files):
            p = os.path.join(root, f)
            a = os.path.relpath(p, B)
            if a != "[Content_Types].xml":
                z.write(p, a)
shutil.rmtree(tmp)
print("wrote", out, len(order), "slides,", len(sections), "sections")
