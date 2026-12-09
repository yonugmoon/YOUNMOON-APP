"""최종본의 양식 패턴 조사: 표 종류별 글자 크기, 점검표 사진 크기, 점검표 선 굵기 위치별"""
import sys, zipfile, re, collections
from lxml import etree
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
WP = '{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}'
MC = '{http://schemas.openxmlformats.org/markup-compatibility/2006}'


def txt(e):
    return ''.join(t.text or '' for t in e.iter(W + 't'))


def kind(tbl):
    rows = tbl.findall(W + 'tr')
    if not rows: return 'other'
    first = re.sub(r'\s', '', txt(rows[0]))
    c0 = rows[0].findall(W + 'tc')
    if len(rows) == 1 and len(c0) >= 2 and re.fullmatch(r'[ⅠⅡⅢⅣⅤⅥⅦ]', txt(c0[0]).strip()): return 'title'
    if '점검자' in first and '설치위치' in first: return 'checklist'
    if c0 and re.sub(r'\s', '', txt(c0[0])).startswith('현황사진'): return 'checklist2'
    if '설비(시스템)구성' in first or '설비구성' in first: return 'status'
    if '상호(명칭)' in first: return 'summary'
    if '이상상황' in first: return 'action'
    return 'other'


def flat(p):
    for e in p:
        if e.tag == W + 'sdt': yield from flat(e.find(W + 'sdtContent'))
        else: yield e


def main(path):
    z = zipfile.ZipFile(path)
    doc = etree.fromstring(z.read('word/document.xml'))
    body = doc.find(W + 'body')
    sz = collections.defaultdict(collections.Counter)
    ext = collections.Counter()
    bord = collections.defaultdict(collections.Counter)
    head = '표지'
    for el in flat(body):
        if el.tag == W + 'p':
            t = txt(el).strip()
            if re.match(r'^(\d+(-\d+)?[.)]|\(\d+(-\d+)?\))', t): head = t[:30]
            continue
        if el.tag != W + 'tbl': continue
        k = kind(el)
        for r in el.iter(W + 'r'):
            if not txt(r).strip(): continue
            s = r.find(W + 'rPr/' + W + 'sz')
            sz[k][s.get(W + 'val') if s is not None else 'style'] += 1
        if k in ('checklist', 'checklist2'):
            for e in el.iter(WP + 'extent'):
                ext['%.1fx%.1f' % (int(e.get('cx')) / 360000, int(e.get('cy')) / 360000)] += 1
            rows = el.findall(W + 'tr')
            for ri, tr in enumerate(rows):
                tcs = tr.findall(W + 'tc')
                for ci, tc in enumerate(tcs):
                    b = tc.find(W + 'tcPr/' + W + 'tcBorders')
                    if b is None: continue
                    for side in b:
                        nm = side.tag.replace(W, '')
                        pos = {'top': 'outer' if ri == 0 else 'inner', 'bottom': 'outer' if ri == len(rows) - 1 else 'inner',
                               'left': 'outer' if ci == 0 else 'inner', 'right': 'outer' if ci == len(tcs) - 1 else 'inner'}.get(nm, 'x')
                        bord[k + ':' + nm + ':' + pos]['%s/%s' % (side.get(W + 'val'), side.get(W + 'sz'))] += 1
    print('## 표 종류별 글자 크기(half-pt)')
    for k, c in sz.items(): print(' ', k, c.most_common(6))
    print('## 점검표 사진 크기', ext.most_common(8))
    print('## 점검표 선 (위치별)')
    for k in sorted(bord): print(' ', k, bord[k].most_common(4))


main(sys.argv[1])
