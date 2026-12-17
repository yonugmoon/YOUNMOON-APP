/*!
 * KTQA core — 정보통신설비 유지보수·관리 / 성능점검 결과서(DOCX) 자동 검수·수정 엔진
 * 브라우저 전용 (DOMParser / XMLSerializer / JSZip / crypto.subtle 사용)
 */
(function (root) {
  'use strict';

  const NS = {
    w: 'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
    r: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
    a: 'http://schemas.openxmlformats.org/drawingml/2006/main',
    wp: 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing',
    pr: 'http://schemas.openxmlformats.org/package/2006/relationships',
    ct: 'http://schemas.openxmlformats.org/package/2006/content-types',
    xml: 'http://www.w3.org/XML/1998/namespace',
  };
  const W = NS.w;
  const CM = 360000; // EMU per cm
  const VERSION = '2026.12.18';   // 화면·보고서에 표시 (규칙이 바뀌면 올림)

  // ───────────────────────── 기준값(설정) ─────────────────────────
  const DEFAULTS = {
    page: { w: 11906, h: 16838 },                    // A4
    margin: { top: 1418, bottom: 1134, left: 1077, right: 1077, footer: 0 }, // 2.5 / 2 / 1.9 / 1.9 cm, 바닥글 0
    tableWidth: 9752,                                 // 본문 폭(=21-1.9-1.9cm)
    labelFill: 'E5E5E5',
    tableFontSz: 20,                                  // 10pt (half-point)
    statusContentSz: 20,                              // 현황표 내용 칸 글자 크기 (요청 기준 10pt. 최종본 10건 중 8건은 9pt — 화면 설정에서 바꿀 수 있음)
    borderSz: 4,                                      // 0.5pt
    gridTol: 113,                                     // 눈금 맞춤 허용오차 0.2cm (twip)
    gridVisible: 20,                                  // 이보다 작은 눈금 차이(0.035cm)는 눈에 안 보임 → 알림 없이 함께 정렬
    centerVisible: 113,                               // 가운데 정렬이 아니어도 위치 차이가 0.2cm 미만이면(전체 폭 표) 알림 없이 정렬만 맞춤
    perfRemarkPt: 0,                                  // 성능점검표 머리줄·아래쪽 비고 글자 크기(pt). 0 = 표 글자 크기와 같게(10pt)
    dot: 'auto',                                      // 유지보수·관리 가운뎃점: 'auto' = 문서에서 가장 많이 쓴 점으로 통일 (작성자마다 · / ∙ 가 달라서)
    font: '맑은 고딕',
    allowedFonts: ['맑은 고딕', 'Malgun Gothic', 'Cambria Math', 'Symbol', 'Wingdings', 'Wingdings 2', 'Wingdings 3',
      'MS Gothic', 'MS 고딕', 'Segoe UI Symbol', 'Segoe UI Emoji', 'Times New Roman'],
    imgWidthCm: 17,
    imgHeightsCm: [10, 22.3],
    imgFixMaxDistort: 0.2,
    imgForce: true,                                   // 상세도 그림은 비율이 달라도 기준 크기로 맞춤 (최종 제출본과 같게)
    keepPageLayout: true,                             // 쪽 배치 지키기: 줄이 늘어나는 글자 키우기·그림 키우기는 하지 않고, 길어진 표는 빈 줄로 상쇄
    imgTallCm: 15,                                    // 원래 높이가 이보다 크면 17×22.3, 아니면 17×10
    photoCm: [7.2, 9.3],                              // 점검표 현황사진 (가로×세로, 최종 제출본 기준)
    borderSizesOk: [3, 4, 8, 9, 12],                  // 점검표에 쓰는 선 굵기(1/8pt): 0.375/0.5/1/1.125/1.5pt — 양식의 굵은 테두리는 유지
    // 성능점검 결과서 표지는 진한 배경 위 흰 실선
    titleLineXmlPerf: '<a:solidFill xmlns:a="' + NS.a + '"><a:schemeClr val="bg1"/></a:solidFill>',
    titleLineXml: '<a:solidFill xmlns:a="' + NS.a + '"><a:schemeClr val="tx2"><a:lumMod val="50000"/><a:lumOff val="50000"/></a:schemeClr></a:solidFill>',
    ignoreNames: ['kt수서빌딩'],                       // 고객사명 비교에서 뺄 이름(회사 주소 등)
    typos: [
      ['적합 ㅇ', '적합 ○'],
      ['적합 o,', '적합 ○,'],
      ['접지저향', '접지저항'],
      ['정보통신 설비 유지', '정보통신설비 유지'],
      ['점검 결과서', '점검결과서'],
      ['메인 케이블', '메인케이블'],
    ],
    rules: {
      layout: true, pageNumber: true, headerLogo: true, titleLine: true, titleTable: true,
      toc: true, tocFields: true, dot: true, typo: true, fill: true, tableCenter: true,
      grid: true, statusFont: true, checklist: true, dotted: true, remark: true, remarkValue: true, image: true,
      contact: true, layoutGuard: true, photoDup: true, photoLabel: true, photoSimilar: false, font: true, photoSize: true, address: true, mark: true,
    },
  };

  const RULES = {
    layout: '페이지 레이아웃(용지·여백·바닥글 위치)',
    pageNumber: '페이지번호(바닥글)',
    headerLogo: '머릿글 로고(kt MOS + 고객사)',
    titleLine: '타이틀 실선 색상',
    titleTable: '장 제목표 서식',
    toc: '목차 제목·페이지',
    tocFields: '목차 페이지 자동갱신',
    dot: '유지보수·관리 표기',
    typo: '오타·고객사명',
    fill: '음영 색상(#E5E5E5)',
    tableCenter: '표 위치(가운데 정렬)',
    grid: '표 하단 눈금 맞춤',
    statusFont: '현황표 폰트(10)·굵기 해제',
    checklist: '점검표 크기·선',
    dotted: '점검표 실선→점선',
    mark: '점검결과 표시 통일(○, X 검정·보통)',
    remark: '비고 칸(폰트 10, 머리칸 #E5E5E5)',
    remarkValue: '점검표 비고 칸 수치값 지우기(접지저항·조도 등)',
    image: '상세도 그림 크기(17×10 / 17×22.3)',
    photoSize: '점검표 사진 크기(7.2×9.3)',
    address: '주소 표기(광역시·특별시)',
    contact: '연락처',
    layoutGuard: '쪽 배치 지키기(고친 뒤 길어진 표는 빈 줄로 상쇄)',
    photoDup: '점검표 사진 중복',
    photoLabel: '현황사진 속 국소명·건물명(사진 글자 읽기)',
    photoSimilar: '유사 사진(재저장 의심, 실험적)',
    font: '글꼴',
  };

  // ───────────────────────── XML 유틸 ─────────────────────────
  const ORDER = {
    rPr: ['rStyle', 'rFonts', 'b', 'bCs', 'i', 'iCs', 'caps', 'smallCaps', 'strike', 'dstrike', 'outline', 'shadow', 'emboss', 'imprint',
      'noProof', 'snapToGrid', 'vanish', 'webHidden', 'color', 'spacing', 'w', 'kern', 'position', 'sz', 'szCs', 'highlight', 'u', 'effect',
      'bdr', 'shd', 'fitText', 'vertAlign', 'rtl', 'cs', 'em', 'lang', 'eastAsianLayout', 'specVanish', 'oMath'],
    pPr: ['pStyle', 'keepNext', 'keepLines', 'pageBreakBefore', 'framePr', 'widowControl', 'numPr', 'suppressLineNumbers', 'pBdr', 'shd',
      'tabs', 'suppressAutoHyphens', 'kinsoku', 'wordWrap', 'overflowPunct', 'topLinePunct', 'autoSpaceDE', 'autoSpaceDN', 'bidi',
      'adjustRightInd', 'snapToGrid', 'spacing', 'ind', 'contextualSpacing', 'mirrorIndents', 'suppressOverlap', 'jc', 'textDirection',
      'textAlignment', 'textboxTightWrap', 'outlineLvl', 'divId', 'cnfStyle', 'rPr', 'sectPr', 'pPrChange'],
    tcPr: ['cnfStyle', 'tcW', 'gridSpan', 'hMerge', 'vMerge', 'tcBorders', 'shd', 'noWrap', 'tcMar', 'textDirection', 'tcFitText', 'vAlign', 'hideMark'],
    tblPr: ['tblStyle', 'tblpPr', 'tblOverlap', 'bidiVisual', 'tblStyleRowBandSize', 'tblStyleColBandSize', 'tblW', 'jc', 'tblCellSpacing',
      'tblInd', 'tblBorders', 'shd', 'tblLayout', 'tblCellMar', 'tblLook', 'tblCaption', 'tblDescription'],
    trPr: ['cnfStyle', 'divId', 'gridBefore', 'gridAfter', 'wBefore', 'wAfter', 'cantSplit', 'trHeight', 'tblHeader', 'tblCellSpacing', 'jc', 'hidden'],
    tcBorders: ['top', 'start', 'left', 'bottom', 'end', 'right', 'insideH', 'insideV', 'tl2br', 'tr2bl'],
    sectPr: ['headerReference', 'footerReference', 'footnotePr', 'endnotePr', 'type', 'pgSz', 'pgMar', 'paperSrc', 'pgBorders', 'lnNumType',
      'pgNumType', 'cols', 'formProt', 'vAlign', 'noEndnote', 'titlePg', 'textDirection', 'bidi', 'rtlGutter', 'docGrid', 'printerSettings', 'sectPrChange'],
    settings: ['writeProtection', 'view', 'zoom', 'removePersonalInformation', 'removeDateAndTime', 'doNotDisplayPageBoundaries',
      'displayBackgroundShape', 'printPostScriptOverText', 'printFractionalCharacterWidth', 'printFormsData', 'embedTrueTypeFonts',
      'embedSystemFonts', 'saveSubsetFonts', 'saveFormsData', 'mirrorMargins', 'alignBordersAndEdges', 'bordersDoNotSurroundHeader',
      'bordersDoNotSurroundFooter', 'gutterAtTop', 'hideSpellingErrors', 'hideGrammaticalErrors', 'activeWritingStyle', 'proofState',
      'formsDesign', 'attachedTemplate', 'linkStyles', 'stylePaneFormatFilter', 'stylePaneSortMethod', 'documentType', 'mailMerge',
      'revisionView', 'trackRevisions', 'doNotTrackMoves', 'doNotTrackFormatting', 'documentProtection', 'autoFormatOverride',
      'styleLockTheme', 'styleLockQFSet', 'defaultTabStop', 'autoHyphenation', 'consecutiveHyphenLimit', 'hyphenationZone',
      'doNotHyphenateCaps', 'showEnvelope', 'summaryLength', 'clickAndTypeStyle', 'defaultTableStyle', 'evenAndOddHeaders',
      'bookFoldRevPrinting', 'bookFoldPrinting', 'bookFoldPrintingSheets', 'drawingGridHorizontalSpacing', 'drawingGridVerticalSpacing',
      'displayHorizontalDrawingGridEvery', 'displayVerticalDrawingGridEvery', 'doNotUseMarginsForDrawingGridOrigin',
      'drawingGridHorizontalOrigin', 'drawingGridVerticalOrigin', 'doNotShadeFormData', 'noPunctuationKerning', 'characterSpacingControl',
      'printTwoOnOne', 'strictFirstAndLastChars', 'noLineBreaksAfter', 'noLineBreaksBefore', 'savePreviewPicture',
      'doNotValidateAgainstSchema', 'saveInvalidXml', 'ignoreMixedContent', 'alwaysShowPlaceholderText', 'doNotDemarcateInvalidXml',
      'saveXmlDataOnly', 'useXSLTWhenSaving', 'saveThroughXslt', 'showXMLTags', 'alwaysMergeEmptyNamespace', 'updateFields',
      'hdrShapeDefaults', 'footnotePr', 'endnotePr', 'compat', 'docVars', 'rsids', 'mathPr', 'attachedSchema', 'themeFontLang',
      'clrSchemeMapping', 'doNotIncludeSubdocsInStats', 'doNotAutoCompressPictures', 'forceUpgrade', 'captions', 'readModeInkLockDown',
      'smartTagType', 'schemaLibrary', 'shapeDefaults', 'doNotEmbedSmartTags', 'decimalSymbol', 'listSeparator'],
  };

  const isEl = (n) => n && n.nodeType === 1;
  const ln = (n) => n.localName;
  function kids(el, name, ns) {
    const out = [];
    if (!el) return out;
    for (let c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 1 && (!name || c.localName === name) && (c.namespaceURI === (ns || W))) out.push(c);
    }
    return out;
  }
  const kid = (el, name, ns) => kids(el, name, ns)[0] || null;
  const all = (el, name, ns) => (el ? Array.from(el.getElementsByTagNameNS(ns || W, name)) : []);
  const wa = (el, name) => (el ? el.getAttributeNS(W, name) || el.getAttribute('w:' + name) : null);
  function setWa(el, name, val) { el.setAttributeNS(W, 'w:' + name, String(val)); }
  function delWa(el, name) { if (el.hasAttributeNS(W, name)) el.removeAttributeNS(W, name); }
  function mk(doc, name, attrs) {
    const e = doc.createElementNS(W, 'w:' + name);
    if (attrs) for (const k in attrs) setWa(e, k, attrs[k]);
    return e;
  }
  /** 스키마 순서를 지키며 자식요소를 가져오거나 만든다 */
  function ensure(parent, name, orderKey) {
    let e = kid(parent, name);
    if (e) return e;
    e = mk(parent.ownerDocument, name);
    insertOrdered(parent, e, orderKey);
    return e;
  }
  function insertOrdered(parent, e, orderKey) {
    const order = ORDER[orderKey];
    const idx = order ? order.indexOf(ln(e)) : -1;
    if (idx >= 0) {
      for (let c = parent.firstChild; c; c = c.nextSibling) {
        if (c.nodeType !== 1) continue;
        const ci = order.indexOf(ln(c));
        if (ci > idx) { parent.insertBefore(e, c); return e; }
      }
    }
    parent.appendChild(e);
    return e;
  }
  const MC = 'http://schemas.openxmlformats.org/markup-compatibility/2006';
  /** 글상자는 mc:Choice + mc:Fallback 으로 같은 글이 두 번 저장됨 → Fallback 쪽은 읽지 않음 */
  const inFallback = (n) => { for (let p = n.parentNode; p && p.nodeType === 1; p = p.parentNode) if (p.localName === 'Fallback' && p.namespaceURI === MC) return true; return false; };
  const hasFallback = (el) => el.getElementsByTagNameNS(MC, 'Fallback').length > 0;
  const textOf = (el) => { const ts = all(el, 't'); return (hasFallback(el) ? ts.filter((t) => !inFallback(t)) : ts).map((t) => t.textContent).join(''); };
  /** 문단 자체의 글자만(글상자 안 문단 제외) */
  const ownText = (p) => all(p, 't').filter((t) => ancestor(t, 'p') === p).map((t) => t.textContent).join('');
  /** 블록 안 모든 문단(글상자 안 문단 포함) */
  const parasOf = (el) => (ln(el) === 'p' ? [el] : []).concat(all(el, 'p'));
  const norm = (s) => (s || '').replace(/[\s·∙•ㆍ・‧⋅]+/g, '');
  const ancestor = (el, name) => { let p = el.parentNode; while (p && !(isEl(p) && ln(p) === name && p.namespaceURI === W)) p = p.parentNode; return p; };

  function cellFill(tc) { const s = kid(kid(tc, 'tcPr'), 'shd'); return s ? (wa(s, 'fill') || '').toUpperCase() : ''; }
  function setCellFill(tc, fill) {
    const tcPr = ensure(tc, 'tcPr', null);
    if (tcPr.parentNode === tc && tc.firstChild !== tcPr) tc.insertBefore(tcPr, tc.firstChild);
    const shd = ensure(tcPr, 'shd', 'tcPr');
    setWa(shd, 'val', 'clear'); setWa(shd, 'color', 'auto'); setWa(shd, 'fill', fill);
    ['themeFill', 'themeFillShade', 'themeFillTint'].forEach((a) => delWa(shd, a));
  }
  function isGray(hex) {
    if (!/^[0-9A-F]{6}$/.test(hex)) return false;
    const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
    return Math.max(r, g, b) - Math.min(r, g, b) <= 4 && r >= 0xBC && r <= 0xF5;   // BFBFBF·CACACA·D8D8D8·D9D9D9 …
  }
  /** 셀 안 모든 run 의 글자크기 지정 (빈 문단 표시 크기 포함) */
  function setRunSize(container, sz) {
    let n = 0;
    const doc = container.ownerDocument;
    for (const r of all(container, 'r')) {
      if (!kid(r, 't') && !kid(r, 'sym')) continue;
      let rPr = kid(r, 'rPr');
      if (!rPr) { rPr = mk(doc, 'rPr'); r.insertBefore(rPr, r.firstChild); }
      for (const nm of ['sz', 'szCs']) {
        const e = ensure(rPr, nm, 'rPr');
        if (wa(e, 'val') !== String(sz)) { setWa(e, 'val', sz); n++; }
      }
    }
    return n;
  }
  let STY = null; // 현재 문서의 스타일 글자크기 해석기
  function buildStyles(stylesDoc) {
    const map = {}; let defPara = null; let docSz = 20;
    if (stylesDoc) {
      const dd = all(stylesDoc, 'rPrDefault')[0];
      const ds = dd && all(dd, 'sz')[0]; if (ds) docSz = Number(wa(ds, 'val'));
      for (const st of all(stylesDoc, 'style')) {
        const id = wa(st, 'styleId');
        const rPr = kid(st, 'rPr'); const sz = kid(rPr, 'sz');
        map[id] = { sz: sz ? Number(wa(sz, 'val')) : null, basedOn: wa(kid(st, 'basedOn'), 'val') };
        if (wa(st, 'type') === 'paragraph' && (wa(st, 'default') === '1' || wa(st, 'default') === 'true')) defPara = id;
      }
    }
    const chain = (id) => { for (let k = 0; id && map[id] && k < 20; k++) { if (map[id].sz) return map[id].sz; id = map[id].basedOn; } return null; };
    return { chain, defPara, docSz };
  }
  function effSize(r) {
    const s = kid(kid(r, 'rPr'), 'sz');
    if (s) return Number(wa(s, 'val'));
    if (!STY) return null;
    const rs = wa(kid(kid(r, 'rPr'), 'rStyle'), 'val');
    let v = rs && STY.chain(rs); if (v) return v;
    const p = ancestor(r, 'p');
    const ps = p && wa(kid(kid(p, 'pPr'), 'pStyle'), 'val');
    v = STY.chain(ps || STY.defPara); if (v) return v;
    return STY.docSz;
  }
  function runSizes(container) {
    const out = new Set();
    for (const r of all(container, 'r')) {
      if (!kid(r, 't') || !textOf(r).trim()) continue;
      out.add(effSize(r));
    }
    return out;
  }
  function removeBold(container) {
    let n = 0;
    for (const r of all(container, 'r')) {
      const rPr = kid(r, 'rPr'); if (!rPr) continue;
      for (const nm of ['b', 'bCs']) {
        const b = kid(rPr, nm);
        if (b && wa(b, 'val') !== '0' && wa(b, 'val') !== 'false') { rPr.removeChild(b); n++; }
      }
    }
    return n;
  }
  function hasBold(container) {
    return all(container, 'r').some((r) => {
      if (!textOf(r).trim()) return false;
      const b = kid(kid(r, 'rPr'), 'b');
      return b && wa(b, 'val') !== '0' && wa(b, 'val') !== 'false';
    });
  }

  /** 문단 텍스트 치환 (run 경계를 넘는 일치도 처리) */
  function replaceInParagraph(p, re, repl) {
    const ts = all(p, 't').filter((t) => ancestor(t, 'p') === p);
    if (!ts.length) return [];
    let full = '';
    const spans = ts.map((t) => { const s = full.length; full += t.textContent; return { t, s, e: full.length }; });
    const matches = [];
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(full))) {
      const rep = typeof repl === 'function' ? repl(m) : repl;
      if (rep !== null && rep !== m[0]) matches.push({ s: m.index, e: m.index + m[0].length, rep, from: m[0] });
      if (m[0].length === 0) re.lastIndex++;
    }
    for (let k = matches.length - 1; k >= 0; k--) {
      const { s, e, rep } = matches[k];
      let first = true;
      for (const sp of spans) {
        if (sp.e <= s || sp.s >= e) continue;
        const txt = sp.t.textContent;
        const a = Math.max(s, sp.s) - sp.s, b = Math.min(e, sp.e) - sp.s;
        sp.t.textContent = txt.slice(0, a) + (first ? rep : '') + txt.slice(b);
        sp.t.setAttributeNS(NS.xml, 'xml:space', 'preserve');
        first = false;
      }
    }
    return matches;
  }

  function lev(a, b) {
    const m = a.length, n = b.length;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }

  // ───────────────────────── 메인 처리 ─────────────────────────
  async function processDocx(input, opts) {
    opts = opts || {};
    const cfg = mergeCfg(DEFAULTS, opts.config || {});
    const fix = !!opts.fix;
    const progress = opts.onProgress || (() => {});
    const JSZipLib = opts.JSZip || root.JSZip;
    const issues = [];
    const ctx = { cfg, fix, issues, loc: '표지' };
    const add = (rule, sev, msg, o) => {
      const it = Object.assign({ rule, ruleName: RULES[rule] || rule, sev, msg, loc: ctx.loc, page: ctx.page || null, fixed: false }, o || {});
      Object.defineProperty(it, '_el', { value: ctx.blk || null, enumerable: false });   // 어느 블록(표·문단)의 수정인지 — Word 확인 후 되돌릴 때 사용
      issues.push(it);
    };
    ctx.add = add;

    progress('압축 해제 중…', 2);
    const zip = await JSZipLib.loadAsync(input);
    ctx.zip = zip; ctx.JSZip = JSZipLib;
    const parser = new DOMParser();
    const parse = async (path) => {
      const f = zip.file(path);
      if (!f) return null;
      const s = await f.async('string');
      const d = parser.parseFromString(s, 'application/xml');
      if (d.getElementsByTagName('parsererror').length) throw new Error(path + ' XML 파싱 실패');
      return d;
    };
    progress('본문 XML 분석 중…', 8);
    const doc = await parse('word/document.xml');
    if (!doc) throw new Error('word/document.xml 이 없습니다 (DOCX 파일이 아닙니다)');
    ctx.doc = doc;
    ctx.body = kid(doc.documentElement, 'body');
    ctx.rels = await parse('word/_rels/document.xml.rels');
    ctx.settings = await parse('word/settings.xml');
    ctx.ct = await parse('[Content_Types].xml');
    ctx.parts = {}; // 'word/header1.xml' -> {doc, rels, dirty}
    ctx.relMap = {};
    for (const r of kids(ctx.rels.documentElement, 'Relationship', NS.pr)) ctx.relMap[r.getAttribute('Id')] = { target: r.getAttribute('Target'), type: r.getAttribute('Type') };
    for (const id in ctx.relMap) {
      const { target, type } = ctx.relMap[id];
      if (/\/(header|footer)$/.test(type)) {
        const path = 'word/' + target.replace(/^\/?word\//, '');
        ctx.parts[path] = { id, doc: await parse(path), relsPath: path.replace(/^word\//, 'word/_rels/') + '.rels', dirty: false, kind: /header$/.test(type) ? 'header' : 'footer' };
        ctx.parts[path].rels = await parse(ctx.parts[path].relsPath);
      }
    }
    ctx.dirty = { doc: false, settings: false, rels: false, ct: false };
    STY = buildStyles(await parse('word/styles.xml'));

    progress('문서 구조 파악 중…', 15);
    analyzeStructure(ctx);
    // Word 쪽 배치 확인(사내 렌더링 서버)용: 제목·표마다 숨은 책갈피를 넣은 원본 사본 (사용자에게 주는 수정본에서는 지움)
    let render = null;
    if (fix && !opts.noOutput && (opts.wordPages || opts.renderMarks)) {
      progress('Word 쪽 비교용 표시 넣는 중…', 16);
      render = { marks: addRenderMarks(ctx) };
      render.orig = await zipWith(ctx, { 'word/document.xml': ctx.doc }, !cfg.renderFullImages);
    }
    // 이 현장에서 전에 승인한 수정안·끈 항목 (학습)
    if (fix && opts.learnedFor) {
      const L = opts.learnedFor(ctx.client) || {};
      ctx.learned = { actions: (L.actions || []).length, noFix: L.noFix || [] };
      if (L.actions && L.actions.length) { ctx.learnedKeys = new Set(L.actions.map((a) => a.scope + '|' + a.find + '|' + a.replace)); applyActions(ctx, L.actions, '학습된 수정안'); analyzeStructure(ctx); }
      if (L.noFix && L.noFix.length) {
        cfg.noFix = [...new Set((cfg.noFix || []).concat(L.noFix))];
        ctx.loc = '문서 전체'; ctx.page = null;
        add('learned', 'info', `이 현장에서 전에 고치지 않기로 한 항목은 자동 수정하지 않음: ${L.noFix.map((r) => RULES[r] || r).join(', ')} (다시 고치려면 '수정 내용 바꿔서 다시 만들기'에서 체크)`, { ruleName: '학습' });
      }
    }
    // 검수 결과에서 사용자가 고른 수정안 적용 (고객사명 오타·다른 현장명·목차 제목 등)
    const actKey = (a) => a.scope + '|' + a.find + '|' + a.replace;
    if (ctx.learnedKeys && opts.actions) opts.actions = opts.actions.filter((a) => !ctx.learnedKeys.has(actKey(a)));
    if (fix && opts.actions && opts.actions.length) {
      progress('선택한 수정안 적용 중…', 17);
      applyActions(ctx, opts.actions);
      analyzeStructure(ctx);
    }
    snapHeights(ctx);
    if (render) snapBlocks(ctx, render);   // 되돌리기용: 고치기 전 블록·섹션 사본   // 고치기 전 표 줄 높이 (쪽 배치 지키기용)

    const steps = [
      ['layout', ruleLayout], ['pageNumber', rulePageNumber], ['headerLogo', ruleHeaderLogo], ['titleLine', ruleTitleLine],
      ['titleTable', ruleTitleTable], ['fill', ruleFill], ['tableCenter', ruleTableCenter], ['grid', ruleGrid],
      ['checklist', ruleChecklist], ['dotted', ruleDotted], ['mark', ruleMark], ['remark', ruleRemark], ['remarkValue', ruleRemarkValue], ['statusFont', ruleStatusFont],
      ['image', ruleImage], ['photoSize', rulePhotoSize], ['address', ruleAddress], ['contact', ruleContact], ['typo', ruleTypo], ['dot', ruleDot], ['font', ruleFont], ['layoutGuard', ruleLayoutGuard],
      ['toc', ruleToc], ['photoDup', rulePhotoDup], ['photoLabel', rulePhotoLabel],
    ];
    let k = 0;
    const noFix = new Set(cfg.noFix || []);
    for (const [id, fn] of steps) {
      k++;
      if (!cfg.rules[id]) continue;
      ctx.fix = fix && !noFix.has(id);   // 검사는 하되 이 항목은 고치지 않음
      progress(RULES[id] + ' 검사 중…', 15 + Math.round((k / steps.length) * 65));
      ctx.loc = '';
      ctx.page = null; ctx.blk = null;
      try { await fn(ctx, opts); } catch (e) { add(id, 'warn', '규칙 실행 중 오류: ' + e.message); console.error(e); }
    }

    let output = null;
    if (render) {
      if (opts.wordPages) {
        try { await wordLoop(ctx, render, opts, progress); }
        catch (e) {
          console.error(e); ctx.loc = '문서 전체'; ctx.page = null;
          add('render', 'warn', 'Word 쪽 배치 서버에 연결하지 못해 쪽 비교를 건너뛰었습니다: ' + e.message, { ruleName: 'Word 쪽 배치 확인' });
          ctx.meta.word = { ok: false };
        }
      } else {
        const parts = { 'word/document.xml': ctx.doc };
        if (ctx.dirty.settings) parts['word/settings.xml'] = ctx.settings;
        render.fixed = await zipWith(ctx, parts, !cfg.renderFullImages);
      }
      removeRenderMarks(ctx);
    }
    if (fix && !opts.noOutput) {
      progress('수정본 저장 중…', 82);
      const ser = new XMLSerializer();
      const out = (d) => { let s = ser.serializeToString(d); if (!/^<\?xml/.test(s)) s = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n' + s; return s; };
      zip.file('word/document.xml', out(doc));
      if (ctx.dirty.settings) zip.file('word/settings.xml', out(ctx.settings));
      if (ctx.dirty.rels) zip.file('word/_rels/document.xml.rels', out(ctx.rels));
      if (ctx.dirty.ct) zip.file('[Content_Types].xml', out(ctx.ct));
      for (const p in ctx.parts) {
        const part = ctx.parts[p];
        if (part.dirty) { zip.file(p, out(part.doc)); if (part.rels) zip.file(part.relsPath, out(part.rels)); }
      }
      output = await zip.generateAsync({ type: opts.outputType || 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 },
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
      (m) => progress('수정본 저장 중… ' + Math.round(m.percent) + '%', 82 + Math.round(m.percent * 0.17)));
    }
    groupIssues(issues);
    progress('완료', 100);
    const sum = { error: 0, warn: 0, info: 0, fixed: 0 };
    for (const i of issues) { sum[i.sev] = (sum[i.sev] || 0) + 1; if (i.fixed) sum.fixed++; }
    if (ctx.learned) ctx.meta.learned = ctx.learned;
    return { issues, summary: sum, meta: ctx.meta, output, render: render && render.fixed ? render : null };
  }

  // ───────────────────────── Word 쪽 배치 비교 (사내 렌더링 서버) ─────────────────────────
  const MARK = '_KTQA_', MARK_ID0 = 990000;
  /** 본문의 제목·표·문단 맨 앞에 숨은 책갈피(_KTQA_n)를 넣음. Word가 각 책갈피의 쪽을 알려 줌 */
  function addRenderMarks(ctx) {
    const marks = []; ctx.markEl = []; ctx.markIdx = new Map();
    let id = MARK_ID0;
    ctx.blocks.forEach((b) => {
      const p = b.name === 'p' ? b.el : all(b.el, 'p')[0];
      if (!p || ancestor(p, 'txbxContent')) return;
      const k = marks.length, name = MARK + k;
      const bs = ctx.doc.createElementNS(W, 'w:bookmarkStart'); bs.setAttributeNS(W, 'w:id', String(id)); bs.setAttributeNS(W, 'w:name', name);
      const be = ctx.doc.createElementNS(W, 'w:bookmarkEnd'); be.setAttributeNS(W, 'w:id', String(id)); id++;
      const pPr = kid(p, 'pPr');
      const ref = pPr ? pPr.nextSibling : p.firstChild;
      p.insertBefore(be, ref); p.insertBefore(bs, be);
      ctx.markEl[k] = b.el; ctx.markIdx.set(b.el, k);
      const t = textOf(b.el).replace(/\s+/g, ' ').trim();
      const what = b.name === 'tbl' ? (b.kind === 'other' ? '표' : tblLabel(b)) : '';
      marks.push({ name, heading: b.heading || '', what, text: t.slice(0, 40), page: b.page || null, kind: b.kind, sec: b.sec, toc: !!(b.toc || inTocLine(b.el)) });
    });
    return marks;
  }
  function removeRenderMarks(ctx) {
    const ids = new Set();
    for (const e of all(ctx.doc, 'bookmarkStart')) if ((e.getAttributeNS(W, 'name') || '').startsWith(MARK)) { ids.add(e.getAttributeNS(W, 'id')); e.parentNode.removeChild(e); }
    for (const e of all(ctx.doc, 'bookmarkEnd')) if (ids.has(e.getAttributeNS(W, 'id'))) e.parentNode.removeChild(e);
  }
  function snapBlocks(ctx, render) {
    render.clones = ctx.markEl.map((el) => el.cloneNode(true));
    render.secClones = ctx.sections.map((s) => s.sectPr ? s.sectPr.cloneNode(true) : null);
  }
  const TINY = {
    jpg: 'data:/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD0iiiigD//2Q==',
    png: 'data:iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGM4ceIEAAS0AlkWLoFAAAAAAElFTkSuQmCC',
  };
  const b64bytes = (s) => { const b = atob(s.slice(5)); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  /**
   * Word로 보낼 사본 zip. lite: 사진·그림 파일을 1픽셀 그림으로 바꿔 보냄 — Word는 문서에 적힌 그림 크기로 쪽을 나누므로
   * 쪽 배치는 같고, 파일이 수십 MB → 1~2MB로 줄어 빠르며 사진이 PC 밖으로 나가지 않음
   */
  async function zipWith(ctx, parts, lite) {
    const ser = new XMLSerializer();
    const xml = {};
    for (const p in parts) { let s = ser.serializeToString(parts[p]); if (!/^<\?xml/.test(s)) s = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n' + s; xml[p] = s; }
    const zip = ctx.zip;
    if (!lite) { for (const p in xml) zip.file(p, xml[p]); return zip.generateAsync({ type: 'uint8array', compression: 'STORE' }); }
    const Z = ctx.JSZip;
    const out = new Z();
    ctx.zipCache = ctx.zipCache || new Map();
    for (const name of Object.keys(zip.files)) {
      const f = zip.files[name];
      if (f.dir) continue;
      if (xml[name] != null) { out.file(name, xml[name]); continue; }
      const m = /^word\/media\/.+\.(jpe?g|png)$/i.exec(name);
      if (m) { out.file(name, b64bytes(/png/i.test(m[1]) ? TINY.png : TINY.jpg)); continue; }
      if (!ctx.zipCache.has(name)) ctx.zipCache.set(name, await f.async('uint8array'));
      out.file(name, ctx.zipCache.get(name));
    }
    return out.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 1 } });
  }
  /** el(고친 블록)에만 있는 책갈피를 c(되돌릴 원래 블록)의 첫 문단으로 옮김 */
  function keepBookmarks(el, c) {
    const have = new Set(all(c, 'bookmarkStart').map((b) => b.getAttributeNS(W, 'name')));
    const p = c.localName === 'p' ? c : all(c, 'p')[0];
    if (!p) return;
    const pPr = kid(p, 'pPr');
    for (const bs of all(el, 'bookmarkStart')) {
      const name = bs.getAttributeNS(W, 'name') || '';
      if (have.has(name) || name.startsWith(MARK)) continue;
      const id = bs.getAttributeNS(W, 'id');
      const be = all(el, 'bookmarkEnd').find((e) => e.getAttributeNS(W, 'id') === id);
      const ref = pPr ? pPr.nextSibling : p.firstChild;
      if (be) p.insertBefore(be, ref);
      p.insertBefore(bs, be || ref);
    }
  }
  /** 원본·수정본의 Word 쪽(실제 쪽) 차이가 바뀌는 곳들 */
  function shiftSteps(marks, a, b) {
    const out = []; let prev = 0;
    for (let k = 0; k < marks.length; k++) {
      const pa = a.marks[marks[k].name], pb = b.marks[marks[k].name];
      if (!pa || !pb) continue;
      const d = pb[1] - pa[1];
      if (d !== prev) { out.push({ k, d, from: prev, pa: pa[1] }); prev = d; }
    }
    return out;
  }
  /**
   * Word로 그려 확인 → 쪽이 밀린 곳이 있으면 그 바로 앞 쪽(들)의 수정을 되돌리고 다시 확인 (자동 반복)
   */
  async function wordLoop(ctx, render, opts, progress) {
    const { cfg, add } = ctx;
    const lite = !cfg.renderFullImages;
    const maxTries = cfg.wordMaxTries || 5;
    const ser = new XMLSerializer();
    progress('Word로 원본 쪽 배치 계산 중… (사내 서버)', 83);
    const A = await opts.wordPages(render.orig);
    render.orig = null;
    const marks = render.marks;
    const reverted = new Set(), secReverted = new Set(), accepted = new Set(), winOf = new Map();
    let tries = 0, B = null, shift = null;
    const partsNow = () => {
      const parts = { 'word/document.xml': ctx.doc };
      if (ctx.dirty.settings) parts['word/settings.xml'] = ctx.settings;
      for (const p in ctx.parts) if (ctx.parts[p].dirty) parts[p] = ctx.parts[p].doc;
      return parts;
    };
    const changed = (j) => !reverted.has(j) && !marks[j].toc && ser.serializeToString(ctx.markEl[j]) !== ser.serializeToString(render.clones[j]);
    for (;;) {
      tries++;
      progress(`Word로 수정본 쪽 배치 계산 중… (${tries}번째, 사내 서버)`, Math.min(97, 84 + tries * 3));
      B = await opts.wordPages(await zipWith(ctx, partsNow(), lite));
      // 쪽 차이가 커지는 곳들 (원본보다 더 밀리거나 더 당겨지기 시작하는 곳)
      const steps = shiftSteps(marks, A, B).filter((st) => Math.abs(st.d) > Math.abs(st.from));
      shift = steps[0] || null;
      if (!shift || tries > maxTries) break;
      let acted = false;
      for (const st of steps) {
        if (accepted.has(st.k)) continue;
        // 같은 곳을 다시 고쳐야 하면 범위를 넓힘 (앞 1쪽 → 2쪽 → 3쪽)
        let win = winOf.get(st.k) || 0, cands = [];
        while (!cands.length && win < 3) {
          win++;
          for (let j = st.k - 1; j >= 0; j--) {
            const pj = A.marks[marks[j].name]; if (!pj) continue;
            if (pj[1] < st.pa - win) break;
            if (changed(j)) cands.push(j);
          }
          if (changed(st.k)) cands.push(st.k);   // 밀린 표 자신이 길어진 경우 (표 중간에서 쪽이 넘어감)
        }
        winOf.set(st.k, win);
        if (cands.length) {
          for (const j of cands) {
            const el = ctx.markEl[j], c = render.clones[j].cloneNode(true);
            if (!el.parentNode) continue;
            keepBookmarks(el, c);   // 목차 연결용 책갈피 등 고치면서 새로 넣은 책갈피는 살림
            el.parentNode.replaceChild(c, el);
            ctx.markEl[j] = c; reverted.add(j);
          }
          ctx.dirty.doc = true; acted = true; break;
        }
        // 블록 수정이 없으면 그 섹션의 여백 수정을 되돌림
        const si = marks[st.k].sec;
        const sp = ctx.sections[si] && ctx.sections[si].sectPr, c = render.secClones[si];
        if (sp && c && sp.parentNode && !secReverted.has(si) && ser.serializeToString(sp) !== ser.serializeToString(c)) {
          const nc = c.cloneNode(true);
          sp.parentNode.replaceChild(nc, sp); ctx.sections[si].sectPr = nc;
          secReverted.add(si); ctx.dirty.doc = true; acted = true; break;
        }
        accepted.add(st.k);   // 되돌릴 수정이 없는 곳 (예: 목차) → 그대로 두고 다음 곳으로
      }
      if (!acted) break;
    }
    // 되돌린 블록의 수정 항목은 '수정됨'에서 빼고 사유를 붙임
    const revRules = new Set();
    for (const it of ctx.issues) {
      const k = it._el ? ctx.markIdx.get(it._el) : null;
      const bySec = it.rule === 'layout' && /^섹션 (\d+)/.test(it.loc || '') && secReverted.has(Number(/^섹션 (\d+)/.exec(it.loc)[1]) - 1);
      if (it.fixed && ((k != null && reverted.has(k)) || bySec)) {
        it.fixed = false; it.reverted = true; revRules.add(it.rule);
        it.msg += ' — Word로 확인해 보니 이 수정 때문에 뒤쪽 쪽이 밀려 되돌림 (원래대로 둠)';
      }
    }
    const where = (j) => { const m = marks[j]; return [m.heading, m.what].filter(Boolean).join(' · ') || `'${m.text.slice(0, 15)}'`; };
    ctx.loc = '문서 전체'; ctx.page = null; ctx.blk = null;
    const nRev = reverted.size + secReverted.size;
    if (nRev) {
      const list = [...reverted].sort((a, b) => a - b).map(where).concat([...secReverted].map((i) => `섹션 ${i + 1} 여백`));
      add('render', 'info', `Word로 확인해 쪽을 밀리게 한 수정 ${nRev}곳을 자동으로 되돌렸습니다 (${tries}번 확인): ${[...new Set(list)].slice(0, 8).join(' / ')}${list.length > 8 ? ' 외' : ''}`, { ruleName: 'Word 쪽 배치 확인' });
    }
    for (const it of compareRender(marks, A, B)) issues_push(ctx, it);
    ctx.meta.word = { ok: true, tries, shifted: !!shift, reverted: nRev, revertedRules: [...revRules], pagesOrig: A.pages, pagesFixed: B.pages };
  }
  function issues_push(ctx, it) { ctx.issues.push(Object.assign(it, { ruleName: 'Word 쪽 배치 확인' })); }
  /**
   * 원본·수정본을 Word로 그린 결과(책갈피별 쪽)를 비교해 검수 항목으로 만듦.
   * a, b: 서버 응답 { pages, marks: { _KTQA_n: [바닥글쪽, 실제쪽] } }
   */
  function compareRender(marks, a, b) {
    const out = [];
    const mk = (sev, loc, page, msg) => out.push({ rule: 'render', ruleName: 'Word 쪽 배치 확인', sev, loc, page, msg, fixed: false });
    const where = (m) => [m.heading, m.what || (m.text ? `'${m.text.slice(0, 20)}'` : '')].filter(Boolean).join(' · ');
    let prev = 0; const steps = [];
    let same = 0, both = 0;
    for (const m of marks) {
      const pa = a.marks[m.name], pb = b.marks[m.name];
      if (!pa || !pb) continue;
      both++;
      const d = pb[1] - pa[1];
      if (d === 0) same++;
      if (d !== prev) { steps.push({ m, d, from: prev, pa: pa[0], pb: pb[0] }); prev = d; }
    }
    const tot = `원본 ${a.pages}쪽 → 수정본 ${b.pages}쪽`;
    if (!both) { mk('warn', '문서 전체', null, 'Word 쪽 비교 표시를 찾지 못했습니다 (서버 응답 확인 필요)'); return out; }
    if (!steps.length) {
      mk('info', '문서 전체', null, `Word로 그려 확인: 고친 뒤에도 제목·표 ${both}곳의 시작 쪽이 원본과 모두 같습니다 (${tot})`);
      return out;
    }
    const s0 = steps[0];
    mk('error', where(s0.m), s0.pa, `Word로 그려 확인: 여기부터 쪽이 ${s0.d > 0 ? s0.d + '쪽 밀립니다' : -s0.d + '쪽 당겨집니다'} (원본 ${s0.pa}쪽 → 수정본 ${s0.pb}쪽). 자동으로 되돌려도 남은 차이입니다 — 바로 앞 쪽을 Word에서 확인하세요 · ${tot}, 시작 쪽이 같은 곳 ${same}/${both}`);
    for (const s of steps.slice(1, 12)) {
      mk(s.d === 0 ? 'info' : 'warn', where(s.m), s.pa, s.d === 0
        ? `Word로 그려 확인: 여기부터 다시 원본과 같은 쪽 (원본 ${s.pa}쪽)`
        : `Word로 그려 확인: 여기부터 차이가 ${s.from > 0 ? '+' : ''}${s.from}쪽 → ${s.d > 0 ? '+' : ''}${s.d}쪽 (원본 ${s.pa}쪽 → 수정본 ${s.pb}쪽)`);
    }
    if (steps.length > 12) mk('info', '문서 전체', null, `쪽 차이가 바뀌는 곳이 ${steps.length - 12}곳 더 있습니다`);
    return out;
  }
  /** 사내 렌더링 서버 */
  const srvUrl = (url, path) => url.replace(/\/+$/, '') + path;
  async function renderPages(url, bytes) {
    const r = await fetch(srvUrl(url, '/api/pages'), { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: bytes });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || ('서버 응답 ' + r.status));
    return j;
  }
  async function renderHealth(url) {
    const r = await fetch(srvUrl(url, '/api/health'));
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || '서버 오류');
    return j;
  }

  /** 띄어쓰기 차이를 무시하고 찾는 정규식 */
  function looseRe(find) {
    const cs = [...String(find).replace(/\s+/g, '')].map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return new RegExp(cs.join('\\s*'), 'g');
  }
  /** 수정안: 검수 결과에 붙여 두면 화면에서 골라 적용할 수 있음 */
  function suggestion(find, replace, scope, label) {
    scope = scope || 'all';
    return { id: scope + '|' + find + '|' + replace, find, replace, scope, label };
  }
  function applyActions(ctx, actions, tag) {
    for (const a of actions) {
      // find 와 replace 가 같아도 띄어쓰기 통일(looseRe)은 의미가 있으므로 건너뛰지 않음 — 이미 같은 글자는 replaceInParagraph 가 건너뜀
      if (!a || !a.find || a.replace == null || a.replace === '') continue;
      const re = a.scope === 'addr'
        ? new RegExp('(^|[\\s(])' + a.find + '(?=\\s+\\S+[구군동])', 'g')
        : looseRe(a.find);
      let n = 0;
      const paras = [];   // [문단, 머릿글/바닥글 경로]
      if (/^toc:\d+$/.test(a.scope)) {
        // 해당 목차 줄 하나만
        const L = ctx.tocLines[Number(a.scope.slice(4))];
        if (L) for (const p of parasOf(L.el)) paras.push([p, null]);
      } else if (a.scope === 'toc') { for (const L of ctx.tocLines) for (const p of parasOf(L.el)) paras.push([p, null]); }
      else {
        for (const p of all(ctx.doc, 'p')) paras.push([p, null]);
        for (const path in ctx.parts) if (ctx.parts[path].doc) for (const p of all(ctx.parts[path].doc, 'p')) paras.push([p, path]);
      }
      for (const [p, path] of paras) {
        const m = replaceInParagraph(p, re, a.scope === 'addr' ? (x) => x[1] + a.replace : a.replace);
        if (m.length) {
          if (!inFallback(p)) n += m.length;
          if (path) ctx.parts[path].dirty = true; else ctx.dirty.doc = true;
        }
      }
      ctx.loc = /^toc/.test(a.scope) ? '목차' : '문서 전체'; ctx.page = null;
      if (tag) {   // 학습된 수정안: 이미 맞으면 조용히 넘어감
        if (n) ctx.add('learned', 'info', `${tag} 적용: '${a.find}' → '${a.replace}' ${n}곳 (전에 이 현장에서 승인한 수정)`, { ruleName: '학습', fixed: true });
        continue;
      }
      ctx.add('suggest', n ? 'info' : 'warn', n ? (a.find.replace(/\s/g, '') === a.replace.replace(/\s/g, '') ? `수정안 적용: 표기 통일 → '${a.replace}' ${n}곳` : `수정안 적용: '${a.find}' → '${a.replace}' ${n}곳`) : `수정안을 적용할 글자를 찾지 못했습니다: '${a.find}'`,
        { ruleName: '선택 수정', fixed: n > 0 });
    }
  }

  /** 같은 내용의 지적이 여러 곳이면 한 줄로 묶음 */
  function groupIssues(issues) {
    const map = new Map();
    for (const i of issues) { const k = i.rule + '|' + i.sev + '|' + i.msg + '|' + i.fixed; if (!map.has(k)) map.set(k, []); map.get(k).push(i); }
    const out = [];
    const done = new Set();
    for (const i of issues) {
      const k = i.rule + '|' + i.sev + '|' + i.msg + '|' + i.fixed;
      if (done.has(k)) continue;
      const g = map.get(k);
      if (g.length < 4) { out.push(i); continue; }
      done.add(k);
      const locs = [...new Set(g.map((x) => x.loc))];
      const pages = g.map((x) => x.page).filter((x) => x != null);
      out.push(Object.assign({}, i, { msg: i.msg + ` [총 ${g.length}곳]`, count: g.length,
        loc: locs.slice(0, 3).join(' / ') + (locs.length > 3 ? ` 외 ${locs.length - 3}곳` : ''),
        page: pages.length ? (pages.length > 1 ? Math.min(...pages) + '~' + Math.max(...pages) : pages[0]) : null }));
    }
    issues.length = 0; issues.push(...out);
  }

  function mergeCfg(a, b) {
    const o = JSON.parse(JSON.stringify(a));
    for (const k in b) {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && o[k] && typeof o[k] === 'object') o[k] = Object.assign(o[k], b[k]);
      else if (b[k] !== undefined) o[k] = b[k];
    }
    return o;
  }

  // ───────────────────────── 구조 분석 ─────────────────────────
  function classifyTable(tbl) {
    const rows = kids(tbl, 'tr');
    if (!rows.length) return 'other';
    const first = textOf(rows[0]).replace(/\s/g, '');
    const cells = kids(rows[0], 'tc');
    if (rows.length === 1 && cells.length >= 2 && /^[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]$/.test(textOf(cells[0]).trim())) return 'title';
    if (first.includes('점검자') && first.includes('설치위치')) return 'checklist';
    // 점검표가 두 표로 나뉜 경우: 뒤쪽(현황사진·비고) 표
    if (/^현황사진/.test(textOf(cells[0] || rows[0]).replace(/\s/g, ''))) return 'checklist';
    if (first.includes('설비(시스템)구성') || first.includes('설비구성')) return 'status';
    if (first.includes('상호(명칭)')) return 'summary';
    return 'other';
  }

  /** 쪽 경계 수: 표는 행마다 가장 많은 칸 기준(한 행이 쪽을 넘으면 칸마다 표시가 생기므로) */
  function countMarkers(el) {
    if (ln(el) === 'tbl') {
      let n = 0;
      for (const tr of kids(el, 'tr')) {
        let mx = 0;
        for (const tc of kids(tr, 'tc')) { let c = 0; for (const ch of kids(tc)) c += countMarkers(ch); mx = Math.max(mx, c); }
        n += mx;
      }
      return n;
    }
    return el.getElementsByTagNameNS(W, 'lastRenderedPageBreak').length;
  }

  const inTocLine = (el) => all(el, 'ptab').length > 0 || /\d\s*$/.test(textOf(el).trim()) && all(el, 'tab').length > 0;
  function analyzeStructure(ctx) {
    const { body } = ctx;
    const blocks = [];
    const sections = [];
    let heading = '표지', chapter = '', curSec = { paras: [], idx: 0 };
    let tocStarted = false, inToc = false;
    const toc = [];
    let phys = 1, markers = 0, physAtText = 0;
    let firstTitleSection = -1;
    let chapterPara = null;
    const flat = [];
    (function walk(parent) {
      for (let el = parent.firstChild; el; el = el.nextSibling) {
        if (!isEl(el)) continue;
        if (ln(el) === 'sdt') { const c = kid(el, 'sdtContent'); if (c) walk(c); continue; }
        if (ln(el) === 'customXml' || ln(el) === 'smartTag') { walk(el); continue; }
        flat.push(el);
      }
    })(body);
    // 각 섹션의 시작 방식(nextPage/continuous…)
    const secTypes = all(body, 'sectPr').map((sp) => wa(kid(sp, 'type'), 'val') || 'nextPage');
    let secBreakPending = false, secNo = 0;
    for (const el of flat) {
      const name = ln(el);
      if (name === 'sectPr') { curSec.sectPr = el; sections.push(curSec); continue; }
      const t = textOf(el).trim();
      // 렌더링된 페이지(마지막 저장 시점의 Word 레이아웃 정보)
      let pre = 0;
      for (const n of el.getElementsByTagNameNS(W, '*')) {
        if (n.localName === 'lastRenderedPageBreak') pre++;
        else if (n.localName === 't' && n.textContent.trim()) break;
      }
      // 표: 첫 행 어느 칸에든 쪽 경계 표시가 있으면 표 전체가 새 쪽에서 시작
      if (!pre && name === 'tbl') { const tr0 = kids(el, 'tr')[0]; if (tr0 && all(tr0, 'lastRenderedPageBreak').length) pre = 1; }
      if (secBreakPending && name !== 'sectPr') {
        // 섹션 나누기(다음 페이지)에는 Word가 쪽 경계 표시를 남기지 않음
        if (pre === 0 && secTypes[secNo] !== 'continuous') phys++;
        secBreakPending = false;
      }
      // 성능점검 장 표지(글상자 'Ⅱ' 등): 빈 문단·글상자뿐이라 Word가 쪽 경계 표시를 남기지 않음 → 앞 글 이후 쪽이 안 바뀌었으면 새 쪽
      if (!pre && name === 'p' && /^[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]$/.test(t) && !inTocLine(el) && phys === physAtText) phys++;
      const pageAt = phys + Math.min(pre, 1);
      const cnt = countMarkers(el);
      phys += cnt; markers += cnt;
      const b = { el, name, text: t, phys: pageAt, sec: sections.length, heading, chapter };
      if (name === 'tbl') {
        b.kind = classifyTable(el);
        if (b.kind === 'title') {
          chapter = textOf(kids(kids(el, 'tr')[0], 'tc')[0]).trim();
          heading = chapter + '. ' + textOf(kids(kids(el, 'tr')[0], 'tc')[1]).trim();
          b.heading = heading; b.chapter = chapter;
          if (firstTitleSection < 0) firstTitleSection = sections.length;
          inToc = false;
        }
      } else if (name === 'p') {
        if (chapterPara && t && !/^[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]$/.test(t)) {
          // 성능점검 양식: 장 번호 글상자 다음 문단(글상자)이 장 제목
          const lines = parasOf(el).filter((q) => !inFallback(q) && !all(q, 'txbxContent').length).map((q) => ownText(q).trim()).filter(Boolean);
          chapterPara.titleLines = lines.length ? lines : [t];
          heading = chapter + '. ' + chapterPara.titleLines.join(' ');
          chapterPara.heading = heading; b.heading = heading;
          chapterPara = null;
        } else if (/^[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]$/.test(t) && !inTocLine(el)) {
          b.kind = 'titlePara'; chapter = t; b.chapter = t; heading = t; b.heading = t; chapterPara = b;
          if (firstTitleSection < 0) firstTitleSection = sections.length;
          inToc = false;
        } else if (/^목\s*차$/.test(t)) { tocStarted = true; inToc = true; }
        else if (inToc && ((all(el, 'ptab').length || all(el, 'tab').length) && /\d+\s*$/.test(t) ||
          /^\s*(?:[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]|\d+)\s*\.\s*\S/.test(t) && t.length <= 80)) {
          b.toc = true; toc.push(b);
        } else if (!inToc && t && t.length <= 70 && /^(\d+(?:-\d+)?\.|\d+(?:-\d+)?\)|\(\d+-\d+\))\s*\S/.test(t)) {
          heading = t; b.heading = t; b.isHeading = /^\d+(?:-\d+)?\./.test(t);
        }
        const sp = kid(kid(el, 'pPr'), 'sectPr');
        if (sp) { curSec.sectPr = sp; sections.push(curSec); curSec = { paras: [], idx: sections.length }; secBreakPending = true; secNo++; }
      }
      if (t) physAtText = phys;
      blocks.push(b);
    }
    if (curSec.sectPr === undefined) { /* body sectPr 없음 */ }
    ctx.blocks = blocks; ctx.sections = sections; ctx.tocLines = toc; ctx.tocStarted = tocStarted;
    ctx.firstBodySection = firstTitleSection < 0 ? 0 : firstTitleSection;
    ctx.markers = markers;
    // 쪽번호 추정: Word가 마지막 저장 때 남긴 쪽 경계(lastRenderedPageBreak) + 목차 숫자로 보정
    const diffs = [], calDbg = [];
    for (const L of toc) {
      const m = L.text.match(/^\s*([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]|\d+)\s*\.\s*(.*?)\s*(\d+)\s*$/);
      if (!m) continue;
      const key = norm(m[2]);
      const h = blocks.find((x) => (x.kind === 'title' && x.chapter === m[1] && norm(textOf(kids(kids(x.el, 'tr')[0], 'tc')[1])) === key) ||
        (x.kind === 'titlePara' && x.chapter === m[1]) ||
        (x.isHeading && norm(x.text.replace(/^\d+\.\s*/, '')) === key && x.text.startsWith(m[1] + '.')));
      if (h) { diffs.push(Number(m[3]) - h.phys); calDbg.push([m[1], Number(m[3]), h.phys, h.sec, h]); }
    }
    const freq = {}; let off = null;
    for (const d of diffs) freq[d] = (freq[d] || 0) + 1;
    for (const d in freq) if (off === null || freq[d] > freq[off]) off = d;
    const calibrated = off !== null && freq[off] >= Math.max(3, diffs.length * 0.5);
    ctx.pageOffset = calibrated ? Number(off) : null;
    // 1순위: 바닥글 쪽번호 시작값(pgNumType start) + Word 배치 표시 → 목차 숫자와 무관하게 실제 쪽 계산
    const starts = sections.map((x) => { const g = kid(x.sectPr, 'pgNumType'); const st = g && wa(g, 'start');
      const f = blocks.find((b) => b.sec === x.idx); return st != null && st !== '' && f ? { sec: x.idx, start: Number(st), phys: f.phys } : null; }).filter(Boolean);
    const direct = (b) => { let s0 = null; for (const x of starts) if (x.sec <= b.sec) s0 = x; return s0 ? b.phys - s0.phys + s0.start : null; };
    let directOk = markers >= 20 && starts.length > 0;
    if (directOk && calDbg.length >= 3) {
      // 목차 숫자가 있으면 대부분(70%)이 ±1 범위에서 맞아야 배치 정보를 믿음
      const dd = calDbg.map((c) => direct(c[4]) - c[1]);
      const best = Math.max(...dd.map((d) => dd.filter((e) => e === d || e === d + 1).length));
      directOk = best >= dd.length * 0.7 && dd.some((d) => d === 0);
    }
    ctx.tocCheck = calDbg.map((c) => [c[0], c[1], starts.length ? direct(c[4]) : null]);
    ctx.pageMethod = directOk ? 'direct' : calibrated ? 'toc' : null;
    for (const b of blocks) b.page = b.sec < ctx.firstBodySection ? null : directOk ? direct(b) : calibrated ? b.phys + ctx.pageOffset : null;
    ctx.pagesReliable = markers >= 20 && (directOk || calibrated);
    // 고객사명
    let client = '';
    const firstTbl = blocks.find((b) => b.name === 'tbl');
    if (firstTbl) {
      for (const tr of kids(firstTbl.el, 'tr')) {
        const tcs = kids(tr, 'tc');
        tcs.forEach((tc, i) => { if (!client && textOf(tc).replace(/\s/g, '') === '건물명' && tcs[i + 1]) client = textOf(tcs[i + 1]).trim(); });
      }
    }
    const cands = [];
    if (client) cands.push(client);
    const g = blocks.find((b) => b.name === 'p' && /貴\s*下\s*$/.test(b.text));
    if (g) cands.push(g.text.replace(/貴\s*下\s*$/, '').trim());
    // 현장명 칸(명칭/상호/건물명/현장 명칭) 값 모으기
    const siteVals = [];
    for (const b of blocks) {
      if (b.name !== 'tbl') continue;
      for (const tr of all(b.el, 'tr')) {
        const tcs = kids(tr, 'tc');
        tcs.forEach((tc, i) => {
          const lab = textOf(tc).replace(/[\s()]/g, '');
          if (tcs[i + 1] && /^(건물명|현장명칭|명칭상호|상호명칭|건축물명|현장명)$/.test(lab)) {
            const v = textOf(tcs[i + 1]).trim();
            // 옆 칸이 또 다른 항목명(회색 칸·'연면적' 등)이면 값이 아님
            const isLabel = isGray(cellFill(tcs[i + 1])) || cellFill(tcs[i + 1]) === 'E5E5E5' ||
              /^(연면적|주소|소재지|용도|층수|규모|대표자|사용승인일|준공일|현장주소)$/.test(v.replace(/\s/g, ''));
            if (v && v.length <= 40 && !isLabel) { siteVals.push({ v, b, tr }); cands.push(v); }
          }
        });
      }
    }
    // 여러 후보 중 본문에 가장 많이 나오는 표기를 고객사명으로 (표지 오타 대비)
    if (cands.length) {
      const full = blocks.map((b) => b.text).join('\n').replace(/\s/g, '');
      let best = null, bestN = -1;
      const votes = {};
      for (const c of cands) { const k = c.replace(/\s/g, ''); votes[k] = (votes[k] || 0) + 1; }
      for (const c of new Set(cands.map((c) => c.trim()))) {
        const cn = c.replace(/\s/g, ''); if (cn.length < 2) continue;
        const n = votes[cn] * 100000 + full.split(cn).length - 1;
        if (n > bestN) { best = c; bestN = n; }
      }
      client = best || cands[0];
    }
    ctx.client = client; ctx.siteVals = siteVals;
    // 결과서 종류: 성능점검 / 유지보수·관리
    const coverText = blocks.filter((b) => b.sec < ctx.firstBodySection || b.toc).map((b) => b.text).join(' ');
    const nPerf = (coverText.match(/성능점검|성능개선/g) || []).length, nMnt = (coverText.match(/유지\s*보수|유지\s*관리/g) || []).length;
    ctx.reportType = nPerf > nMnt ? 'perf' : 'maint';
    ctx.meta = {
      client, reportType: ctx.reportType, sections: sections.length, tables: blocks.filter((b) => b.name === 'tbl').length,
      checklists: blocks.filter((b) => b.kind === 'checklist').length, statusTables: blocks.filter((b) => b.kind === 'status').length,
      tocLines: toc.length, pagesReliable: ctx.pagesReliable, pageMethod: ctx.pageMethod, renderedPages: phys, markers, tocCheck: ctx.tocCheck,
    };
  }
  const at = (ctx, b) => { ctx.loc = b.heading || ''; ctx.page = ctx.pagesReliable ? b.page : null; ctx.blk = b.el; };
  const tblLabel = (b) => (b.kind === 'checklist' ? '점검표' : b.kind === 'status' ? '현황표' : b.kind === 'summary' ? '점검표_종합' : '표');

  // ───────────────────────── 규칙: 페이지 레이아웃 ─────────────────────────
  function ruleLayout(ctx) {
    const { cfg, fix, add } = ctx;
    ctx.secGain = {};
    ctx.sections.forEach((s, i) => {
      ctx.loc = '섹션 ' + (i + 1) + (i < ctx.firstBodySection ? ' (표지부)' : '');
      const sp = s.sectPr;
      const pgSz = kid(sp, 'pgSz');
      const w = pgSz && Number(wa(pgSz, 'w')), h = pgSz && Number(wa(pgSz, 'h'));
      if (!pgSz || Math.abs(w - cfg.page.w) > 20 || Math.abs(h - cfg.page.h) > 20) {
        const o = add('layout', 'error', `용지 크기가 A4가 아닙니다 (${(w / 567).toFixed(1)}×${(h / 567).toFixed(1)}cm)`);
        if (fix) { const e = ensure(sp, 'pgSz', 'sectPr'); setWa(e, 'w', cfg.page.w); setWa(e, 'h', cfg.page.h); delWa(e, 'orient'); markFixed(ctx); }
      }
      const pm = ensure(sp, 'pgMar', 'sectPr');
      const want = cfg.margin;
      const diffs = [];
      const label = { top: '위', bottom: '아래', left: '왼쪽', right: '오른쪽', footer: '바닥글' };
      for (const k of ['top', 'bottom', 'left', 'right', 'footer']) {
        const v = Number(wa(pm, k) || 0);
        if (Math.abs(v - want[k]) > 5) diffs.push(`${label[k]} ${(v / 567).toFixed(2)}→${(want[k] / 567).toFixed(2)}cm`);
      }
      if (diffs.length) {
        if (i < ctx.firstBodySection) {
          // 표지·제출문·목차 섹션: 최종 제출본에서도 디자인대로 두는 경우가 많아 알림만
          add('layout', 'info', '표지부 여백/바닥글 위치가 본문 기준과 다릅니다: ' + diffs.join(', ') + ' — 표지 디자인이면 그대로 두세요 (자동 수정 안 함)');
          return;
        }
        add('layout', 'error', '여백/바닥글 위치 불일치: ' + diffs.join(', '));
        if (fix) {
          // 본문 높이가 얼마나 늘거나 줄었는지(그림을 키울 때 쪽이 넘어가지 않게 하는 데 씀)
          ctx.secGain[i] = (Number(wa(pm, 'top') || 0) + Number(wa(pm, 'bottom') || 0)) - (want.top + want.bottom);
          for (const k of ['top', 'bottom', 'left', 'right', 'footer']) setWa(pm, k, want[k]); markFixed(ctx);
        }
      }
    });
  }
  function markFixed(ctx) { const last = ctx.issues[ctx.issues.length - 1]; if (last) last.fixed = true; ctx.dirty.doc = true; }

  // ───────────────────────── 규칙: 페이지번호 ─────────────────────────
  function partHasPage(part) {
    if (!part || !part.doc) return false;
    const d = part.doc;
    if (all(d, 'instrText').some((t) => /\bPAGE\b/.test(t.textContent))) return true;
    return all(d, 'fldSimple').some((f) => /\bPAGE\b/.test(wa(f, 'instr') || ''));
  }
  const partByRid = (ctx, rid) => { const r = ctx.relMap[rid]; return r ? ctx.parts['word/' + r.target.replace(/^\/?word\//, '')] : null; };

  function rulePageNumber(ctx) {
    const { fix, add } = ctx;
    let inherited = { default: null, first: null };
    let pageFooterRid = null;
    for (const id in ctx.relMap) { const p = partByRid(ctx, id); if (p && p.kind === 'footer' && partHasPage(p)) { pageFooterRid = id; break; } }
    ctx.sections.forEach((s, i) => {
      const refs = kids(s.sectPr, 'footerReference');
      for (const r of refs) inherited[wa(r, 'type') || 'default'] = r.getAttributeNS(NS.r, 'id') || r.getAttribute('r:id');
      if (i < ctx.firstBodySection) return;
      ctx.loc = '섹션 ' + (i + 1) + ' 바닥글';
      const part = partByRid(ctx, inherited.default);
      if (!partHasPage(part)) {
        add('pageNumber', 'error', '바닥글에 페이지번호가 없습니다');
        if (fix) {
          let rid = pageFooterRid;
          if (!rid) rid = createPageFooter(ctx);
          for (const r of refs.filter((r) => (wa(r, 'type') || 'default') === 'default')) s.sectPr.removeChild(r);
          const ref = mk(ctx.doc, 'footerReference', { type: 'default' });
          ref.setAttributeNS(NS.r, 'r:id', rid);
          const firstNonRef = kids(s.sectPr).find((c) => !/^(header|footer)Reference$/.test(ln(c)));
          s.sectPr.insertBefore(ref, firstNonRef || null);
          inherited.default = rid;
          markFixed(ctx);
        }
      }
      // 쪽번호 형식: 'N / 전체' → 'N' (최종 제출본 기준)
      if (part && part.doc && all(part.doc, 'instrText').some((x) => /NUMPAGES|SECTIONPAGES/.test(x.textContent)) && !part.__numFixed) {
        part.__numFixed = true;
        add('pageNumber', 'warn', "쪽번호 형식 '쪽 / 전체 쪽수' → '쪽'만 표시");
        if (fix) { stripNumPages(part.doc); part.dirty = true; markFixed(ctx); }
      }
      if (kid(s.sectPr, 'titlePg') && inherited.first && !partHasPage(partByRid(ctx, inherited.first))) {
        add('pageNumber', 'info', '섹션 첫 페이지(다른 첫 페이지 설정)에는 페이지번호가 표시되지 않습니다 — 의도한 것인지 확인');
      }
    });
  }
  /** 바닥글에서 NUMPAGES 필드와 그 앞의 ' / ' 글자 제거 */
  function stripNumPages(d) {
    for (const it of all(d, 'instrText')) {
      if (!/NUMPAGES|SECTIONPAGES/.test(it.textContent)) continue;
      const r0 = ancestor(it, 'r'); if (!r0) continue;
      const p = r0.parentNode;
      const runs = kids(p, 'r');
      let i = runs.indexOf(r0);
      // 필드 시작(begin) 찾기
      let b = i; while (b > 0 && !kids(runs[b], 'fldChar').some((f) => wa(f, 'fldCharType') === 'begin')) b--;
      let e = i; while (e < runs.length - 1 && !kids(runs[e], 'fldChar').some((f) => wa(f, 'fldCharType') === 'end')) e++;
      // 앞쪽 구분 글자(' / ', '/', 'of')
      let s0 = b; while (s0 > 0 && !kids(runs[s0 - 1], 'fldChar').length && /^\s*(\/|of|-)?\s*$/i.test(textOf(runs[s0 - 1]))) s0--;
      for (let k = s0; k <= e; k++) if (runs[k].parentNode) runs[k].parentNode.removeChild(runs[k]);
    }
  }
  function createPageFooter(ctx) {
    let n = 1; while (ctx.zip.file(`word/footer${n}.xml`)) n++;
    const path = `word/footer${n}.xml`;
    const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="${W}" xmlns:r="${NS.r}"><w:p><w:pPr><w:jc w:val="center"/></w:pPr>` +
      '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE   \\* MERGEFORMAT </w:instrText></w:r>' +
      '<w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>';
    const d = new DOMParser().parseFromString(xml, 'application/xml');
    ctx.parts[path] = { doc: d, dirty: true, kind: 'footer', relsPath: `word/_rels/footer${n}.xml.rels`, rels: null };
    const rid = 'rIdKtqaFtr' + n;
    const rel = ctx.rels.createElementNS(NS.pr, 'Relationship');
    rel.setAttribute('Id', rid); rel.setAttribute('Type', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer'); rel.setAttribute('Target', `footer${n}.xml`);
    ctx.rels.documentElement.appendChild(rel); ctx.dirty.rels = true;
    ctx.relMap[rid] = { target: `footer${n}.xml`, type: rel.getAttribute('Type') };
    const ov = ctx.ct.createElementNS(NS.ct, 'Override');
    ov.setAttribute('PartName', '/' + path); ov.setAttribute('ContentType', 'application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml');
    ctx.ct.documentElement.appendChild(ov); ctx.dirty.ct = true;
    return rid;
  }

  // ───────────────────────── 규칙: 머릿글 로고 ─────────────────────────
  function ruleHeaderLogo(ctx) {
    const { fix, add } = ctx;
    const headers = Object.entries(ctx.parts).filter(([, p]) => p.kind === 'header' && p.doc);
    const pics = (p) => all(p.doc, 'blip', NS.a).length;
    const good = headers.find(([, p]) => pics(p) >= 2);
    // 본문 섹션에서 실제 사용되는 머릿글
    const used = new Set();
    let inh = {};
    ctx.sections.forEach((s, i) => {
      for (const r of kids(s.sectPr, 'headerReference')) inh[wa(r, 'type') || 'default'] = r.getAttributeNS(NS.r, 'id') || r.getAttribute('r:id');
      if (i >= ctx.firstBodySection && inh.default) used.add(inh.default);
    });
    if (!used.size) { ctx.loc = '머릿글'; add('headerLogo', 'error', '본문에 머릿글이 없습니다 (kt MOS 로고 + 고객사 로고 필요)'); return; }
    for (const rid of used) {
      const p = partByRid(ctx, rid);
      if (!p || !p.doc) continue;
      const n = pics(p);
      ctx.loc = '머릿글 (' + ctx.relMap[rid].target + ')';
      if (n < 2) {
        add('headerLogo', 'error', n === 0 ? '머릿글에 로고가 없습니다 (kt MOS + 고객사 로고 필요)' : '머릿글에 로고가 1개뿐입니다 — 고객사 로고 누락');
        if (fix && good && good[1] !== p) {
          p.doc = new DOMParser().parseFromString(new XMLSerializer().serializeToString(good[1].doc), 'application/xml');
          p.rels = good[1].rels ? new DOMParser().parseFromString(new XMLSerializer().serializeToString(good[1].rels), 'application/xml') : null;
          p.dirty = true; markFixed(ctx);
          ctx.issues[ctx.issues.length - 1].msg += ' → 완전한 머릿글(' + good[0].replace('word/', '') + ')로 교체';
        }
      }
    }
  }

  // ───────────────────────── 규칙: 타이틀 실선 색상 ─────────────────────────
  function ruleTitleLine(ctx) {
    const { cfg, fix, add } = ctx;
    // 표지(첫 본문 섹션 이전)의 직선 도형
    const coverEnd = ctx.blocks.findIndex((b) => b.sec >= 1);
    const scope = ctx.blocks.slice(0, coverEnd < 0 ? 5 : coverEnd);
    const stdXml = ctx.reportType === 'perf' && cfg.titleLineXmlPerf ? cfg.titleLineXmlPerf : cfg.titleLineXml;
    const std = new DOMParser().parseFromString(stdXml, 'application/xml').documentElement;
    const stdKey = new XMLSerializer().serializeToString(std).replace(/ xmlns:a="[^"]+"/g, '');
    let found = 0;
    for (const b of scope) {
      for (const lnEl of all(b.el, 'ln', NS.a)) {
        const sp = lnEl.parentNode; // spPr
        const ext = sp && all(sp, 'ext', NS.a)[0];
        const anchor = ancestor(lnEl, 'drawing');
        const extent = anchor && all(anchor, 'extent', NS.wp)[0];
        const isLine = (extent && (extent.getAttribute('cy') === '0' || extent.getAttribute('cx') === '0')) || (ext && (ext.getAttribute('cy') === '0' || ext.getAttribute('cx') === '0'));
        if (!isLine) continue;
        const fill = kids(lnEl, 'solidFill', NS.a)[0];
        if (!fill) continue;
        found++;
        const key = new XMLSerializer().serializeToString(fill).replace(/ xmlns:a="[^"]+"/g, '');
        if (key !== stdKey) {
          ctx.loc = '표지 제목';
          const c = all(fill, 'srgbClr', NS.a)[0];
          add('titleLine', 'error', '표지 타이틀 실선 색상이 기준과 다릅니다' + (c ? ' (#' + c.getAttribute('val') + ')' : ''));
          if (fix) { lnEl.replaceChild(ctx.doc.importNode(std, true), fill); markFixed(ctx); }
        }
      }
    }
    if (!found) { ctx.loc = '표지'; add('titleLine', 'info', '표지 타이틀 실선(직선 도형)을 찾지 못했습니다'); }
  }

  // ───────────────────────── 규칙: 장 제목표 ─────────────────────────
  function ruleTitleTable(ctx) {
    const { cfg, fix, add } = ctx;
    const titles = ctx.blocks.filter((b) => b.kind === 'title');
    const perf = ctx.reportType === 'perf';
    // 성능점검은 Ⅰ~Ⅴ(기본) 또는 Ⅰ~Ⅶ(계획·인력 장 추가) 양식이 있어 목차에 적힌 장을 기준으로 봄
    const tocCh = ctx.tocLines.map((L) => (L.text.match(/^\s*([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ])\s*\./) || [])[1]).filter(Boolean);
    const expect = perf ? (tocCh.length >= 5 ? tocCh : ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ']) : ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'];
    const have = ctx.blocks.filter((b) => b.kind === 'title' || b.kind === 'titlePara').map((b) => b.chapter);
    const form = perf ? (tocCh.length >= 5 ? '목차의 장 ' + tocCh.join('·') : 'Ⅰ 현장개요 / Ⅱ 성능점검표 / Ⅲ 점검결과 내역서 / Ⅳ 시스템 검토사항 / Ⅴ 성능개선 계획')
      : 'Ⅰ 요약 / Ⅱ 계획 / Ⅲ 절차 / Ⅳ 결과';
    ctx.loc = '문서 구성';
    for (const e of expect) if (!have.includes(e)) add('titleTable', 'error', `장 제목 '${e}' 이(가) 없습니다 (${perf ? '성능점검' : '유지보수·관리'} 양식: ${form})`);
    const dup = have.filter((c, i) => have.indexOf(c) !== i);
    for (const c of new Set(dup)) add('titleTable', 'warn', `장 제목 '${c}' 이(가) 두 번 이상 나옵니다`);
    for (const b of titles) {
      at(ctx, b);
      const tc0 = kids(kids(b.el, 'tr')[0], 'tc')[0];
      if (cellFill(tc0) !== cfg.labelFill) {
        add('titleTable', 'error', `장 번호 칸 음영 #${cellFill(tc0) || '없음'} → #${cfg.labelFill}`);
        if (fix) { setCellFill(tc0, cfg.labelFill); markFixed(ctx); }
      }
    }
  }

  // ───────────────────────── 규칙: 음영 색상 ─────────────────────────
  function ruleFill(ctx) {
    const { cfg, fix, add } = ctx;
    for (const b of ctx.blocks) {
      if (b.name !== 'tbl') continue;
      let bad = 0; const colors = new Set();
      for (const shd of all(b.el, 'shd')) {
        if (!shd.parentNode || ln(shd.parentNode) !== 'tcPr') continue;
        const f = (wa(shd, 'fill') || '').toUpperCase();
        if (f !== cfg.labelFill && (isGray(f) || wa(shd, 'themeFill'))) {
          if (!isGray(f)) continue;
          bad++; colors.add('#' + f);
          if (fix) { setWa(shd, 'fill', cfg.labelFill); setWa(shd, 'val', 'clear'); ['themeFill', 'themeFillShade', 'themeFillTint'].forEach((a) => delWa(shd, a)); }
        }
      }
      if (bad) { at(ctx, b); add('fill', 'error', `${tblLabel(b)} 음영 ${[...colors].join(', ')} ${bad}칸 → #${cfg.labelFill}`); if (fix) markFixed(ctx); }
    }
  }

  // ───────────────────────── 규칙: 표 가운데 정렬 ─────────────────────────
  function ruleTableCenter(ctx) {
    const { cfg, fix, add } = ctx;
    const textW = cfg.page.w - cfg.margin.left - cfg.margin.right;
    let quiet = 0;
    for (const b of ctx.blocks) {
      if (b.name !== 'tbl' || b.sec < ctx.firstBodySection) continue;
      const tblPr = kid(b.el, 'tblPr'); if (!tblPr) continue;
      const jc = kid(tblPr, 'jc'); const ind = kid(tblPr, 'tblInd'); const pp = kid(tblPr, 'tblpPr');
      const floatingOk = pp && wa(pp, 'tblpXSpec') === 'center';
      const jcOk = jc && wa(jc, 'val') === 'center';
      const indW = ind ? Number(wa(ind, 'w') || 0) : 0;
      const indBad = ind && Math.abs(indW) > 0 && !jcOk;
      if ((!jcOk && !floatingOk) || indBad || (pp && !floatingOk)) {
        // 보이는 위치 차이: 왼쪽(또는 오른쪽) 정렬 위치와 가운데 위치의 차이. 전체 폭 표는 거의 0 → 알림 없이 설정만 맞춤
        const m = tableModel(b.el);
        const w = m.ok ? m.pos[m.pos.length - 1] : textW;
        const jv = jc ? wa(jc, 'val') : 'left';
        let cur;
        if (pp) {   // 떠 있는 표(장 제목표 등): 기준(여백·쪽)과 X 위치로 계산
          const spec = wa(pp, 'tblpXSpec'), anchor = wa(pp, 'horzAnchor') || 'text', x = Number(wa(pp, 'tblpX') || 0);
          cur = spec === 'right' || spec === 'outside' ? textW - w : spec ? 0 : anchor === 'page' ? x - cfg.margin.left : x;
        } else cur = (jv === 'right' || jv === 'end') ? textW - w : indW;
        const shift = Math.abs(cur - (textW - w) / 2);
        const doFix = () => {
          const j = ensure(tblPr, 'jc', 'tblPr'); setWa(j, 'val', 'center');
          if (ind) tblPr.removeChild(ind);
          if (pp) { setWa(pp, 'horzAnchor', 'margin'); setWa(pp, 'tblpXSpec', 'center'); delWa(pp, 'tblpX'); }
        };
        if (shift < (cfg.centerVisible || 113)) { quiet++; if (fix) { doFix(); ctx.dirty.doc = true; } continue; }
        at(ctx, b);
        add('tableCenter', 'warn', `${tblLabel(b)} 위치가 가운데가 아닙니다 (${(shift / 567).toFixed(1)}cm 치우침)`);
        if (fix) { doFix(); markFixed(ctx); }
      }
    }
    if (quiet) {
      ctx.loc = '문서 전체'; ctx.page = null;
      add('tableCenter', 'info', `전체 폭 표 ${quiet}개는 정렬 설정만 가운데가 아닙니다 (보이는 위치 차이 0.2cm 미만)${fix ? ' — 함께 가운데로 맞춤' : ' — 수정본에서 함께 맞춤'}`, { fixed: !!fix });
    }
  }

  // ───────────────────────── 규칙: 눈금 맞춤 ─────────────────────────
  function tableModel(tbl) {
    const grid = kids(kid(tbl, 'tblGrid'), 'gridCol').map((g) => Number(wa(g, 'w') || 0));
    const pos = [0]; for (const w of grid) pos.push(pos[pos.length - 1] + w);
    const rows = kids(tbl, 'tr').map((tr) => {
      const trPr = kid(tr, 'trPr');
      const gb = Number(wa(kid(trPr, 'gridBefore'), 'val') || 0), ga = Number(wa(kid(trPr, 'gridAfter'), 'val') || 0);
      let col = gb; const cells = [];
      for (const c of kids(tr)) {
        if (ln(c) === 'tc') {
          const span = Number(wa(kid(kid(c, 'tcPr'), 'gridSpan'), 'val') || 1);
          cells.push({ tc: c, s: col, e: col + span }); col += span;
        } else if (ln(c) === 'sdt' || ln(c) === 'customXml') return null; // 복잡 구조 — 건너뜀
      }
      return { tr, trPr, gb, ga, cells, end: col, total: col + ga };
    });
    return { grid, pos, rows, ok: rows.every(Boolean) };
  }
  function writeRowGeometry(doc, row, pos) {
    const setTrPr = (name, val) => {
      if (!row.tr) return;
      let trPr = kid(row.tr, 'trPr');
      if (!val) { const e = kid(trPr, name); if (e) trPr.removeChild(e); return; }
      if (!trPr) { trPr = mk(doc, 'trPr'); const tblPrEx = kid(row.tr, 'tblPrEx'); row.tr.insertBefore(trPr, tblPrEx ? tblPrEx.nextSibling : row.tr.firstChild); }
      setWa(ensure(trPr, name, 'trPr'), 'val', val);
    };
    setTrPr('gridBefore', row.gb);
    setTrPr('gridAfter', row.ga);
    const trPr = kid(row.tr, 'trPr');
    if (trPr) {
      const wb = kid(trPr, 'wBefore'); if (wb) { if (row.gb) { setWa(wb, 'w', pos[row.gb] - pos[0]); setWa(wb, 'type', 'dxa'); } else trPr.removeChild(wb); }
      const wf = kid(trPr, 'wAfter'); if (wf) { if (row.ga) { setWa(wf, 'w', pos[pos.length - 1] - pos[pos.length - 1 - row.ga]); setWa(wf, 'type', 'dxa'); } else trPr.removeChild(wf); }
    }
    for (const c of row.cells) {
      let tcPr = kid(c.tc, 'tcPr');
      if (!tcPr) { tcPr = mk(doc, 'tcPr'); c.tc.insertBefore(tcPr, c.tc.firstChild); }
      const span = c.e - c.s;
      const gs = kid(tcPr, 'gridSpan');
      if (span > 1) setWa(ensure(tcPr, 'gridSpan', 'tcPr'), 'val', span); else if (gs) tcPr.removeChild(gs);
      const tcW = ensure(tcPr, 'tcW', 'tcPr'); setWa(tcW, 'w', pos[c.e] - pos[c.s]); setWa(tcW, 'type', 'dxa');
    }
  }
  /** 셀 경계(눈금)를 허용오차 이내로 정렬. 반환: {changed, clusters, collapsed} */
  function snapGrid(tbl, tol, apply) {
    const m = tableModel(tbl);
    if (!m.ok || m.grid.length < 2) return { changed: false };
    const n = m.grid.length;
    const freq = new Array(n + 1).fill(0);
    for (const r of m.rows) { freq[r.gb]++; for (const c of r.cells) freq[c.e]++; freq[r.total]++; }
    freq[0] += 1000; freq[n] += 1000; // 표 양 끝은 고정
    const used = []; for (let i = 0; i <= n; i++) if (freq[i] > 0) used.push(i);
    // 클러스터링
    const map = new Array(n + 1).fill(-1);
    let clusters = 0, merged = 0, maxSpan = 0, visible = 0;
    for (let k = 0; k < used.length;) {
      let j = k;
      while (j + 1 < used.length && m.pos[used[j + 1]] - m.pos[used[k]] <= tol) j++;
      const grp = used.slice(k, j + 1);
      let rep = grp[0];
      for (const g of grp) if (freq[g] > freq[rep]) rep = g;
      for (const g of grp) map[g] = rep;
      if (grp.length > 1) {
        clusters++; merged += grp.length - 1;
        const span = m.pos[grp[grp.length - 1]] - m.pos[grp[0]];
        maxSpan = Math.max(maxSpan, span); if (span >= (snapGrid.visible || 20)) visible++;
      }
      k = j + 1;
    }
    const unused = n + 1 - used.length;
    if (!clusters && !unused) return { changed: false };
    const reps = [...new Set(used.map((u) => map[u]))].sort((a, b) => a - b);
    const idx = (g) => reps.indexOf(map[g]);
    // 셀 소멸 여부 확인
    for (const r of m.rows) for (const c of r.cells) if (idx(c.s) >= idx(c.e)) return { changed: false, collapsed: true, clusters, visible, maxSpan };
    if (!apply) return { changed: true, clusters, unused, visible, maxSpan };
    const newPos = reps.map((g) => m.pos[g]);
    const doc = tbl.ownerDocument;
    const tblGrid = kid(tbl, 'tblGrid');
    while (tblGrid.firstChild) tblGrid.removeChild(tblGrid.firstChild);
    for (let i = 1; i < newPos.length; i++) tblGrid.appendChild(mk(doc, 'gridCol', { w: newPos[i] - newPos[i - 1] }));
    for (const r of m.rows) {
      const nr = { tr: r.tr, gb: idx(r.gb), ga: reps.length - 1 - idx(r.total) + (idx(r.total) - idx(r.end)), cells: r.cells.map((c) => ({ tc: c.tc, s: idx(c.s), e: idx(c.e) })) };
      nr.ga = (reps.length - 1) - nr.cells.reduce((mx, c) => Math.max(mx, c.e), nr.gb);
      writeRowGeometry(doc, nr, newPos);
    }
    return { changed: true, clusters, unused, visible, maxSpan };
  }
  /** 사진 칸이 2개 이상 나란히 있는 줄: 사진 칸 너비를 똑같이 맞춤(눈금 정렬로 마지막 칸만 넓어지는 것 방지).
   *  같은 자리에 있던 다른 줄의 경계도 함께 옮겨 표 전체 눈금이 계속 맞게 함. 반환: {rows, before} 또는 null */
  function equalizePhotoCells(tbl, apply) {
    const m = tableModel(tbl);
    if (!m.ok || m.grid.length < 2) return null;
    const hasPic = (tc) => all(tc, 'inline', NS.wp).some((d) => ancestor(d, 'tc') === tc);
    const P = m.pos, move = new Map();
    let rows = 0; const before = new Set();
    for (const r of m.rows) {
      const cells = r.cells;
      let k = 0; while (k < cells.length && hasPic(cells[cells.length - 1 - k].tc)) k++;
      if (k < 2) continue;
      const ph = cells.slice(cells.length - k);
      const a = P[ph[0].s], z = P[ph[k - 1].e];
      const ws = ph.map((c) => P[c.e] - P[c.s]);
      if (Math.max(...ws) - Math.min(...ws) <= 10) continue;
      ws.forEach((w) => before.add((w / 567).toFixed(2)));
      for (let j = 1; j < k; j++) {
        const g = ph[j].s, to = Math.round(a + (z - a) * j / k);
        if (move.has(g) && Math.abs(move.get(g) - to) > 2) return null; // 사진 줄끼리 다르게 옮겨야 함 — 수동
        move.set(g, to);
      }
      rows++;
    }
    if (!rows) return null;
    if (!apply) return { rows, before: [...before].sort() };
    // 줄마다 경계 위치(twip)를 새로 정하고 눈금을 다시 만듦
    const np = (g) => (move.has(g) ? move.get(g) : P[g]);
    const rb = m.rows.map((r) => ({ tr: r.tr, gbP: np(r.gb), cells: r.cells.map((c) => ({ tc: c.tc, a: np(c.s), z: np(c.e) })), endP: np(r.total) }));
    const xs = [...new Set(rb.flatMap((r) => [r.gbP, r.endP, ...r.cells.flatMap((c) => [c.a, c.z])]))].sort((x, y) => x - y);
    const ix = (v) => xs.indexOf(v);
    for (const r of rb) for (const c of r.cells) if (ix(c.a) >= ix(c.z)) return null;
    const doc = tbl.ownerDocument; const tblGrid = kid(tbl, 'tblGrid');
    while (tblGrid.firstChild) tblGrid.removeChild(tblGrid.firstChild);
    for (let i = 1; i < xs.length; i++) tblGrid.appendChild(mk(doc, 'gridCol', { w: xs[i] - xs[i - 1] }));
    const n = xs.length - 1;
    for (const r of rb) {
      const cells = r.cells.map((c) => ({ tc: c.tc, s: ix(c.a), e: ix(c.z) }));
      const gb = cells.length ? cells[0].s : ix(r.gbP);
      const end = cells.reduce((mx, c) => Math.max(mx, c.e), gb);
      writeRowGeometry(doc, { tr: r.tr, gb, ga: n - end, cells }, xs);
    }
    return { rows, before: [...before].sort() };
  }
  function scaleTableWidth(tbl, target) {
    const m = tableModel(tbl);
    if (!m.ok) return false;
    const total = m.pos[m.pos.length - 1];
    if (!total || Math.abs(total - target) <= 20) return false;
    const k = target / total;
    const newPos = m.pos.map((p) => Math.round(p * k)); newPos[newPos.length - 1] = target;
    const doc = tbl.ownerDocument; const tblGrid = kid(tbl, 'tblGrid');
    kids(tblGrid, 'gridCol').forEach((g, i) => setWa(g, 'w', newPos[i + 1] - newPos[i]));
    for (const r of m.rows) writeRowGeometry(doc, { tr: r.tr, gb: r.gb, ga: r.ga, cells: r.cells }, newPos);
    const tblW = ensure(kid(tbl, 'tblPr'), 'tblW', 'tblPr'); setWa(tblW, 'w', target); setWa(tblW, 'type', 'dxa');
    return total;
  }
  function ruleGrid(ctx) {
    const { cfg, fix, add } = ctx;
    snapGrid.visible = cfg.gridVisible || 20;
    let quiet = 0;
    for (const b of ctx.blocks) {
      if (b.name !== 'tbl' || b.kind === 'title') continue;
      const r = snapGrid(b.el, cfg.gridTol, false);
      if (!r.changed && !r.collapsed) continue;
      // 0.035cm 미만 차이·쓰지 않는 눈금만 있는 표: 눈에 보이지 않으므로 알림 없이 함께 정렬
      if (!r.visible) {
        if (b.kind !== 'other' && !r.collapsed) { quiet++; if (fix) { snapGrid(b.el, cfg.gridTol, true); ctx.dirty.doc = true; } }
        continue;
      }
      at(ctx, b);
      if (r.collapsed) { add('grid', 'warn', `${tblLabel(b)} 셀 경계(눈금)가 어긋나 있으나 자동 정렬 시 셀이 사라져 수동 확인 필요`); continue; }
      const sev = (b.kind === 'other') ? 'info' : 'warn';
      add('grid', sev, `${tblLabel(b)} 셀 경계(눈금)가 ${r.visible}곳 어긋나 하단 선이 맞지 않습니다 (최대 ${(r.maxSpan / 567).toFixed(2)}cm)`);
      if (fix && b.kind !== 'other') { snapGrid(b.el, cfg.gridTol, true); markFixed(ctx); }
    }
    // 눈금 정렬 뒤 사진 칸 너비 맞춤 (점검표)
    let phT = 0, phR = 0; const phW = new Set();
    for (const b of ctx.blocks) {
      if (b.name !== 'tbl' || b.kind !== 'checklist') continue;
      const r = equalizePhotoCells(b.el, fix);
      if (!r) continue;
      phT++; phR += r.rows; r.before.forEach((w) => phW.add(w));
      if (fix) ctx.dirty.doc = true;
    }
    if (phT) {
      ctx.loc = '문서 전체'; ctx.page = null;
      add('grid', 'warn', `점검표 사진 칸 너비가 줄마다 다릅니다 (${[...phW].sort().join(' / ')}cm 섞임, 표 ${phT}개 ${phR}줄) — 사진 칸을 같은 너비로${fix ? ' 맞춤' : ' 맞춰야 함'}`, { fixed: !!fix });
    }
    if (quiet) {
      ctx.loc = '문서 전체'; ctx.page = null;
      add('grid', 'info', `눈에 보이지 않을 만큼 작은 눈금 차이(0.035cm 미만)가 있는 표 ${quiet}개${fix ? ' — 함께 정렬함' : ' — 수정본에서 함께 정렬'}`, { fixed: !!fix });
    }
  }

  // ───────────────────────── 규칙: 점검표 크기·선 ─────────────────────────
  function ruleChecklist(ctx) {
    const { cfg, fix, add } = ctx;
    for (const b of ctx.blocks) {
      if (!['checklist', 'status', 'summary'].includes(b.kind)) continue;
      const m = tableModel(b.el);
      const total = m.pos[m.pos.length - 1];
      if (m.ok && Math.abs(total - cfg.tableWidth) > 20) {
        at(ctx, b);
        add('checklist', 'error', `${tblLabel(b)} 폭 ${(total / 567).toFixed(2)}cm → ${(cfg.tableWidth / 567).toFixed(2)}cm (본문 폭)`);
        if (fix) { scaleTableWidth(b.el, cfg.tableWidth); markFixed(ctx); }
      }
      if (b.kind !== 'checklist') continue;
      let odd = 0; const seen = new Set();
      for (const bd of all(b.el, 'tcBorders')) {
        for (const e of kids(bd)) {
          const v = wa(e, 'val');
          if (!v || v === 'nil' || v === 'none') continue;
          const sz = Number(wa(e, 'sz') || 0); const col = (wa(e, 'color') || '').toUpperCase();
          const okSz = (cfg.borderSizesOk || [cfg.borderSz]).includes(sz);
          if (!okSz || (col && col !== '000000' && col !== 'AUTO')) {
            odd++; seen.add(okSz ? '색상 #' + col : sz / 8 + 'pt');
            if (fix) { if (!okSz) setWa(e, 'sz', cfg.borderSz); setWa(e, 'color', '000000'); }
          }
        }
      }
      if (odd) { at(ctx, b); add('checklist', 'warn', `점검표 선 서식 불일치 ${odd}곳 (${[...seen].join(', ')}) → 검정 ${cfg.borderSz / 8}pt`); if (fix) markFixed(ctx); }
    }
  }

  // ───────────────────────── 규칙: 실선 → 점선 ─────────────────────────
  function setBorder(tc, side, val, sz) {
    const doc = tc.ownerDocument;
    let tcPr = kid(tc, 'tcPr'); if (!tcPr) { tcPr = mk(doc, 'tcPr'); tc.insertBefore(tcPr, tc.firstChild); }
    const bds = ensure(tcPr, 'tcBorders', 'tcPr');
    const e = ensure(bds, side, 'tcBorders');
    const changed = wa(e, 'val') !== val;
    setWa(e, 'val', val); setWa(e, 'sz', sz); setWa(e, 'space', 0); setWa(e, 'color', '000000');
    return changed;
  }
  const borderVal = (tc, side) => wa(kid(kid(kid(tc, 'tcPr'), 'tcBorders'), side), 'val');
  function ruleDotted(ctx) {
    const { cfg, fix, add } = ctx;
    for (const b of ctx.blocks) {
      if (b.kind !== 'checklist') continue;
      const rows = kids(b.el, 'tr');
      const hdr = rows.findIndex((r) => textOf(r).replace(/\s/g, '').includes('점검항목'));
      let end = rows.findIndex((r, i) => i > hdr && /작성방법/.test(textOf(r).replace(/\s/g, '')));
      if (hdr < 0 || end < 0) continue;
      // 점검항목 줄만 본다: 아래쪽 '부적합항목·현황사진·비고' 칸은 양식상 실선 (최종 제출본 기준)
      for (let i = hdr + 1; i < end; i++) {
        const c0 = kids(rows[i], 'tc')[0];
        if (c0 && /^(부적합|현황사진|비고|조치사항|특기사항|종합의견)/.test(textOf(c0).replace(/\s/g, ''))) { end = i; break; }
      }
      let bad = 0;
      for (let i = hdr + 1; i < end - 1; i++) {
        const a = kids(rows[i], 'tc'), c = kids(rows[i + 1], 'tc');
        if (a.length < 2 || c.length !== a.length) continue;
        const first = c[0];
        const vm = kid(kid(first, 'tcPr'), 'vMerge');
        const newGroup = textOf(first).trim() !== '' || (vm && wa(vm, 'val') === 'restart');
        const want = newGroup ? 'single' : 'dotted';
        for (let k = 1; k < a.length; k++) {
          const cur = borderVal(a[k], 'bottom'), nxt = borderVal(c[k], 'top');
          if (want === 'dotted' && (cur !== 'dotted' || (nxt && nxt !== 'dotted'))) {
            bad++;
            if (fix) { setBorder(a[k], 'bottom', 'dotted', cfg.borderSz); setBorder(c[k], 'top', 'dotted', cfg.borderSz); }
          }
        }
      }
      if (bad) { at(ctx, b); add('dotted', 'error', `점검표 항목 사이 구분선 ${bad}곳이 실선입니다 → 점선`); if (fix) markFixed(ctx); }
    }
  }

  // ───────────────────────── 규칙: 점검결과 표시(○) 통일 ─────────────────────────
  /**
   * 점검표 결과 칸의 '적합' 표시는 ○ (점검표_종합의 '[적합 ○, 부적합 ×, 해당없음 ― ]' 기준).
   * 최종 제출본에도 영문 O·한글 ㅇ 이 ○ 와 섞여 있었음 (예: ○ 359칸 + O 18칸) → ○ 로 통일
   */
  function ruleMark(ctx) {
    const { fix, add } = ctx;
    const ALT = /^[Ooㅇ◯〇]$/;
    let nCircle = 0; const alts = [];
    for (const b of ctx.blocks) {
      if (b.kind !== 'checklist' && b.kind !== 'summary') continue;
      for (const tc of all(b.el, 'tc')) {
        if (ancestor(tc, 'tbl') !== b.el) continue;
        const t = textOf(tc).trim();
        if (t === '○') nCircle++;
        else if (ALT.test(t)) alts.push({ tc, t, b });
      }
    }
    // 부적합 'X' 표시: 빨간색·굵게 → ○와 같이 검정·보통
    const xs = [];
    for (const b of ctx.blocks) {
      if (b.name !== 'tbl') continue;
      for (const tc of all(b.el, 'tc')) {
        if (!/^\[?\s*[Xx×✕✗Ｘ]\s*\]?$/.test(textOf(tc).trim())) continue;
        const bad = all(tc, 'r').filter((r) => {
          if (!kid(r, 't')) return false;
          const rp = kid(r, 'rPr'); if (!rp) return false;
          const c = kid(rp, 'color'); const col = c ? (wa(c, 'val') || '').toUpperCase() : '';
          const bo = kid(rp, 'b'); const bold = bo && !/^(0|false|off)$/.test(wa(bo, 'val') || '');
          const th = c ? wa(c, 'themeColor') || '' : '';
          return (col && col !== '000000' && col !== 'AUTO') || (th && !/^(text1|dark1)$/i.test(th)) || bold;
        });
        if (bad.length) xs.push({ b, bad });
      }
    }
    if (xs.length) {
      at(ctx, xs[0].b);
      const heads = [...new Set(xs.map((a) => a.b.heading || ''))];
      ctx.loc = heads.slice(0, 3).join(' / ') + (heads.length > 3 ? ` 외 ${heads.length - 3}곳` : '');
      add('mark', 'error', `부적합 'X' 표시 ${xs.length}칸이 빨간색·굵게 되어 있습니다 → ○와 같이 검정·보통`);
      if (fix) {
        for (const a of xs) for (const r of a.bad) {
          const rp = kid(r, 'rPr');
          for (const n of ['b', 'bCs']) { const e = kid(rp, n); if (e) rp.removeChild(e); }
          const c = kid(rp, 'color');
          if (c) { for (const at0 of ['themeColor', 'themeShade', 'themeTint']) c.removeAttributeNS(W, at0); setWa(c, 'val', '000000'); }
        }
        markFixed(ctx);
      }
    }
    if (!alts.length) return;
    const forms = {}; for (const a of alts) forms[a.t] = (forms[a.t] || 0) + 1;
    const heads = [...new Set(alts.map((a) => a.b.heading || ''))];
    at(ctx, alts[0].b);
    ctx.loc = heads.slice(0, 3).join(' / ') + (heads.length > 3 ? ` 외 ${heads.length - 3}곳` : '');
    const list = Object.entries(forms).map(([k, v]) => `'${k}' ${v}칸`).join(', ');
    add('mark', 'warn', nCircle
      ? `점검결과 표시가 섞여 있습니다: '○' ${nCircle}칸, ${list} → '○'로 통일`
      : `점검결과 표시 ${list} → 양식 기준 '○'`);
    if (fix) {
      for (const a of alts) for (const p of all(a.tc, 'p')) replaceInParagraph(p, /[Ooㅇ◯〇]/g, '○');
      markFixed(ctx);
    }
  }

  // ───────────────────────── 규칙: 비고/현황사진 칸 ─────────────────────────
  /**
   * 비고 칸 (최종 제출본 기준)
   *  - 머리줄(구분·점검내용·점검결과·비고 줄)의 '비고': 음영 #E5E5E5 + 폰트 10. 머리줄 글자 크기가 섞이지 않도록 줄 전체를 10pt로
   *  - 아래쪽 '비고' 이름 칸: 폰트 10 (음영 없음). 내용 칸 글자 크기는 결과서마다 9·10pt로 달라 검사하지 않음
   *  - '현황사진' 칸은 양식상 음영을 넣지 않음 → 검사하지 않음
   *  - 머리줄 판단은 칸 글자가 '점검내용'·'점검결과'인 칸이 있는지로 (내용에 '점검결과'라는 말이 있는 비고 줄을 머리줄로 보지 않도록)
   */
  function ruleRemark(ctx) {
    const { cfg, fix, add } = ctx;
    const ptList = (s) => [...s].map((x) => (x ? x / 2 : '기본')).join('/') + 'pt';
    for (const b of ctx.blocks) {
      if (b.kind !== 'checklist' && b.kind !== 'summary') continue;
      for (const tr of kids(b.el, 'tr')) {
        const tcs = kids(tr, 'tc');
        const txt = tcs.map((c) => textOf(c).replace(/\s/g, ''));
        const i = txt.indexOf('비고');
        if (i < 0) continue;
        const tc = tcs[i];
        const header = (b.kind === 'summary' && i > 0) || txt.some((t) => /^(점검내용|점검결과|점검항목)$/.test(t));
        if (!header && !(i === 0 && tcs.length >= 2)) continue;
        const probs = [];
        if (header && cellFill(tc) !== cfg.labelFill) probs.push(`음영 #${cellFill(tc) || '없음'}`);
        const cells = header ? tcs.filter((c) => textOf(c).trim()) : [tc];
        const sizes = new Set(); for (const c of cells) for (const x of runSizes(c)) sizes.add(x);
        const wantSz = ctx.reportType === 'perf' && cfg.perfRemarkPt ? Math.round(cfg.perfRemarkPt * 2) : cfg.tableFontSz;
        const badSz = [...sizes].filter((x) => x !== wantSz);
        if (badSz.length) probs.push('폰트 ' + ptList(badSz));
        if (!probs.length) continue;
        at(ctx, b);
        const to = [];
        if (header && cellFill(tc) !== cfg.labelFill) to.push('#' + cfg.labelFill);
        if (badSz.length) to.push((header ? '머리줄 ' : '') + `폰트 ${wantSz / 2}pt`);
        add('remark', 'error', `${header ? '비고 머리칸' : '아래쪽 비고 칸'}: ${probs.join(', ')} → ${to.join(', ')}`);
        if (fix) {
          if (header) setCellFill(tc, cfg.labelFill);
          if (badSz.length) for (const c of cells) setRunSize(c, wantSz);
          markFixed(ctx);
        }
      }
    }
  }

  // ───────────────────────── 규칙: 점검표 비고 칸 수치값 ─────────────────────────
  // 비고 칸에는 측정값(접지저항 Ω·조도 lx·습도 %·온도 등)을 적지 않음 → 숫자(+단위)만 있는 칸을 비움
  const MEASURE_RE = /^[~≒약\s]*[\d][\d.,\s]*(?:[~\-／/]\s*[\d.,\s]+)?\s*(?:Ω|㏀|kΩ|MΩ|ohm|%|％|lx|lux|㏓|℃|°C|°|dB|㏈|V|mV|A|mA|W|ppm|m|㎜|mm|cm)?\s*$/i;
  function gridCols(tr) {
    let c = 0; return kids(tr, 'tc').map((tc) => { const at0 = c; c += Number(wa(kid(kid(tc, 'tcPr'), 'gridSpan'), 'val') || 1); return [at0, tc]; });
  }
  function ruleRemarkValue(ctx) {
    const { fix, add } = ctx;
    for (const b of ctx.blocks) {
      if (b.name !== 'tbl') continue;
      let col = -1; const hits = [];
      for (const tr of kids(b.el, 'tr')) {
        const cells = gridCols(tr);
        const txt = cells.map(([, c]) => textOf(c).replace(/\s/g, ''));
        const i = txt.indexOf('비고');
        if (i > 0 && txt.some((t) => /^(점검내용|점검결과|점검항목)$/.test(t))) { col = cells[i][0]; continue; }
        if (col < 0) continue;
        const hit = cells.find(([g]) => g === col);
        if (!hit) continue;
        const v = textOf(hit[1]).trim();
        if (v && MEASURE_RE.test(v)) hits.push([hit[1], v]);
      }
      if (!hits.length) continue;
      at(ctx, b);
      add('remarkValue', 'error', `점검표 비고 칸에 수치값 ${hits.length}개 (${hits.slice(0, 6).map((h) => h[1]).join(', ')}${hits.length > 6 ? ' …' : ''})` +
        (fix ? ' → 지웠습니다' : ' → 비고 칸에는 수치값을 적지 않습니다'));
      if (fix) {
        for (const [tc] of hits) for (const r of all(tc, 'r')) if (kid(r, 't')) r.parentNode.removeChild(r);
        markFixed(ctx);
      }
    }
  }

  // ───────────────────────── 규칙: 점검표 사진 크기 ─────────────────────────
  function rulePhotoSize(ctx) {
    const { cfg, fix, add } = ctx;
    const [wc, hc] = cfg.photoCm;
    const W0 = Math.round(wc * CM), H0 = Math.round(hc * CM), tol = 0.06 * CM;
    for (const b of ctx.blocks) {
      if (b.kind !== 'checklist') continue;
      const bad = {}; let warnN = 0, capN = 0;
      for (const d of all(b.el, 'inline', NS.wp)) {
        const ext = all(d, 'extent', NS.wp)[0]; if (!ext) continue;
        const xfrm = all(d, 'xfrm', NS.a)[0];
        const rotated = Math.round((xfrm ? Number(xfrm.getAttribute('rot') || 0) : 0) / 5400000) % 2 === 1;
        const cx = Number(ext.getAttribute('cx')), cy = Number(ext.getAttribute('cy'));
        const vw = rotated ? cy : cx, vh = rotated ? cx : cy;
        if (vw < 2 * CM || vh < 2 * CM) continue;            // 작은 아이콘·서명
        if (Math.abs(vw - W0) <= tol && Math.abs(vh - H0) <= tol) continue;
        const distort = Math.abs(vh / vw - H0 / W0) / (H0 / W0);
        const label = `${(vw / CM).toFixed(1)}×${(vh / CM).toFixed(1)}`;
        if (distort > cfg.imgFixMaxDistort) { warnN++; continue; }
        bad[label] = (bad[label] || 0) + 1;
        // 쪽 배치 지키기: 사진 줄(행)이 원래보다 높아지지 않을 만큼만 키움
        let Ht = H0;
        const tr = ancestor(d, 'tr'), h0 = tr && ctx.h0 && ctx.h0.get(tr);
        if (cfg.keepPageLayout !== false && h0 && !rotated && H0 > vh && H0 > (h0 - 20) * 635) { Ht = Math.max(vh, Math.floor((h0 - 20) * 635)); capN++; }   // h0: 트윕, 사진: EMU(1트윕=635)
        if (fix) {
          const nx = rotated ? Ht : W0, ny = rotated ? W0 : Ht;
          ext.setAttribute('cx', nx); ext.setAttribute('cy', ny);
          for (const e of all(d, 'ext', NS.a)) if (e.parentNode && ln(e.parentNode) === 'xfrm') { e.setAttribute('cx', nx); e.setAttribute('cy', ny); }
          ctx.dirty.doc = true;
        }
      }
      const n = Object.values(bad).reduce((a, v) => a + v, 0);
      if (n) { at(ctx, b); add('photoSize', 'error', `점검표 사진 크기 ${Object.keys(bad).join(', ')}cm ${n}장 → ${wc}×${hc}cm`, { fixed: fix }); }
      if (capN) { at(ctx, b); add('photoSize', 'info', `점검표 사진 ${capN}장은 사진 줄 높이가 기준보다 낮아, ${hc}cm로 키우면 표가 길어져 뒤쪽 쪽이 밀리므로 줄 높이에 맞는 만큼만 키움`); }
      if (warnN) { at(ctx, b); add('photoSize', 'warn', `점검표 사진 ${warnN}장은 가로세로 비율이 기준(${wc}×${hc}cm)과 많이 달라 수동 확인 필요`); }
    }
  }

  // ───────────────────────── 규칙: 주소 표기 ─────────────────────────
  const CITY = { 서울: '서울특별시', 부산: '부산광역시', 대구: '대구광역시', 인천: '인천광역시', 광주: '광주광역시', 대전: '대전광역시', 울산: '울산광역시', 세종: '세종특별자치시' };
  const ADDR_RE = /(^|[\s(])(서울|부산|대구|인천|광주|대전|울산|세종)시(?=\s+\S+[구군동])/g;
  function ruleAddress(ctx) {
    const { add } = ctx;
    const found = {};
    for (const b of ctx.blocks) for (const p of parasOf(b.el)) {
      if (inFallback(p)) continue;
      for (const m of ownText(p).matchAll(ADDR_RE)) {
        const k = m[2] + '시';
        if (!found[k]) found[k] = { n: 0, b };
        found[k].n++;
      }
    }
    for (const k in found) {
      const full = CITY[k.slice(0, -1)];
      at(ctx, found[k].b);
      add('address', 'warn', `주소 줄임 표기 '${k}' ${found[k].n}곳 → '${full}'`, { suggest: suggestion(k, full, 'addr', `주소 '${k}' → '${full}' (주소 안의 표기만)`) });
    }
    // 같은 도로명 주소인데 괄호 안 동 이름이 다름 (예: '○○대로 12(가동)' / '○○대로 12(나동)')
    const ROAD_RE = /([가-힣A-Za-z0-9]+(?:대로|로|길))\s*(\d+(?:-\d+)?)\s*\(\s*([가-힣0-9]+동)\s*[,)]/g;
    const roads = new Map();
    for (const b of ctx.blocks) for (const p of parasOf(b.el)) {
      if (inFallback(p)) continue;
      for (const m of ownText(p).matchAll(ROAD_RE)) {
        const key = m[1] + ' ' + m[2];
        if (!roads.has(key)) roads.set(key, new Map());
        const dm = roads.get(key);
        if (!dm.has(m[3])) dm.set(m[3], { n: 0, b });
        dm.get(m[3]).n++;
      }
    }
    const cn = (ctx.client || '').replace(/\s/g, '');
    for (const [key, dm] of roads) {
      if (dm.size < 2) continue;
      // 많이 쓴 동 이름을 기준으로, 같으면 고객사명에 들어 있는 동 이름을 기준으로
      const list = [...dm.entries()].sort((a, b) => b[1].n - a[1].n || (cn.includes(b[0].slice(0, -1)) ? 1 : 0) - (cn.includes(a[0].slice(0, -1)) ? 1 : 0));
      const [best] = list[0];
      for (const [dong, v] of list.slice(1)) {
        at(ctx, v.b);
        add('address', 'warn', `같은 주소의 동 이름이 다릅니다: '${key}(${best})' ${list[0][1].n}곳 / '(${dong})' ${v.n}곳 — 어느 쪽이 맞는지 확인`,
          { suggest: suggestion(dong, best, 'all', `'${dong}' → '${best}' (${key} 주소)`) });
      }
    }
  }

  // ───────────────────────── 규칙: 현황표 폰트·굵기 ─────────────────────────
  // ── 표 줄 높이 추정(글자 크기를 바꾸면 줄바꿈이 늘어 표가 길어지는지 보려고). 단위 twip ──
  function charEm(ch) {
    if (/[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7AF\u3000-\u9FFF\uFF00-\uFFEF]/.test(ch)) return 1;
    if (ch === ' ') return 0.3;
    if (/[A-Z0-9#%&@MW]/.test(ch)) return 0.62;
    return 0.5;
  }
  /** 칸 안 문단마다 줄 수·줄 높이 추정 (그림은 그 높이) */
  function cellParas(tc, szFor) {
    const w = Number(wa(kid(kid(tc, 'tcPr'), 'tcW'), 'w') || 0);
    const avail = Math.max(200, w - 216);
    const out = [];
    for (const p of kids(tc, 'p')) {
      const runs = all(p, 'r').filter((r) => kid(r, 't'));
      let width = 0, maxSz = 0;
      for (const r of runs) {
        const sz = (szFor && szFor(r)) || effSize(r) || 20; maxSz = Math.max(maxSz, sz);
        for (const ch of textOf(r)) width += charEm(ch) * sz * 10;
      }
      if (!maxSz) maxSz = 20;
      let img = 0;
      for (const e of all(p, 'extent', NS.wp)) img = Math.max(img, Number(e.getAttribute('cy') || 0) / 635);
      const lines = Math.max(1, Math.ceil(width * 1.04 / avail));   // 4% 여유: Word 글자 폭이 조금 넓을 수 있음
      out.push({ lines, img: img > 0, h: img > 0 ? Math.max(img + 20, runs.length ? lines * maxSz * 10 * 1.3 : 0) : lines * maxSz * 10 * 1.3 });   // 그림 줄: 그림 높이 + 약간
    }
    return out;
  }
  const cellLinesHeight = (tc, szFor) => cellParas(tc, szFor).reduce((a, x) => a + x.h, 0);
  const cellLineCount = (tc, szFor) => cellParas(tc, szFor).reduce((a, x) => a + x.lines, 0);
  function rowHeightEst(tr) {
    const th = kid(kid(tr, 'trPr'), 'trHeight');
    const min = th ? Number(wa(th, 'val') || 0) : 0;
    if (th && wa(th, 'hRule') === 'exact') return min;
    let h = 0;
    for (const tc of kids(tr, 'tc')) { const ps = cellParas(tc); h = Math.max(h, ps.reduce((a, x) => a + x.h, 0) + (ps.some((x) => x.img) ? 0 : 60)); }
    return Math.max(min, h);
  }
  const rowIsBlank = (tr) => kids(tr, 'tc').every((tc) => !textOf(tc).trim() && !all(tc, 'drawing').length && !kid(kid(tc, 'tcPr'), 'vMerge'));

  function ruleStatusFont(ctx) {
    const { cfg, fix, add } = ctx;
    for (const b of ctx.blocks) {
      if (b.kind !== 'status') continue;
      // 이름 칸(음영) = 표 글자 크기(10pt), 내용 칸 = statusContentSz, 아래 작성 안내문("1. 계통 상세도는 … 작성한다", 8pt)은 검사하지 않음
      const contentSz = cfg.statusContentSz || cfg.tableFontSz;
      const lab = { n: 0, seen: new Set() }, con = { n: 0, seen: new Set() };
      let boldBad = 0, wrapMore = 0;
      const todo = [];
      for (const tc of all(b.el, 'tc')) {
        if (ancestor(tc, 'tbl') !== b.el) continue;
        const t = textOf(tc).trim();
        if (!t) continue;
        if (/^\d+\.\s*\S/.test(t) && /(작성|기재|표기|한다)/.test(t)) continue;
        const label = !!cellFill(tc) && cellFill(tc) !== 'FFFFFF' && cellFill(tc) !== 'AUTO';
        const want = label ? cfg.tableFontSz : contentSz, acc = label ? lab : con;
        const ss = [...runSizes(tc)].filter((x) => x !== want);
        if (ss.length) {
          acc.n++; ss.forEach((x) => acc.seen.add(x ? x / 2 + 'pt' : '기본'));
          // 글자를 키우면 줄이 늘어 표가 길어지는 칸인지 (그러면 뒤쪽 전체가 밀림)
          const grows = want > Math.max(...ss.map((x) => x || 20)) && cellLineCount(tc, () => want) > cellLineCount(tc);
          if (grows) wrapMore++;
          todo.push({ tc, want, grows });
        }
        if (!label && hasBold(tc)) { boldBad++; if (fix) removeBold(tc); }
      }
      // 쪽 배치 지키기(기본): 키웠을 때 줄이 느는 칸이 하나라도 있으면 이 표는 글자 크기를 그대로 둠
      const keep = cfg.keepPageLayout !== false && wrapMore > 0;
      if (fix && !keep) for (const x of todo) setRunSize(x.tc, x.want);
      if (lab.n || con.n || boldBad) {
        at(ctx, b);
        const parts = [];
        if (lab.n) parts.push(`이름 칸 폰트 ${[...lab.seen].join('/')} → ${cfg.tableFontSz / 2}pt ${lab.n}칸`);
        if (con.n) parts.push(`내용 칸 폰트 ${[...con.seen].join('/')} → ${contentSz / 2}pt ${con.n}칸`);
        if (boldBad) parts.push(`내용 칸 굵게 ${boldBad}칸`);
        if (keep) {
          add('statusFont', 'warn', '현황표 ' + parts.join(', ') + ` — 키우면 ${wrapMore}칸이 두 줄 이상으로 늘어 표가 길어지고 뒤쪽 쪽이 모두 밀리므로 글자 크기는 그대로 둠 (필요하면 Word에서 칸 너비를 넓힌 뒤 직접 변경)`, { fixed: false });
          if (fix && boldBad) ctx.dirty.doc = true;
        } else {
          add('statusFont', 'error', '현황표 ' + parts.join(', '));
          if (fix) markFixed(ctx);
        }
      }
    }
  }

  // ───────────────────────── 쪽 배치 지키기: 고친 뒤 표가 길어졌으면 그 표의 빈 줄로 상쇄 ─────────────────────────
  function snapHeights(ctx) {
    ctx.h0 = new Map();
    for (const b of ctx.blocks) {
      if (b.name !== 'tbl') continue;
      for (const tr of kids(b.el, 'tr')) ctx.h0.set(tr, rowHeightEst(tr));
    }
  }
  function ruleLayoutGuard(ctx) {
    const { cfg, fix, add } = ctx;
    if (!ctx.h0 || cfg.keepPageLayout === false) return;
    let carry = 0, carryFrom = null; const left = [];
    for (const b of ctx.blocks) {
      if (b.name !== 'tbl' || b.kind === 'title') continue;
      const trs = kids(b.el, 'tr');
      let before = 0, after = 0;
      for (const tr of trs) { const h0 = ctx.h0.get(tr); if (h0 == null) continue; before += h0; after += rowHeightEst(tr); }
      const grow = after - before;
      const need = Math.max(0, grow) + carry;
      if (need <= 40) { carry = 0; carryFrom = null; continue; }
      if (b.kind === 'other') { carry = need; continue; }   // 양식 표는 건드리지 않고 다음 표에서
      const blanks = trs.filter(rowIsBlank);
      let cut = 0; const drop = [];
      for (let i = blanks.length - 1; i >= 0 && cut < need; i--) { drop.push(blanks[i]); cut += rowHeightEst(blanks[i]); }
      at(ctx, b);
      if (drop.length) {
        if (fix) for (const tr of drop) tr.parentNode.removeChild(tr);
        add('layoutGuard', 'info', `${tblLabel(b)}가 고친 뒤 약 ${(need / 567).toFixed(2)}cm 길어져 빈 줄 ${drop.length}개를 줄임 (뒤쪽 쪽 배치 유지)`, { fixed: !!fix });
      }
      const rest = Math.max(0, need - cut);
      if (rest > 40 && grow > 40) left.push(b);
      carry = carryFrom ? 0 : rest; carryFrom = rest > 40 ? b : null;   // 남은 길이는 바로 다음 표에서 한 번만 상쇄 시도
    }
    if (left.length) {
      at(ctx, left[0]);
      ctx.loc = left.slice(0, 4).map((b) => b.heading || tblLabel(b)).join(' / ');
      add('layoutGuard', 'warn', `고친 뒤 길어진 표에 줄일 빈 줄이 모자란 곳 ${left.length}곳 — 이 부분부터 쪽이 밀릴 수 있으니 Word에서 확인`);
    }
  }

  // ───────────────────────── 규칙: 상세도 그림 크기 ─────────────────────────
  function ruleImage(ctx) {
    const { cfg, fix, add } = ctx;
    const W0 = Math.round(cfg.imgWidthCm * CM);
    const Hs = cfg.imgHeightsCm.map((h) => Math.round(h * CM));
    const tol = 0.05 * CM;
    for (const b of ctx.blocks) {
      if (b.kind !== 'status') continue;
      for (const tc of all(b.el, 'tc')) {
        if (ancestor(tc, 'tbl') !== b.el) continue;
        const inl = all(tc, 'inline', NS.wp).concat(all(tc, 'anchor', NS.wp)).filter((d) => ancestor(d, 'tc') === tc);
        if (!inl.length) continue;
        at(ctx, b);
        if (inl.length > 1) { add('image', 'info', `현황표 한 칸에 그림 ${inl.length}개 — 크기 기준(17×10 / 17×22.3cm) 수동 확인`); continue; }
        const d = inl[0];
        const ext = all(d, 'extent', NS.wp)[0]; if (!ext) continue;
        const xfrm = all(d, 'xfrm', NS.a)[0];
        const rot = xfrm ? Number(xfrm.getAttribute('rot') || 0) : 0;
        const rotated = Math.round(rot / 5400000) % 2 === 1;
        let cx = Number(ext.getAttribute('cx')), cy = Number(ext.getAttribute('cy'));
        const vw = rotated ? cy : cx, vh = rotated ? cx : cy;
        const okW = Math.abs(vw - W0) <= tol;
        const okH = Hs.some((h) => Math.abs(vh - h) <= tol);
        if (okW && okH) continue;
        // 최종 제출본 기준: 비율과 관계없이 17×10 (원래 높이가 15cm 넘는 세로형은 17×22.3)
        const sortedH = Hs.slice().sort((a, b) => a - b);
        let best = sortedH[0];
        if (sortedH.length > 1 && vh > (cfg.imgTallCm || 15) * CM) best = sortedH[sortedH.length - 1];
        const distort = cfg.imgForce ? 0 : Math.abs(vh * W0 / vw - best) / best;
        const label = `${(vw / CM).toFixed(1)}×${(vh / CM).toFixed(1)}cm`;
        // 그림을 키우면 그 쪽이 넘쳐 뒤의 모든 쪽이 밀릴 수 있음: 원래 높이 + (여백 수정으로 늘어난 본문 높이)까지만 키움
        let capNote = '';
        if (best > vh + tol) {
          const room = cfg.keepPageLayout === false ? Infinity : 0;   // 쪽을 꽉 채운 그림을 키우면 뒤쪽이 밀림 → 키우지 않음
          const cap = Math.round(vh + room);
          if (cap < best - tol) { capNote = ` (기준 ${(best / CM).toFixed(1)}cm로 키우면 다음 쪽으로 넘어갈 수 있어 키우지 않음)`; best = cap; }
        }
        if (okW && Math.abs(vh - best) <= tol) {
          if (capNote) add('image', 'info', `상세도 그림 높이 ${label} — 기준 22.3cm보다 작지만, 키우면 다음 쪽으로 넘어가 뒤쪽 전체가 밀릴 수 있어 그대로 둡니다`);
          continue;
        }
        const target = `${cfg.imgWidthCm}×${(best / CM).toFixed(1)}cm`;
        if (distort > cfg.imgFixMaxDistort) {
          add('image', 'warn', `상세도 그림 크기 ${label} — 기준(17×10 / 17×22.3cm)과 비율 차이가 커서 수동 조정 필요 (가까운 기준 ${target})`);
          continue;
        }
        add('image', capNote ? 'warn' : 'error', `상세도 그림 크기 ${label} → ${target}${capNote}`);
        if (fix) {
          const nx = rotated ? best : W0, ny = rotated ? W0 : best;
          ext.setAttribute('cx', nx); ext.setAttribute('cy', ny);
          for (const e of all(d, 'ext', NS.a)) if (e.parentNode && ln(e.parentNode) === 'xfrm') { e.setAttribute('cx', nx); e.setAttribute('cy', ny); }
          markFixed(ctx);
        }
      }
    }
  }

  // ───────────────────────── 규칙: 연락처 ─────────────────────────
  const PHONE = /(\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]\d{4})|(\d{4}-\d{4})|(국번\s*없이\s*\d{3})|(^|\D)(1\d{2}|119|112)(\D|$)/;
  function ruleContact(ctx) {
    const { add } = ctx;
    const isContact = (t) => /^(연락처|전화번호|연락처\(전화\)|휴대폰|핸드폰|비상연락처|TEL)$/i.test(t);
    const isLabel = (c) => { const f = cellFill(c); return !!f && f !== 'FFFFFF' && f !== 'AUTO'; };
    const empty = (c) => !textOf(c).replace(/[\s\-–()]/g, '');
    for (const b of ctx.blocks) {
      if (b.name !== 'tbl') continue;
      const m = tableModel(b.el);
      if (!m.ok) continue;
      // (1) '연락처/전화번호' 항목이 비어 있는지
      m.rows.forEach((row, ri) => {
        const labels = row.cells.filter((c) => isLabel(c.tc)).length;
        row.cells.forEach((cell, ci) => {
          if (!isContact(textOf(cell.tc).replace(/\s/g, ''))) return;
          const empties = [];
          const right = row.cells[ci + 1];
          if (labels < 2 && right && !isLabel(right.tc)) {
            if (empty(right.tc)) empties.push('옆 칸');
          } else {
            for (let r = ri + 1; r < m.rows.length; r++) {
              const below = m.rows[r].cells.find((c) => c.s <= cell.s && c.e > cell.s);
              if (!below || isLabel(below.tc)) continue;
              const vm = kid(kid(below.tc, 'tcPr'), 'vMerge');
              if (vm && wa(vm, 'val') !== 'restart') continue;
              const left = m.rows[r].cells.filter((c) => c.e <= cell.s && !isLabel(c.tc) && !empty(c.tc));
              if (left.length && empty(below.tc)) empties.push(textOf(left[left.length - 1].tc).trim().slice(0, 20) || (r - ri) + '번째 행');
            }
          }
          if (empties.length) { at(ctx, b); add('contact', 'error', `연락처가 비어 있습니다 (${empties.slice(0, 5).join(', ')}) — 연락처 추가 필요`); }
        });
      });
      // (2) 비상 연락·보고 체계도: 이름이 적힌 칸마다 전화번호가 있어야 함
      if (/비상\s*연락|보고\s*체계|연락\s*체계|비상\s*연락망/.test(b.heading)) {
        const missing = [];
        m.rows.forEach((row, ri) => row.cells.forEach((c, ci) => {
          if (isLabel(c.tc)) return;
          const t = textOf(c.tc).trim();
          if (t.length < 2 || PHONE.test(t)) return;
          // 절차·안내 문구(▶ 사실의 확인, • 산업재해 발생 …)는 사람·기관 칸이 아님
          if (/^[▶►▷•※□■◆◇○●◎\-·*]/.test(t) || /[을를]\s*$|확인$|조치$|보고$|발생$/.test(t)) return;
          // 전화번호가 오른쪽 칸 또는 바로 아래 칸에 있는 표 형식
          const right = row.cells[ci + 1];
          if (right && PHONE.test(textOf(right.tc))) return;
          const nxt = m.rows[ri + 1];
          const below = nxt && nxt.cells.find((x) => x.s <= c.s && x.e > c.s);
          if (below && PHONE.test(textOf(below.tc)) && textOf(below.tc).replace(/[\d\s\-–()~]/g, '').length < 6) return;
          if (/(지청|공단|본부|센터|회관|공제회|병원|소방|경찰|구청|시청|관리자|담당|대표|팀장|소장|과장|부장|주임|사원|㈜|\(주\)|주식회사|KT|kt|케이티|[가-힣]{2,4}\s*$)/.test(t) && !/[.。]$/.test(t) && t.length <= 40) missing.push(t.replace(/\s+/g, ' ').slice(0, 24));
        }));
        if (missing.length) { at(ctx, b); add('contact', 'error', `비상연락체계에 연락처(전화번호)가 없는 칸: '${missing.slice(0, 6).join("', '")}'${missing.length > 6 ? ` 외 ${missing.length - 6}칸` : ''} — 연락처 추가 필요`); }
      }
    }
  }

  // ───────────────────────── 규칙: 오타·고객사명 ─────────────────────────
  /** 같은 표에서 현장명 줄 근처(위 2줄~아래 3줄)의 '주소·소재지' 칸 값 */
  function nearbyAddress(tbl, tr) {
    const rows = kids(tbl, 'tr'); const i0 = Math.max(0, rows.indexOf(tr));
    for (let i = Math.max(0, i0 - 2); i <= Math.min(rows.length - 1, i0 + 3); i++) {
      const tcs = kids(rows[i], 'tc');
      for (let k = 0; k + 1 < tcs.length; k++) {
        if (/^(주소|소재지|현장주소|건물주소|위치)$/.test(textOf(tcs[k]).replace(/[\s()]/g, ''))) {
          const v = textOf(tcs[k + 1]).trim(); if (v && v.length <= 80) return v;
        }
      }
    }
    return '';
  }
  function ruleTypo(ctx) {
    const { cfg, fix, add } = ctx;
    const dict = (cfg.typos || []).filter((p) => p && p[0] && p[0] !== p[1]);
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const client = ctx.client;
    const cn = client.replace(/\s/g, '');
    const ignore = (cfg.ignoreNames || []).map((x) => x.replace(/\s/g, '')).filter(Boolean);
    const seenSite = new Set();
    // 다른 현장명(복사·붙여넣기 오류): 명칭/상호/건물명 칸 값이 고객사명과 다름
    if (cn) {
      // 이 결과서 현장의 주소(고객사명 줄 근처 주소 칸 중 가장 많이 쓴 것) — 다른 현장 주소 수정안에 사용
      const ownA = {};
      for (const { v, b, tr } of ctx.siteVals || []) {
        const vn = v.replace(/\s/g, '');
        if (!(vn === cn || vn.includes(cn) || cn.includes(vn))) continue;
        const a = nearbyAddress(b.el, tr); if (a) ownA[a] = (ownA[a] || 0) + 1;
      }
      const ownAddr = Object.keys(ownA).sort((a, b) => ownA[b] - ownA[a])[0] || '';
      for (const { v, b, tr } of ctx.siteVals || []) {
        const vn = v.replace(/\s/g, '');
        if (vn === cn || vn.includes(cn) || cn.includes(vn) || seenSite.has(vn) || ignore.includes(vn)) continue;
        seenSite.add(vn); at(ctx, b);
        if (lev(vn, cn) <= 1) { add('typo', 'error', `고객사명 오타 '${v}' → '${client}'`, { suggest: suggestion(v, client, 'all', `'${v}' → '${client}' (문서 전체)`) }); continue; }
        const addr = nearbyAddress(b.el, tr);
        add('typo', 'error', `다른 현장명 '${v}' — 이 결과서의 고객사는 '${client}' 입니다 (다른 결과서에서 복사한 내용인지 확인)` +
          (addr ? ` · 같은 표의 주소 '${addr}'도 다른 현장 주소인지 확인` : ''),
          { suggest: suggestion(v, client, 'all', `'${v}' → '${client}' (문서 전체, 주소 등 같이 복사된 내용은 직접 확인)`) });
        if (addr && ownAddr && addr.replace(/\s/g, '') !== ownAddr.replace(/\s/g, ''))
          add('address', 'error', `다른 현장 주소 '${addr}' ('${v}' 표) — 이 결과서 현장 주소는 '${ownAddr}'`,
            { suggest: suggestion(addr, ownAddr, 'all', `주소 '${addr}' → '${ownAddr}' (이 결과서 현장 주소)`) });
      }
    }
    // 고객사명 띄어쓰기 표기 혼용 (예: '○○호텔 서울 갤러리' / '○○호텔서울갤러리')
    if (cn.length >= 4) {
      const re = looseRe(cn), vars = {}; let firstB = null;
      for (const b of ctx.blocks) for (const p of parasOf(b.el)) {
        if (inFallback(p)) continue;
        for (const m of ownText(p).matchAll(re)) { vars[m[0]] = (vars[m[0]] || 0) + 1; firstB = firstB || b; }
      }
      const keys = Object.keys(vars).sort((a, b) => vars[b] - vars[a]);
      if (keys.length > 1) {
        at(ctx, firstB);
        add('typo', 'warn', `고객사명 띄어쓰기가 섞여 있습니다: ${keys.map((k) => `'${k}' ${vars[k]}곳`).join(', ')}`,
          { suggest: suggestion(cn, keys[0], 'all', `고객사명을 한 가지로 통일 → '${keys[0]}' (오른쪽 칸에서 표기 선택)`) });
      }
    }
    for (const b of ctx.blocks) {
      for (const p of parasOf(b.el)) {
        const raw = ownText(p);
        if (!raw.trim()) continue;
        if (inFallback(p)) {
          // 글상자 예비본(Fallback): 알림 없이 같은 수정만
          if (fix) for (const [wrong, right] of dict) if (raw.includes(wrong)) { replaceInParagraph(p, new RegExp(esc(wrong), 'g'), right); ctx.dirty.doc = true; }
          continue;
        }
        for (const [wrong, right] of dict) {
          if (!raw.includes(wrong)) continue;
          at(ctx, b);
          add('typo', 'error', `오타 '${wrong}' → '${right}'`);
          if (fix) { replaceInParagraph(p, new RegExp(esc(wrong), 'g'), right); markFixed(ctx); }
        }
        // 고객사명 유사 표기(1~2글자 차이)
        if (cn.length >= 4 && !ignore.some((x) => raw.replace(/\s/g, '').includes(x))) {
          const compact = raw.replace(/\s/g, '');
          const head = cn.slice(0, 2), tail = cn.slice(-2);
          const seen = new Set();
          const exact = []; for (let q = compact.indexOf(cn); q >= 0; q = compact.indexOf(cn, q + 1)) exact.push(q);
          for (let i = 0; i < compact.length; i++) {
            if (compact.substr(i, 2) !== head) continue;
            if (exact.some((q) => i >= q - 2 && i < q + cn.length)) continue;
            for (let L = cn.length - 1; L <= cn.length + 2; L++) {
              const s = compact.substr(i, L);
              if (s.length < L || s === cn || !s.endsWith(tail) && !s.endsWith(cn.slice(-1))) continue;
              const d = lev(s, cn);
              if (d >= 1 && d <= 2 && !seen.has(s) && !seenSite.has(s)) {
                seen.add(s); at(ctx, b);
                add('typo', 'warn', `고객사명 표기 다름 '${s}' (표지: '${client}') — 오타인지 확인`, { suggest: suggestion(s, client, 'all', `'${s}' → '${client}' (문서 전체)`) });
              }
            }
          }
        }
        // 같은 단어 반복
        const rep = raw.match(/(^|\s)([가-힣A-Za-z]{2,})\s+\2(?=\s|$|[.,])/);
        if (rep) { at(ctx, b); add('typo', 'warn', `같은 단어 반복 '${rep[2]} ${rep[2]}'`, { suggest: suggestion(rep[2] + ' ' + rep[2], rep[2], 'all', `'${rep[2]} ${rep[2]}' → '${rep[2]}'`) }); }
      }
    }
  }

  // ───────────────────────── 규칙: 유지보수·관리 표기 ─────────────────────────
  function ruleDot(ctx) {
    const { cfg, fix, add } = ctx;
    const D = '[·∙•ㆍ・‧⋅]';
    let dot = cfg.dot;
    if (!dot || dot === 'auto') {
      // 문서 안에서 가장 많이 쓴 가운뎃점(없으면 ∙)
      const cnt = {};
      for (const b of ctx.blocks) for (const m of textOf(b.el).matchAll(/유지보수\s*([·∙•ㆍ・‧⋅])\s*관리/g)) cnt[m[1]] = (cnt[m[1]] || 0) + 1;
      dot = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || '∙';
    }
    const want = '유지보수' + dot + '관리';
    // 유지보수 관리 / 유지보수∙관리 / 유지관리•점검결과서 … → 유지보수·관리 (점검)
    const reStrict = new RegExp(`유지보수\\s*${D}?\\s*관리(\\s*${D}\\s*(?=점검))?`, 'g');
    const reLoose = new RegExp(`유지(?:보수)?\\s*${D}?\\s*관리(\\s*${D}\\s*(?=점검))?`, 'g');
    const repl = (m) => want + (m[1] ? ' ' : '');
    const tally = {};
    const scan = (paras, locFn) => {
      for (const { p, b } of paras) {
        const raw = ownText(p);
        if (!raw.includes('관리')) continue;
        const fb = inFallback(p);
        // '유지관리'는 문서 용어 자리(표지·목차·제목·점검표 등)에서만 고침 (부서명 '시설유지관리팀' 등 보호)
        const loose = b && (b.isHeading || b.toc || b.kind === 'title' || b.sec < ctx.firstBodySection) ||
          /점검결과서|체크리스트|점검표|안전조치|성능점검|점검\s*설비/.test(raw);
        const re = loose ? reLoose : reStrict;
        const ms = [...raw.matchAll(re)].filter((m) => repl(m) !== m[0]);
        if (!ms.length) continue;
        if (fb) { if (fix) { replaceInParagraph(p, new RegExp(re.source, 'g'), repl); ctx.dirty.doc = true; } continue; }
        for (const m of ms) tally[m[0]] = (tally[m[0]] || 0) + 1;
        locFn(b);
        add('dot', 'warn', `'${[...new Set(ms.map((m) => m[0]))].join("', '")}' → '${want}'`);
        if (fix) { replaceInParagraph(p, new RegExp(re.source, 'g'), repl); markFixed(ctx); }
      }
    };
    const paras = [];
    for (const b of ctx.blocks) for (const p of parasOf(b.el)) paras.push({ p, b });
    scan(paras, (b) => at(ctx, b));
    for (const path in ctx.parts) {
      const part = ctx.parts[path]; if (!part.doc) continue;
      const before = ctx.issues.length;
      scan(all(part.doc, 'p').map((p) => ({ p, b: null })), () => { ctx.loc = path.replace('word/', ''); ctx.page = null; });
      if (fix && ctx.issues.length > before) part.dirty = true;
    }
    // 개별 건이 많으면 요약으로 묶기
    const mine = ctx.issues.filter((i) => i.rule === 'dot');
    if (mine.length > 40) {
      const fixed = mine.every((i) => i.fixed);
      for (let i = ctx.issues.length - 1; i >= 0; i--) if (ctx.issues[i].rule === 'dot') ctx.issues.splice(i, 1);
      ctx.issues.push({ rule: 'dot', ruleName: RULES.dot, sev: 'warn', loc: '문서 전체', page: null, fixed,
        msg: `'유지보수·관리' 표기 혼용 ${mine.length}개 문단 (` + Object.entries(tally).map(([k, v]) => `'${k}' ${v}회`).join(', ') + `) → '${want}'` });
    }
  }

  // ───────────────────────── 규칙: 글꼴 ─────────────────────────
  function ruleFont(ctx) {
    const { cfg, fix, add } = ctx;
    const allowed = new Set(cfg.allowedFonts);
    const counts = {};
    const locs = {};
    const coverFonts = {};
    for (const b of ctx.blocks) {
      if (b.sec < ctx.firstBodySection) {
        // 표지·목차 앞 장식 글꼴은 디자인 요소일 수 있어 알림만
        for (const rf of all(b.el, 'rFonts')) for (const a of ['ascii', 'hAnsi', 'eastAsia']) {
          const f = wa(rf, a); if (f && !allowed.has(f)) coverFonts[f] = (coverFonts[f] || 0) + 1;
        }
        continue;
      }
      for (const rf of all(b.el, 'rFonts')) {
        const r = rf.parentNode && rf.parentNode.parentNode;
        if (!r || ln(r) !== 'r' || !textOf(r).trim()) continue;
        let bad = false;
        for (const a of ['ascii', 'hAnsi', 'eastAsia']) {
          const f = wa(rf, a);
          if (f && !allowed.has(f)) {
            counts[f] = (counts[f] || 0) + 1; bad = true;
            (locs[f] = locs[f] || new Set()).add(b.heading);
            if (fix) { setWa(rf, a, cfg.font); delWa(rf, a + 'Theme'); }
          }
        }
        if (bad && fix) ctx.dirty.doc = true;
      }
    }
    for (const f in counts) {
      ctx.loc = [...locs[f]].slice(0, 3).join(' / ') + (locs[f].size > 3 ? ` 외 ${locs[f].size - 3}곳` : '');
      add('font', 'warn', `비표준 글꼴 '${f}' ${counts[f]}곳 → '${cfg.font}'`, { fixed: fix });
    }
    for (const f in coverFonts) { ctx.loc = '표지'; ctx.page = null; add('font', 'info', `표지 글꼴 '${f}' ${coverFonts[f]}곳 — 표지 디자인 글꼴인지 확인 (자동 수정 안 함)`); }
  }

  // ───────────────────────── 규칙: 목차 ─────────────────────────
  function ruleToc(ctx) {
    const { cfg, fix, add } = ctx;
    if (!ctx.tocLines.length) { ctx.loc = '목차'; add('toc', 'error', '목차를 찾지 못했습니다'); return; }
    // 본문 제목 목록
    const heads = [];
    for (const b of ctx.blocks) {
      if (b.kind === 'title') heads.push({ b, chapter: b.chapter, num: b.chapter, text: textOf(kids(kids(b.el, 'tr')[0], 'tc')[1]).trim(), level: 1 });
      else if (b.kind === 'titlePara') {
        const lines = b.titleLines || [];
        // 글상자 제목이 여러 줄이면 앞줄부터 이어 붙인 어느 것과 같아도 일치로 봄(뒤쪽 줄은 넘쳐 안 보이는 경우가 있음)
        const alts = lines.map((_, i) => lines.slice(0, i + 1).join(' '));
        heads.push({ b, chapter: b.chapter, num: b.chapter, text: lines.join(' '), alts, level: 1 });
      }
      else if (b.isHeading && b.chapter) {
        const m = textOf(b.el).trim().match(/^(\d+(?:-\d+)?)\.\s*(.*)$/);
        if (m && !m[1].includes('-')) heads.push({ b, chapter: b.chapter, num: m[1], text: m[2].trim(), level: 2 });
      }
    }
    let chapter = '';
    const used = new Set();
    let bmId = 900000;
    let anyField = false;
    const blanks = [], changes = [];
    if (!ctx.pagesReliable) {
      ctx.loc = '목차';
      add('toc', 'info', '이 파일에는 Word 쪽 배치 정보가 부족해 목차 쪽번호를 대조할 수 없습니다' + (cfg.rules.tocFields ? ' — 수정본은 Word에서 열 때 목차 쪽번호가 자동 갱신됩니다' : ''));
    }
    for (const L of ctx.tocLines) {
      const t = L.text;
      const m = t.match(/^\s*([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]|\d+)\s*\.\s*(.*?)\s*(\d+)?\s*$/);
      ctx.loc = '목차: ' + t.replace(/\d+\s*$/, '').trim(); ctx.page = null;
      if (!m) continue;
      const [, num, title, pg = ''] = m;
      let h;
      if (/[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]/.test(num)) { chapter = num; h = heads.find((x) => x.level === 1 && x.chapter === num); }
      else h = heads.find((x) => x.level === 2 && x.chapter === chapter && x.num === num && !used.has(x));
      if (!h) {
        // 번호만 다르거나(3. ↔ 3-1.) 뒤에 말이 붙은 본문 제목이 있으면 함께 알려 줌
        const nt = norm(title);
        const near = nt.length >= 4 && ctx.blocks.find((b) => b.isHeading && (!chapter || b.chapter === chapter) && norm(textOf(b.el)).includes(nt));
        add('toc', 'error', `목차 항목 '${num}. ${title}' 에 해당하는 본문 제목이 없습니다` +
          (near ? ` — 본문에는 '${textOf(near.el).trim().slice(0, 60)}' (번호·제목 확인)` : ''));
        continue;
      }
      used.add(h);
      const okTitle = (h.alts || [h.text]).some((x) => norm(x) === norm(title) || norm(x) === norm(ownTextLive(L.el)));
      if (!okTitle) add('toc', 'error', `목차 제목과 본문 제목이 다릅니다 — 목차 '${title}' / 본문 '${h.text}'`,
        { suggest: suggestion(title, (h.alts && h.alts[0]) || h.text, 'toc:' + ctx.tocLines.indexOf(L), `목차 '${title}' → '${(h.alts && h.alts[0]) || h.text}' (본문 제목에 맞춤)`) });
      const est = ctx.pagesReliable && h.b.page ? h.b.page : null;
      const doFix = fix && cfg.rules.tocFields;
      const label = `${num}. ${title}`.slice(0, 24);
      if (!pg) blanks.push(est ? `${label} → ${est}` : label);
      else if (est && Number(pg) !== est) changes.push(`${label} ${pg}→${est}`);
      if (doFix) {
        const name = '_KtqaToc' + (bmId - 899999);
        if (insertPageRef(ctx, L.el, h.b.el, name, bmId++, est || pg)) anyField = true;
      }
    }
    {
      const doFix = fix && cfg.rules.tocFields;
      const basis = ctx.pageMethod === 'direct' ? 'Word 마지막 저장 때의 쪽 배치와 바닥글 쪽번호 기준' : '본문 위치로 계산';
      const list = (a) => a.slice(0, 8).join(', ') + (a.length > 8 ? ` 외 ${a.length - 8}곳` : '');
      ctx.loc = '목차'; ctx.page = null;
      if (blanks.length) add('toc', 'error', `목차 쪽번호가 비어 있는 항목 ${blanks.length}곳` +
        (ctx.pagesReliable ? ` (${basis}): ${list(blanks)}` : `: ${list(blanks)}`) +
        (doFix ? (ctx.pagesReliable ? ' → 써 넣었습니다' : ' → 수정본은 Word에서 열 때 쪽번호가 채워집니다') : ''), { fixed: doFix });
      if (changes.length) add('toc', 'warn', `목차 쪽번호가 실제 쪽과 다른 항목 ${changes.length}곳 (${basis}): ${list(changes)}` +
        (doFix ? ' → 고쳐 넣었습니다' : ' → 확인 필요'), { fixed: doFix });
    }
    // 본문에 있으나 목차에 없는 장/절
    const tocHasSub = ctx.tocLines.some((L) => /^\s*\d+\s*\./.test(L.text));
    for (const h of heads) {
      if (used.has(h)) continue;
      if (h.level === 2 && !tocHasSub) continue;
      at(ctx, h.b);
      add('toc', 'warn', `본문 제목 '${h.num}. ${h.text}' 이(가) 목차에 없습니다`);
    }
    if (anyField) {
      const st = ctx.settings.documentElement;
      const uf = kid(st, 'updateFields') || insertOrdered(st, mk(ctx.settings, 'updateFields'), 'settings');
      setWa(uf, 'val', 'true');
      ctx.dirty.settings = true; ctx.dirty.doc = true;
      ctx.loc = '목차';
      add('tocFields', 'info', '목차 쪽번호를 계산해 써 넣고, 자동 갱신 필드(PAGEREF)로 바꿨습니다' +
        (ctx.pagesReliable ? '' : ' — 이 파일은 쪽 배치 정보가 부족해 기존 숫자를 두었습니다') +
        '. Word에서 열 때 "필드 업데이트" 질문에 [예]를 누르면 실제 쪽으로 다시 맞춰집니다', { fixed: true });
    }
  }
  function ownTextLive(p) {
    const m = ownText(p).trim().match(/^\s*(?:[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]|\d+)\s*\.\s*(.*?)\s*\d*\s*$/);
    return m ? m[1] : '';
  }
  function insertPageRef(ctx, tocP, target, name, id, cached) {
    const doc = ctx.doc;
    // 목차 줄: 마지막 탭/ptab 뒤의 숫자 run 들을 필드로 교체
    const runs = kids(tocP, 'r');
    let tabIdx = -1;
    runs.forEach((r, i) => { if (kid(r, 'ptab') || kid(r, 'tab')) tabIdx = i; });
    if (all(tocP, 'instrText').some((t) => /PAGEREF/.test(t.textContent))) return false;
    const numRuns = tabIdx < 0 ? [] : runs.slice(tabIdx + 1).filter((r) => /^\s*\d*\s*$/.test(textOf(r)) && kid(r, 't'));
    const lastText = [...runs].reverse().find((r) => kid(r, 't'));
    const rPr = kid(numRuns[0] || lastText || runs[0] || tocP, 'rPr');
    const mkRun = (child) => { const r = mk(doc, 'r'); if (rPr) r.appendChild(rPr.cloneNode(true)); r.appendChild(child); return r; };
    const fc = (type) => { const e = mk(doc, 'fldChar', { fldCharType: type }); if (type === 'begin') setWa(e, 'dirty', 'true'); return e; };
    const instr = mk(doc, 'instrText'); instr.setAttributeNS(NS.xml, 'xml:space', 'preserve'); instr.textContent = ` PAGEREF ${name} \\h `;
    const tx = mk(doc, 't'); tx.textContent = String(cached);
    const frag = [mkRun(fc('begin')), mkRun(instr), mkRun(fc('separate')), mkRun(tx), mkRun(fc('end'))];
    if (tabIdx < 0) frag.unshift(mkRun(mk(doc, 'tab')));     // 쪽번호 자리(탭)가 없으면 만듦
    const anchor = numRuns[0] || (tabIdx >= 0 ? runs[tabIdx].nextSibling : null);
    for (const r of frag) tocP.insertBefore(r, anchor);
    for (const r of numRuns) tocP.removeChild(r);
    // 본문 제목에 책갈피
    let hp = target;
    if (ln(target) === 'tbl') { const cells = kids(kids(target, 'tr')[0], 'tc'); hp = all(cells[cells.length > 1 ? 1 : 0], 'p')[0]; }
    if (!hp) return false;
    const bs = mk(doc, 'bookmarkStart', { id, name }); const be = mk(doc, 'bookmarkEnd', { id });
    const pPr = kid(hp, 'pPr');
    hp.insertBefore(bs, pPr ? pPr.nextSibling : hp.firstChild);
    hp.appendChild(be);
    return true;
  }

  // ───────────────────────── 규칙: 점검표 사진 중복 ─────────────────────────
  async function rulePhotoDup(ctx, opts) {
    const { add } = ctx;
    const subtle = (root.crypto && root.crypto.subtle) || null;
    const byHash = new Map();
    const photos = [];
    let title = '';
    for (const b of ctx.blocks) {
      if (b.name === 'p' && /점검표/.test(b.text)) title = b.text;
      if (b.kind !== 'checklist') continue;
      for (const blip of all(b.el, 'blip', NS.a)) {
        const rid = blip.getAttributeNS(NS.r, 'embed') || blip.getAttribute('r:embed');
        const rel = ctx.relMap[rid]; if (!rel) continue;
        photos.push({ title: title || b.heading, target: rel.target, b });
      }
    }
    const cache = new Map();
    let k = 0;
    for (const ph of photos) {
      k++;
      if (opts.onProgress && k % 50 === 0) opts.onProgress(`점검표 사진 비교 중… ${k}/${photos.length}`, 78);
      let h = cache.get(ph.target);
      if (!h) {
        const f = ctx.zip.file('word/' + ph.target.replace(/^\/?word\//, ''));
        if (!f) continue;
        const bytes = await f.async('uint8array');
        if (subtle) { const d = await subtle.digest('SHA-256', bytes); h = Array.from(new Uint8Array(d).slice(0, 12)).map((x) => x.toString(16).padStart(2, '0')).join(''); }
        else h = bytes.length + ':' + Array.from(bytes.slice(0, 64)).join(',');
        ph.ahash = opts.imageHasher && ctx.cfg.rules.photoSimilar ? await opts.imageHasher(bytes, ph.target).catch(() => null) : null;
        cache.set(ph.target, h);
        cache.set(ph.target + '#a', ph.ahash);
      }
      ph.ahash = cache.get(ph.target + '#a');
      ph.hash = h;
      if (!byHash.has(h)) byHash.set(h, []);
      byHash.get(h).push(ph);
    }
    const reported = new Set();
    for (const [, list] of byHash) {
      if (list.length < 2) continue;
      const titles = [...new Set(list.map((x) => x.title))];
      at(ctx, list[0].b); ctx.loc = titles.slice(0, 4).join(' / ');
      add('photoDup', 'error', `동일 사진 ${list.length}회 사용 (${list[0].target.replace('media/', '')})` + (titles.length === 1 ? ' — 같은 점검표 안에서 중복' : ''));
      list.forEach((x) => reported.add(x.hash));
    }
    // 유사 사진(다시 저장된 같은 사진) — 해시 거리 기반
    const uniq = []; const seenH = new Set();
    for (const ph of photos) if (ph.ahash && !seenH.has(ph.hash)) { seenH.add(ph.hash); uniq.push(ph); }
    const ham = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) { let x = a[i] ^ b[i]; while (x) { d += x & 1; x >>= 1; } } return d; };
    let sim = 0;
    for (let i = 0; i < uniq.length; i++) {
      for (let j = i + 1; j < uniq.length; j++) {
        if (ham(uniq[i].ahash, uniq[j].ahash) <= 4) {
          if (sim++ > 50) break;
          ctx.loc = uniq[i].title + ' / ' + uniq[j].title; ctx.page = null;
          add('photoSimilar', 'warn', `유사 사진 의심 (${uniq[i].target.replace('media/', '')} ≈ ${uniq[j].target.replace('media/', '')}) — 같은 장면을 재사용했는지 확인`);
        }
      }
    }
    ctx.meta.photos = photos.length;
  }

  // ───────────────────────── 규칙: 현황사진 속 국소명·건물명 ─────────────────────────
  // 점검 앱이 사진 왼쪽 아래에 그려 넣은 정보 상자의 글자는 본문에 없으므로 사진에서 읽어(opts.labelReader) 고객사명과 비교
  async function rulePhotoLabel(ctx, opts) {
    const { add } = ctx;
    if (!opts.labelReader) return;
    const client = (ctx.client || '').replace(/\s+/g, ' ').trim();
    const ns = (x) => x.replace(/\s/g, '');
    const photos = []; const seen = new Set(); let title = '';
    for (const b of ctx.blocks) {
      if (b.name === 'p' && /점검표/.test(b.text)) title = b.text;
      if (b.kind !== 'checklist') continue;
      for (const blip of all(b.el, 'blip', NS.a)) {
        const rel = ctx.relMap[blip.getAttributeNS(NS.r, 'embed') || blip.getAttribute('r:embed')];
        if (!rel || seen.has(rel.target)) continue;
        seen.add(rel.target);
        photos.push({ target: rel.target, b, title: b.heading || title });
      }
    }
    if (!photos.length) return;
    const bytesOf = async (t) => { const f = ctx.zip.file('word/' + t.replace(/^\/?word\//, '')); return f ? f.async('uint8array') : null; };
    const fields = ['국소명', '건물명'];
    const docNS = ctx.blocks.map((b) => b.text || '').join('').replace(/\s/g, '');
    const vals = { 국소명: new Map(), 건물명: new Map() };
    let k = 0, boxes = 0;
    for (const ph of photos) {
      k++;
      if (opts.onProgress && k % 20 === 0) opts.onProgress(`현황사진 글자 읽는 중… ${k}/${photos.length}`, 80);
      const bytes = await bytesOf(ph.target); if (!bytes) continue;
      let r = null;
      try { r = await opts.labelReader(bytes, ph.target); } catch (e) { ctx.loc = '문서 전체'; ctx.page = null; add('photoLabel', 'info', '사진 글자 읽기를 할 수 없습니다: ' + e.message); return; }
      if (!r) continue;
      boxes++; ph.read = r;
      for (const f of fields) {
        const v = (r[f] || '').replace(/\s+/g, ' ').trim(); if (!v) continue;
        if (!vals[f].has(v)) vals[f].set(v, []);
        vals[f].get(v).push(ph);
      }
    }
    ctx.meta.photoLabels = boxes;
    if (!boxes) return;
    for (const f of fields) {
      const list = [...vals[f].entries()].sort((a, b) => b[1].length - a[1].length);
      if (!list.length) continue;
      const [M, mph] = list[0];
      const where = (arr) => { const t = [...new Set(arr.map((x) => x.title))]; return t.slice(0, 3).join(' / ') + (t.length > 3 ? ` 외 ${t.length - 3}곳` : ''); };
      // 1) 대부분의 사진 값과 결과서 고객사명 비교
      if (client && M !== client) {
        at(ctx, mph[0].b); ctx.loc = where(mph);
        const m = ns(M), c = ns(client), hg = (x) => x.replace(/[^\uAC00-\uD7A3]/g, '');
        const close = (x, y) => lev(x, y) <= Math.max(1, Math.floor(y.length * 0.1));
        if (m === c) add('photoLabel', 'error', `현황사진 속 ${f} '${M}' ↔ 결과서 고객사명 '${client}': 띄어쓰기가 다릅니다 (사진 ${mph.length}장). 점검 앱의 ${f} 입력값을 고쳐 사진을 다시 만들어야 합니다`);
        else if ((m.length >= 5 && docNS.includes(m)) || (m.length >= 3 && c.includes(m)) || m.includes(c) || (hg(m).length >= 3 && hg(c).includes(hg(m)))) {
          add('photoLabel', 'info', `현황사진 속 ${f} '${M}' ↔ 결과서 고객사명 '${client}': 줄여 쓰거나 다르게 쓴 표기 (사진 ${mph.length}장)`);
        } else if (close(m, c)) add('photoLabel', 'error', `현황사진 속 ${f} '${M}' ↔ 결과서 고객사명 '${client}': 글자가 다릅니다(오타 의심, 사진 ${mph.length}장)`);
        else if (f === '국소명') add('photoLabel', 'warn', `현황사진 속 ${f} '${M}' ↔ 결과서 고객사명 '${client}': 이름이 다릅니다 (사진 ${mph.length}장). 줄여 쓴 이름인지, 다른 현장 사진인지 확인`);
      }
      // 2) 몇 장만 다른 값: 다시 읽어 봐도 다르면 알림 (사진 글자 읽기는 틀릴 수 있어 '확인' 수준)
      const tiny = [];
      const hgM = M.replace(/[^\uAC00-\uD7A3]/g, '');
      for (const [v, arr] of list.slice(1)) {
        // 한국어 글자만 비교: 'kt' 같은 영문은 한국어 글자 읽기에서 '|', '11' 등으로 잘못 읽히는 일이 많음
        if (hgM.length >= 2 && v.replace(/[^\uAC00-\uD7A3]/g, '') === hgM) continue;
        // 건물명은 동관·서관처럼 원래 여러 값일 수 있어, 대부분 값과 거의 같은(오타로 보이는) 값만 봄
        if (f === '건물명' && !(ns(M).length >= 5 && lev(ns(v), ns(M)) <= Math.max(1, Math.floor(ns(M).length * 0.15)))) continue;
        const odd = []; let tried = 0, fixedRead = 0;
        for (const ph of arr) {
          if (tried >= 3 && fixedRead === tried) break;   // 다시 읽은 3장이 모두 대부분 값 → 이 묶음은 읽기 실수로 봄
          if (tried >= 3 && !fixedRead) { odd.push(ph); continue; }  // 3장 모두 같은 값 → 나머지도 다시 읽지 않음
          if (ph.read && ph.read.rowH && ph.read.rowH < 24 && lev(ns(v), ns(M)) <= 3) { tiny.push(ph); continue; }  // 글자가 너무 작아 잘못 읽었을 수 있음
          const bytes = await bytesOf(ph.target);
          tried++;
          const r2 = bytes ? await opts.labelReader(bytes, ph.target, { variants: true }).catch(() => null) : null;
          const hit = ((r2 && r2[f]) || []).map((x) => x.replace(/\s+/g, ' ').trim());
          if (hit.includes(M)) { fixedRead++; continue; }  // 다시 읽으니 대부분 값과 같음 → 읽기 실수
          odd.push(ph);
        }
        if (!odd.length) continue;
        at(ctx, odd[0].b); ctx.loc = where(odd);
        const files = odd.slice(0, 5).map((x) => x.target.replace(/^.*\//, '')).join(', ');
        add('photoLabel', 'warn', `현황사진 ${odd.length}장의 ${f}이 '${v}'로 읽힘 (나머지 ${mph.length}장은 '${M}') — 사진 확인 (${files}${odd.length > 5 ? ' …' : ''})`);
      }
      if (tiny.length) {
        const u = [...new Set(tiny)];
        at(ctx, u[0].b); ctx.loc = where(u);
        add('photoLabel', 'info', `현황사진 ${u.length}장은 정보 상자 글자가 작아 ${f}을 정확히 읽지 못했습니다 — 눈으로 확인 (${u.slice(0, 5).map((x) => x.target.replace(/^.*\//, '')).join(', ')}${u.length > 5 ? ' …' : ''})`);
      }
    }
  }

  root.KTQA = { VERSION, processDocx, DEFAULTS, RULES, renderPages, renderHealth, _internal: { snapGrid, tableModel, replaceInParagraph, lev, classifyTable, compareRender, shiftSteps } };
})(typeof window !== 'undefined' ? window : globalThis);
