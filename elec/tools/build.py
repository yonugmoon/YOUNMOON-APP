#!/usr/bin/env python3
"""전기안전 점검 앱 빌드 스크립트.

1) 원본 직무고시 점검결과 엑셀(채워진 파일)에서 입력값을 지워 빈 템플릿을 만든다.
   - 셀 서식·병합·인쇄설정·메모·텍스트상자는 그대로 둔다.
   - 별지7호 사진과 별지1호 서명 이미지는 흰 placeholder로 바꾼다.
2) 템플릿(base64), JSZip, 사진 슬롯 정보를 src/app.html에 넣어
   인터넷 없이 동작하는 단일 HTML(../전기안전점검.html)을 만든다.

사용: python3 elec/tools/build.py <원본.xlsx>
      (원본을 생략하면 elec/template/blank_template.xlsx 를 그대로 사용)
"""
import base64, io, json, re, sys, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = ROOT / "template" / "blank_template.xlsx"
SLOTS = ROOT / "template" / "slots.json"
SRC = ROOT / "src"
OUT = ROOT / "전기안전점검.html"

# ---- 지울 입력 셀 (시트 파일 기준) -------------------------------------------
def rng(a, b):
    """'B13','G23' -> 셀 목록"""
    def sp(r):
        m = re.match(r"([A-Z]+)(\d+)", r)
        return m.group(1), int(m.group(2))
    c1, r1 = sp(a); c2, r2 = sp(b)
    cols = [chr(c) for c in range(ord(c1), ord(c2) + 1)]
    return [f"{c}{r}" for r in range(r1, r2 + 1) for c in cols]

CLEAR = {
    "sheet2.xml": ["C2", "C3", "C4"] + rng("A7", "M60"),            # 주요정비내역
    "sheet3.xml": rng("A4", "L60"),                                   # 미정비내역 관리
    "sheet4.xml": ["D4", "Q5", "Q6", "E8", "G8", "K8", "M8", "Q8", "E9", "K9", "Q9",
                   "O15", "O19", "O23", "Q27", "S27", "P28", "P29", "P30", "R30"]
                  + rng("D15", "H30") + rng("J15", "N30") + rng("Q15", "S26")
                  + rng("B35", "B39"),                               # 별지1
    "sheet5.xml": ["C4", "C7", "K6", "K7"] + rng("B13", "M23") + rng("B32", "M42")
                  + rng("B48", "M62"),                               # 별지2
    "sheet6.xml": ["C5", "H7", "H8", "C8"] + rng("C11", "C19") + rng("G11", "G16")
                  + ["I17", "I18", "I19", "D21", "I21", "D22", "I22", "D36", "I36",
                     "D37", "I37", "D38", "G38", "J38", "C39"]
                  + rng("E24", "E33") + rng("J24", "J33"),            # 별지6
    "sheet7.xml": ["B4", "C4", "C6", "M5", "M6"],                    # 별지7 (블록은 아래)
    "sheet8.xml": ["B5", "C5", "C8", "M7", "M8"] + rng("C12", "O23"),  # 별지8
}
BLOCKS7 = [8, 27, 48, 74, 100, 126, 152, 178, 204, 230]
for s in BLOCKS7:
    CLEAR["sheet7.xml"] += [f"C{s}", f"I{s}", f"M{s}", f"M{s+4}", f"E{s+8}", f"H{s+8}",
                            f"K{s+8}", f"N{s+8}", f"B{s+15}"]

# 양식 문구 오타 수정 (sharedStrings)
TYPO = [("절연자항", "절연저항"), ("접지뢰호", "접지회로"), ("절연저항측증", "절연저항측정")]

CELL_RE = r'<c r="{ref}"(?P<attrs>[^>]*?)(?:/>|>(?P<body>.*?)</c>)'


def clear_cells(xml, refs):
    for ref in refs:
        m = re.search(CELL_RE.format(ref=ref), xml, re.S)
        if not m:
            continue
        s = re.search(r'\ss="(\d+)"', m.group("attrs"))
        new = f'<c r="{ref}"' + (f' s="{s.group(1)}"' if s else "") + "/>"
        xml = xml[:m.start()] + new + xml[m.end():]
    return xml


def white_jpeg(w, h, text=None):
    from PIL import Image, ImageDraw
    im = Image.new("RGB", (w, h), (255, 255, 255))
    if text:
        d = ImageDraw.Draw(im)
        d.rectangle([2, 2, w - 3, h - 3], outline=(225, 225, 225), width=2)
    b = io.BytesIO(); im.save(b, "JPEG", quality=70)
    return b.getvalue()


