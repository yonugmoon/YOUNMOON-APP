"""원본 → 최종본 비교: 사람이 실제로 고친 것을 항목별로 요약
usage: python3 tools/compare_final.py 원본.docx 최종본.docx  (필요: pip install lxml)"""
import sys, zipfile, hashlib, re, collections, difflib
from lxml import etree

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
A_ = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
WP = '{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}'
MC = '{http://schemas.openxmlformats.org/markup-compatibility/2006}'
R = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'


def load(path):
    z = zipfile.ZipFile(path)
    d = {}
    d['doc'] = etree.fromstring(z.read('word/document.xml'))
    d['parts'] = {n: etree.fromstring(z.read(n)) for n in z.namelist() if re.match(r'word/(header|footer)\d*\.xml$', n)}
    d['media'] = {n: hashlib.sha1(z.read(n)).hexdigest() for n in z.namelist() if n.startswith('word/media/')}
    d['rels'] = etree.fromstring(z.read('word/_rels/document.xml.rels'))
    return d


def txt(e):
    return ''.join(t.text or '' for t in e.iter(W + 't') if not any(a.tag == MC + 'Fallback' for a in t.iterancestors()))


def flat(p):
    for e in p:
        if e.tag == W + 'sdt':
            yield from flat(e.find(W + 'sdtContent'))
        else:
            yield e


def blocks(d):
    body = d['doc'].find(W + 'body')
    out = []
    for el in flat(body):
        tag = el.tag.replace(W, '')
        if tag == 'p':
            out.append(('P', txt(el).strip()))
        elif tag == 'tbl':
            rows = el.findall(W + 'tr')
            out.append(('T', ' | '.join(txt(c).strip()[:12] for c in rows[0].findall(W + 'tc')) if rows else ''))
    return out


def sects(d):
    res = []
    for sp in d['doc'].iter(W + 'sectPr'):
        m = sp.find(W + 'pgMar')
        res.append({k: m.get(W + k) for k in ('top', 'bottom', 'left', 'right', 'header', 'footer')} if m is not None else {})
    return res


def stats(d):
    s = collections.OrderedDict()
    doc = d['doc']
    s['fill'] = collections.Counter((x.get(W + 'fill') or '').upper() for x in doc.iter(W + 'shd') if x.getparent().tag == W + 'tcPr')
    s['font'] = collections.Counter(v for rf in doc.iter(W + 'rFonts') for k in ('ascii', 'eastAsia') for v in [rf.get(W + k)] if v)
    s['sz'] = collections.Counter(x.get(W + 'val') for x in doc.iter(W + 'sz') if x.getparent().tag == W + 'rPr')
    s['tblJc'] = collections.Counter((t.find(W + 'tblPr/' + W + 'jc').get(W + 'val') if t.find(W + 'tblPr/' + W + 'jc') is not None else '-') for t in doc.iter(W + 'tbl'))
    s['tblW'] = collections.Counter((t.find(W + 'tblPr/' + W + 'tblW').get(W + 'w') if t.find(W + 'tblPr/' + W + 'tblW') is not None else '-') for t in doc.iter(W + 'tbl'))
    s['border'] = collections.Counter('%s/%s' % (b.get(W + 'val'), b.get(W + 'sz')) for bs in doc.iter(W + 'tcBorders') for b in bs)
    s['extent'] = collections.Counter('%.1fx%.1f' % (int(e.get('cx')) / 360000, int(e.get('cy')) / 360000) for e in doc.iter(WP + 'extent'))
    s['lnFill'] = collections.Counter(etree.tostring(f).decode()[:120] for ln in doc.iter(A_ + 'ln') for f in ln if f.tag in (A_ + 'solidFill',))
    s['bold'] = sum(1 for _ in doc.iter(W + 'b'))
    s['blip'] = sum(1 for _ in doc.iter(A_ + 'blip'))
    return s


def main(a, b):
    A, B = load(a), load(b)
    print('### 섹션 여백')
    for i, (x, y) in enumerate(zip(sects(A), sects(B))):
        if x != y: print(' sec', i, x, '→', y)
    print(' sections', len(sects(A)), '→', len(sects(B)))
    print('### 머릿글/바닥글')
    for n in sorted(set(A['parts']) | set(B['parts'])):
        ea, eb = A['parts'].get(n), B['parts'].get(n)
        f = lambda e: None if e is None else (sum(1 for _ in e.iter(A_ + 'blip')), 'PAGE' in etree.tostring(e).decode(), txt(e)[:40])
        if f(ea) != f(eb): print(' ', n, f(ea), '→', f(eb))
    print('### 통계 변화')
    sa, sb = stats(A), stats(B)
    for k in sa:
        if sa[k] == sb[k]: continue
        if isinstance(sa[k], collections.Counter):
            keys = sorted(set(sa[k]) | set(sb[k]), key=lambda x: -(sa[k][x] + sb[k][x]))
            ch = ['%s:%d→%d' % (x, sa[k][x], sb[k][x]) for x in keys if sa[k][x] != sb[k][x]]
            print(' ', k, ' '.join(ch[:14]))
        else:
            print(' ', k, sa[k], '→', sb[k])
    print('### 사진(media)')
    ha, hb = collections.Counter(A['media'].values()), collections.Counter(B['media'].values())
    print('  files', len(A['media']), '→', len(B['media']), ' only-orig', sum((ha - hb).values()), ' only-final', sum((hb - ha).values()))
    print('### 본문 글 변화')
    ba, bb = blocks(A), blocks(B)
    sm = difflib.SequenceMatcher(None, ba, bb, autojunk=False)
    n = 0
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == 'equal': continue
        for k in range(max(i2 - i1, j2 - j1)):
            x = ba[i1 + k] if i1 + k < i2 else None
            y = bb[j1 + k] if j1 + k < j2 else None
            if x and y and x[0] == y[0] == 'P' and x[1] and y[1]:
                # 글자 단위 변화만 표시
                d = [(o, x[1][p:q], y[1][r:s]) for o, p, q, r, s in difflib.SequenceMatcher(None, x[1], y[1]).get_opcodes() if o != 'equal']
                print('  ~', repr(x[1][:70]), '::', d[:4])
            else:
                print('  ', op[0], repr(x[1][:70]) if x else '', '→', repr(y[1][:70]) if y else '', (x or y)[0])
            n += 1
            if n > 160: print('  …'); return


main(sys.argv[1], sys.argv[2])