def build_template(src_xlsx):
    zin = zipfile.ZipFile(src_xlsx)
    files = {n: zin.read(n) for n in zin.namelist()}

    # 1. 입력 셀 비우기
    for sheet, refs in CLEAR.items():
        p = f"xl/worksheets/{sheet}"
        files[p] = clear_cells(files[p].decode("utf-8"), refs).encode("utf-8")

    # 2. 오타 수정
    ss = files["xl/sharedStrings.xml"].decode("utf-8")
    for a, b in TYPO:
        ss = ss.replace(a, b)
    files["xl/sharedStrings.xml"] = ss.encode("utf-8")

    # 3. calcChain 제거 + 열 때 재계산
    files.pop("xl/calcChain.xml", None)
    rels = files["xl/_rels/workbook.xml.rels"].decode()
    rels = re.sub(r'<Relationship [^>]*calcChain[^>]*/>', "", rels)
    files["xl/_rels/workbook.xml.rels"] = rels.encode()
    ct = files["[Content_Types].xml"].decode()
    ct = re.sub(r'<Override PartName="/xl/calcChain.xml"[^>]*/>', "", ct)
    files["[Content_Types].xml"] = ct.encode()
    wb = files["xl/workbook.xml"].decode()
    wb = re.sub(r'<calcPr([^>]*)/>', lambda m: '<calcPr' + m.group(1) + ' fullCalcOnLoad="1"/>'
                if "fullCalcOnLoad" not in m.group(1) else m.group(0), wb)
    files["xl/workbook.xml"] = wb.encode()

    # 4. 별지7 사진: 한 그림(rId10)이 두 블록에 겹쳐 쓰인 것을 분리하고 placeholder로 교체
    d3 = files["xl/drawings/drawing3.xml"].decode()
    r3 = files["xl/drawings/_rels/drawing3.xml.rels"].decode()
    anchors = re.findall(r'<xdr:twoCellAnchor.*?</xdr:twoCellAnchor>', d3, re.S)
    seen, newd3 = set(), d3
    next_id, next_img = 20, 22
    for a in anchors:
        rid = re.search(r'r:embed="(\w+)"', a).group(1)
        if rid in seen:
            nid = f"rId{next_id}"; next_id += 1
            img = f"image{next_img}.jpg"; next_img += 1
            r3 = r3.replace("</Relationships>",
                            f'<Relationship Id="{nid}" Type="http://schemas.openxmlformats.org/'
                            f'officeDocument/2006/relationships/image" Target="../media/{img}"/>'
                            "</Relationships>")
            files[f"xl/media/{img}"] = b""
            na = a.replace(f'r:embed="{rid}"', f'r:embed="{nid}"')
            newd3 = newd3.replace(a, na, 1)
            rid = nid
        seen.add(rid)
    files["xl/drawings/drawing3.xml"] = newd3.encode()
    files["xl/drawings/_rels/drawing3.xml.rels"] = r3.encode()

    relmap = dict(re.findall(r'Id="(\w+)"[^>]*Target="\.\./media/([^"]+)"', r3))
    slots7 = []
    for a in re.findall(r'<xdr:twoCellAnchor.*?</xdr:twoCellAnchor>', newd3, re.S):
        row = int(re.search(r'<xdr:from>.*?<xdr:row>(\d+)</xdr:row>', a, re.S).group(1))
        col = int(re.search(r'<xdr:from><xdr:col>(\d+)</xdr:col>', a, re.S).group(1))
        cx, cy = map(int, re.search(r'<a:ext cx="(\d+)" cy="(\d+)"/>', a).groups())
        rid = re.search(r'r:embed="(\w+)"', a).group(1)
        slots7.append({"row": row, "col": col, "media": "xl/media/" + relmap[rid], "cx": cx, "cy": cy})
    slots7.sort(key=lambda s: (s["row"], s["col"]))
    blocks = []
    for s in BLOCKS7:
        inb = [x for x in slots7 if s + 9 <= x["row"] <= s + 12]
        inb.sort(key=lambda x: x["col"])
        blocks.append({"real": inb[0], "thermal": inb[1]})
    for b in blocks:
        for k in ("real", "thermal"):
            sl = b[k]
            w = 640; h = max(1, round(w * sl["cy"] / sl["cx"]))
            files[sl["media"]] = white_jpeg(w, h, True)

    # 5. 별지1 서명 이미지 -> 흰 이미지
    d2 = files["xl/drawings/drawing2.xml"].decode()
    r2 = files["xl/drawings/_rels/drawing2.xml.rels"].decode()
    rel2 = dict(re.findall(r'Id="(\w+)"[^>]*Target="\.\./media/([^"]+)"', r2))
    sign = []
    for a in re.findall(r'<xdr:twoCellAnchor.*?</xdr:twoCellAnchor>', d2, re.S):
        row = int(re.search(r'<xdr:from>.*?<xdr:row>(\d+)</xdr:row>', a, re.S).group(1))
        cx, cy = map(int, re.search(r'<a:ext cx="(\d+)" cy="(\d+)"/>', a).groups())
        rid = re.search(r'r:embed="(\w+)"', a).group(1)
        sign.append({"row": row, "media": "xl/media/" + rel2[rid], "cx": cx, "cy": cy})
    sign.sort(key=lambda s: s["row"])
    for sl in sign:
        w = 300; h = max(1, round(w * sl["cy"] / sl["cx"]))
        files[sl["media"]] = white_jpeg(w, h)

    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        # [Content_Types].xml 먼저
        order = ["[Content_Types].xml"] + [n for n in files if n != "[Content_Types].xml"]
        for n in order:
            z.writestr(n, files[n])
    TEMPLATE.parent.mkdir(parents=True, exist_ok=True)
    TEMPLATE.write_bytes(out.getvalue())
    SLOTS.write_text(json.dumps({"blocks7": blocks, "sign1": {"confirm": sign[0], "inspect": sign[1]}},
                                ensure_ascii=False, indent=1))
    print("template:", TEMPLATE, len(out.getvalue()), "bytes")


def build_html():
    html = (SRC / "app.html").read_text(encoding="utf-8")
    jszip = (SRC / "jszip.min.js").read_text(encoding="utf-8")
    b64 = base64.b64encode(TEMPLATE.read_bytes()).decode()
    slots = SLOTS.read_text(encoding="utf-8")
    html = html.replace("/*__JSZIP__*/", lambda_safe(jszip))
    html = html.replace("__TEMPLATE_B64__", b64)
    html = html.replace("/*__SLOTS__*/null", slots)
    OUT.write_text(html, encoding="utf-8")
    print("app:", OUT, len(html.encode()), "bytes")


def lambda_safe(s):
    return s.replace("</script", "<\\/script")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        build_template(sys.argv[1])
    build_html()
