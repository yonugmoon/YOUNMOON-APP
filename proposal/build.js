const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const path = require("path");
const { applyTheme } = require("/root/.claude/skills/synced/f10d9630-086c-40f7-a533-db0971fe27a2_97ae4365-8582-4c6f-869d-dac1f21eb7c1/pptx/scripts/apply_theme.js");
const MAP = require("./map.json");

const MEDIA = "/tmp/claude-0/s/589433339373/scratchpad/src/un/ppt/media/";
const M = (f) => MEDIA + f;
const OUT = process.argv[2] || "deck.pptx";

// ---------- palette ----------
const HEX = {
  navy: "152A60", blue: "0070C0", sky: "5FA8DC", ink: "1A1F2E", gray: "5C6170", mute: "8A8F99",
  line: "D3D8E2", bg: "F3F5F8", white: "FFFFFF", red: "E60012",
  ok: "1E9E5A", warn: "E07B00", bad: "D7263D", slate: "8592AD", teal: "17A2A8", purple: "6D2E9E",
  okT: "E6F5EC", warnT: "FDF1E2", badT: "FBE7EA", navyT: "E8ECF5",
};
const THEME = {
  name: "kt MOS Logic Tree",
  headFontFace: "맑은 고딕",
  bodyFontFace: "맑은 고딕",
  colors: {
    dk1: HEX.ink, lt1: HEX.white, dk2: HEX.navy, lt2: HEX.bg,
    accent1: HEX.blue, accent2: HEX.red, accent3: HEX.ok, accent4: HEX.warn,
    accent5: HEX.bad, accent6: HEX.slate, hlink: HEX.blue, folHlink: HEX.purple,
  },
};
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "건축물 정보통신설비 유지관리·성능점검 제안서";
pres.author = "kt MOS북부";
const C = pres.SchemeColor;
// scheme aliases
const S = {
  ink: C.text1, white: C.background1, navy: C.text2, bg: C.background2,
  blue: C.accent1, red: C.accent2, ok: C.accent3, warn: C.accent4, bad: C.accent5, slate: C.accent6,
};

// ---------- icons ----------
const iconCache = {};
async function icon(name, color) {
  const key = name + color;
  if (iconCache[key]) return iconCache[key];
  const svg = RDS.renderToStaticMarkup(React.createElement(fa[name], { color: "#" + color, size: 256 }));
  const buf = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
  return (iconCache[key] = "image/png;base64," + buf.toString("base64"));
}

// ---------- layouts ----------
const LOGO = M("image-14-2.png"); // colour logo 614x132
const LOGO_W = M("image-1-3.png"); // white logo
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: HEX.white },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: 0.6, y: 0.32, w: 7.5, h: 0.3, fontSize: 11, bold: true, color: S.blue, margin: 0, valign: "middle" }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.64, w: 12.1, h: 0.78, fontSize: 22, bold: true, color: S.navy, margin: 0, valign: "middle", align: "left" }, text: "" } },
    { placeholder: { options: { name: "source", type: "body", x: 0.6, y: 6.98, w: 10.2, h: 0.3, fontSize: 9, color: C.accent6, margin: 0, valign: "middle" }, text: "" } },
    { image: { path: LOGO, x: 11.62, y: 7.0, w: 1.0, h: 0.215 } },
  ],
  slideNumber: { x: 12.68, y: 6.98, w: 0.4, h: 0.26, fontSize: 9, color: HEX.mute, align: "right" },
});
pres.defineSlideMaster({
  title: "DIVIDER",
  background: { color: HEX.white },
  objects: [
    { placeholder: { options: { name: "num", type: "body", x: 0.8, y: 1.7, w: 3.5, h: 1.3, fontSize: 80, bold: true, color: S.blue, margin: 0 }, text: "" } },
    { placeholder: { options: { name: "eng", type: "body", x: 0.8, y: 3.05, w: 5, h: 0.35, fontSize: 12, bold: true, color: S.navy, margin: 0, charSpacing: 3 }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 3.45, w: 5.6, h: 0.8, fontSize: 36, bold: true, color: S.ink, margin: 0, align: "left" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 4.35, w: 5.2, h: 1.6, fontSize: 15, color: S.ink, margin: 0, valign: "top" }, text: "" } },
    { image: { path: LOGO, x: 0.8, y: 6.75, w: 1.1, h: 0.237 } },
  ],
});
pres.defineSlideMaster({
  title: "COVER",
  background: { color: HEX.navy },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: 0.9, y: 1.75, w: 8, h: 0.4, fontSize: 14, bold: true, color: C.background2, margin: 0, charSpacing: 2 }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.9, y: 2.2, w: 9.5, h: 1.9, fontSize: 44, bold: true, color: S.white, margin: 0, valign: "top", align: "left" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.9, y: 4.25, w: 9.5, h: 0.9, fontSize: 16, color: S.white, margin: 0, valign: "top" }, text: "" } },
  ],
});

// ---------- helpers ----------
let N = 0;
const nm = (p) => `${p}-${++N}`;
function txt(slide, text, o) {
  slide.addText(text, Object.assign({ isTextBox: true, margin: 0, fontSize: 14, color: S.ink, valign: "top", objectName: nm("text") }, o));
}
function box(slide, o) {
  slide.addShape(o.round ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE,
    Object.assign({ objectName: nm("shape") }, o, o.round ? { rectRadius: o.round } : {}, { round: undefined }));
}
const shadow = () => ({ type: "outer", color: "1A1F2E", blur: 8, offset: 2, angle: 90, opacity: 0.12 });
// Logic-tree breadcrumb motif: Problem / Solution / Impact, current highlighted
function crumb(slide, active) {
  const items = [["P", "Problem"], ["S", "Solution"], ["I", "Impact"]];
  let x = 10.05;
  items.forEach(([k, label], i) => {
    const on = k === active;
    box(slide, { x, y: 0.3, w: 0.86, h: 0.3, round: 0.15, fill: { color: on ? HEX.navy : HEX.bg }, line: { color: on ? HEX.navy : HEX.line, width: 0.75 } });
    txt(slide, label, { x, y: 0.3, w: 0.86, h: 0.3, fontSize: 10, bold: on, align: "center", valign: "middle", color: on ? S.white : C.accent6 });
    if (i < 2) txt(slide, "›", { x: x + 0.86, y: 0.3, w: 0.18, h: 0.3, fontSize: 12, align: "center", valign: "middle", color: C.accent6 });
    x += 1.04;
  });
}
function content(sec, kicker, title, source, active) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: sec });
  s.addText(kicker, { placeholder: "kicker" });
  s.addText(title, { placeholder: "title" });
  s.addText(source, { placeholder: "source" });
  if (active) crumb(s, active);
  return s;
}
// source tag pill e.g. [고시]
function tag(slide, label, x, y, color) {
  const w = 0.16 + label.length * 0.13;
  box(slide, { x, y, w, h: 0.24, round: 0.12, fill: { color: HEX.white }, line: { color: color || HEX.line, width: 0.75 } });
  txt(slide, label, { x, y, w, h: 0.24, fontSize: 9, align: "center", valign: "middle", color: C.accent6 });
  return w;
}
async function iconCircle(slide, name, x, y, d, fillHex, iconHex) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fillHex }, line: { color: fillHex }, objectName: nm("icon-bg") });
  const p = d * 0.26;
  slide.addImage({ data: await icon(name, iconHex || "FFFFFF"), x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, objectName: nm("icon") });
}

(async () => {
  // =====================================================================
  // 1 COVER
  pres.addSection({ title: "표지 · 요약" });
  let s = pres.addSlide({ masterName: "COVER", sectionTitle: "표지 · 요약" });
  s.addImage({ path: M("image-1-1.png"), x: 0, y: 0, w: 13.333, h: 7.5, objectName: "cover-photo" });
  box(s, { x: 0, y: 0, w: 13.333, h: 7.5, fill: { color: HEX.navy, transparency: 35 }, line: { color: HEX.navy, transparency: 100 } });
  s.addText("PROPOSAL · 2026", { placeholder: "kicker" });
  s.addText("건축물 정보통신설비\n유지관리 · 성능점검 제안서", { placeholder: "title" });
  s.addText("법정 점검 의무부터 전국 현장 대응까지, 왜 kt MOS북부여야 하는지 데이터로 답합니다", { placeholder: "body" });
  const chips = [["Problem", "왜 지금 필요한가"], ["Solution", "어떻게 해결하는가"], ["Impact", "무엇이 달라지는가"]];
  chips.forEach(([a, b], i) => {
    const x = 0.9 + i * 2.75;
    box(s, { x, y: 5.35, w: 2.55, h: 0.78, round: 0.08, fill: { color: HEX.white, transparency: 88 }, line: { color: HEX.white, transparency: 50, width: 0.75 } });
    txt(s, a, { x: x + 0.2, y: 5.43, w: 2.2, h: 0.3, fontSize: 13, bold: true, color: S.white });
    txt(s, b, { x: x + 0.2, y: 5.75, w: 2.2, h: 0.28, fontSize: 11, color: S.white });
  });
  s.addImage({ path: LOGO_W, x: 11.2, y: 6.65, w: 1.5, h: 0.323, objectName: "logo-white" });
  s.addNotes("표지. 고객사명과 발표일을 추가하세요. 이 제안서는 Problem → Solution → Impact 로직 트리 구조로 구성됩니다.");

  // =====================================================================
  // 2 EXECUTIVE SUMMARY
  s = content("표지 · 요약", "EXECUTIVE SUMMARY",
    "법정 점검 연 1,383항목, 98.3% 적합 품질로 전국 어디서나 수행합니다",
    "출처: [고시] 과기정통부 정보통신설비 유지보수·관리 기준 · [평가] 종합평가보고서(대상 건물 1개 동) · [제안] kt MOS북부 제안서(26.10.06)");
  const cols = [
    { k: "PROBLEM", t: "왜 지금 필요한가", c: HEX.bad, ct: HEX.badT, items: [
      ["법정 의무량", "34종 설비 · 유지보수 508항목×반기 + 성능 367항목×연 1회 = 연 1,383항목", "고시"],
      ["숨은 리스크", "S 등급 건물에서도 부적합 11건, 설비군 전반에 2.0~2.9%씩 분산", "평가"],
      ["역량 공백", "계측장비 12종·연 1회 교정 필요, 전담 인력·보고 체계 부재", "제안"]] },
    { k: "SOLUTION", t: "어떻게 해결하는가", c: HEX.blue, ct: HEX.navyT, items: [
      ["법정 + α 점검", "법정 508·367항목에 자체 예방점검 +58항목 추가 측정", "제안"],
      ["표준 수행 체계", "6단계 절차 · 점검앱 실시간 기록 · 계측장비 12종 직접 보유", "제안"],
      ["전국 전진배치", "수도권 5 · 강원 1 거점, 거리별 3단계 출동 체계(안)", "거점"]] },
    { k: "IMPACT", t: "무엇이 달라지는가", c: HEX.ok, ct: HEX.okT, items: [
      ["검증된 품질", "점검항목 647/658 적합(98.3%) · 성능 측정 306/315 적합", "평가"],
      ["조치 우선순위", "부적합 11건을 원인 5유형으로 분류해 조치 순서 확정", "평가"],
      ["자산 관리", "결과서 · 2D 도면 · 이력 누적 → 4대 개선 로드맵", "제안"]] },
  ];
  for (let i = 0; i < 3; i++) {
    const c = cols[i], x = 0.6 + i * 4.1, w = 3.85;
    box(s, { x, y: 1.65, w, h: 5.1, fill: { color: HEX.bg }, line: { color: HEX.bg } });
    box(s, { x, y: 1.65, w, h: 0.85, fill: { color: c.c }, line: { color: c.c } });
    txt(s, c.k, { x: x + 0.25, y: 1.72, w: 3, h: 0.3, fontSize: 12, bold: true, color: S.white, charSpacing: 2 });
    txt(s, c.t, { x: x + 0.25, y: 2.03, w: 3.4, h: 0.38, fontSize: 18, bold: true, color: S.white });
    c.items.forEach(([h, b, src], j) => {
      const y = 2.72 + j * 1.33;
      txt(s, `${j + 1}`, { x: x + 0.25, y, w: 0.3, h: 0.32, fontSize: 18, bold: true, color: c.c === HEX.blue ? S.blue : (c.c === HEX.ok ? S.ok : S.bad) });
      txt(s, h, { x: x + 0.62, y, w: 2.3, h: 0.32, fontSize: 15, bold: true, color: S.navy, valign: "middle" });
      tag(s, src, x + w - 0.85, y + 0.04);
      txt(s, b, { x: x + 0.62, y: y + 0.38, w: w - 0.85, h: 0.8, fontSize: 12.5, color: S.ink });
    });
  }
  s.addNotes("핵심 메시지(Governing thought): 법적으로 반드시 해야 하는 점검을, 검증된 품질(98.3%·S등급)로, 전국 어디서든 수행할 수 있다. 연 1,383항목 = 유지보수 508항목 × 반기 2회 + 성능점검 367항목 × 연 1회 (산출값).");

  // =====================================================================
  // 3 LOGIC TREE
  s = content("표지 · 요약", "LOGIC TREE · 왜 이 서비스를 써야 하는가",
    "세 가지 질문에 모두 '예'라면, 전문 위탁이 가장 합리적인 선택입니다",
    "출처: [고시] 과기정통부 고시 · [평가] 종합평가보고서 · [제안] kt MOS북부 제안서(26.10.06) · 연 1,383항목은 508×2 + 367×1 산출값");
  // root
  box(s, { x: 0.6, y: 3.2, w: 2.5, h: 1.6, round: 0.08, fill: { color: HEX.navy }, line: { color: HEX.navy }, shadow: shadow() });
  txt(s, "왜 정보통신설비\n유지관리를\n위탁해야 하는가?", { x: 0.75, y: 3.28, w: 2.2, h: 1.44, fontSize: 15, bold: true, color: S.white, align: "center", valign: "middle" });
  const br = [
    { q: "Q1. 반드시 해야 하는가?", a: "법정 의무", c: HEX.bad, leaves: [["34종 설비 · 연 1,383 점검항목", "고시"], ["유지보수 반기 1회 · 성능점검 연 1회 주기", "고시"]] },
    { q: "Q2. 직접 하기 어려운가?", a: "관리 난이도", c: HEX.warn, leaves: [["부적합이 전 설비군에 2.0~2.9% 분산 → 전수 점검 필요", "평가"], ["측정 315건 · 계측장비 12종 · 연 1회 교정", "제안"]] },
    { q: "Q3. 누가 가장 잘하는가?", a: "수행 역량", c: HEX.ok, leaves: [["적합률 98.3% · 종합평가 S 등급 실적", "평가"], ["6개 거점 · 2003년부터 통신 유지관리", "제안"]] },
  ];
  const bx = 3.75, bw = 3.0, lx = 7.35, lw = 5.35;
  br.forEach((b, i) => {
    const by = 1.65 + i * 1.75, bh = 1.45;
    // connectors root -> branch
    s.addShape(pres.shapes.LINE, { x: 3.1, y: 4.0, w: 0.32, h: 0, line: { color: HEX.line, width: 1.5 }, objectName: nm("conn") });
    s.addShape(pres.shapes.LINE, { x: 3.42, y: Math.min(4.0, by + bh / 2), w: 0, h: Math.abs(by + bh / 2 - 4.0), line: { color: HEX.line, width: 1.5 }, objectName: nm("conn") });
    s.addShape(pres.shapes.LINE, { x: 3.42, y: by + bh / 2, w: bx - 3.42, h: 0, line: { color: HEX.line, width: 1.5 }, objectName: nm("conn") });
    box(s, { x: bx, y: by, w: bw, h: bh, round: 0.06, fill: { color: HEX.white }, line: { color: b.c, width: 1.5 }, shadow: shadow() });
    txt(s, b.q, { x: bx + 0.2, y: by + 0.2, w: bw - 1.05, h: 0.35, fontSize: 13, color: S.gray !== undefined ? C.accent6 : S.ink });
    txt(s, b.a, { x: bx + 0.2, y: by + 0.58, w: bw - 0.4, h: 0.5, fontSize: 22, bold: true, color: i === 0 ? S.bad : i === 1 ? S.warn : S.ok });
    txt(s, "YES", { x: bx + bw - 0.75, y: by + 0.2, w: 0.55, h: 0.26, fontSize: 9, bold: true, color: S.white, fill: { color: b.c }, align: "center", valign: "middle" });
    // leaves
    b.leaves.forEach(([t, src], j) => {
      const ly = by + j * 0.76;
      s.addShape(pres.shapes.LINE, { x: bx + bw, y: by + bh / 2, w: 0.3, h: 0, line: { color: HEX.line, width: 1.25 }, objectName: nm("conn") });
      s.addShape(pres.shapes.LINE, { x: bx + bw + 0.3, y: Math.min(by + bh / 2, ly + 0.34), w: 0, h: Math.abs(ly + 0.34 - (by + bh / 2)), line: { color: HEX.line, width: 1.25 }, objectName: nm("conn") });
      s.addShape(pres.shapes.LINE, { x: bx + bw + 0.3, y: ly + 0.34, w: lx - (bx + bw + 0.3), h: 0, line: { color: HEX.line, width: 1.25 }, objectName: nm("conn") });
      box(s, { x: lx, y: ly, w: lw, h: 0.68, fill: { color: HEX.bg }, line: { color: HEX.bg } });
      txt(s, t, { x: lx + 0.2, y: ly, w: lw - 1.1, h: 0.68, fontSize: 13.5, bold: true, color: S.navy, valign: "middle" });
      tag(s, src, lx + lw - 0.75, ly + 0.22);
    });
  });
  s.addNotes("로직 트리: 루트 질문을 상호배타·전체포괄(MECE)한 세 질문(의무 여부 / 자체 수행 난이도 / 수행자 역량)으로 분해. 각 잎(leaf)은 출처가 있는 수치 근거.");

  // =====================================================================
  // DIVIDER P
  pres.addSection({ title: "Ⅰ Problem" });
  s = pres.addSlide({ masterName: "DIVIDER", sectionTitle: "Ⅰ Problem" });
  s.addImage({ path: M("image-3-1.png"), x: 0, y: 0, w: 13.333, h: 7.5, objectName: "divider-photo" });
  s.addText("01", { placeholder: "num" });
  s.addText("PROBLEM", { placeholder: "eng" });
  s.addText("왜 지금 필요한가", { placeholder: "title" });
  s.addText([
    { text: "법정 의무량 — 연 1,383항목", options: { bullet: true, breakLine: true } },
    { text: "숨은 리스크 — 전 설비군 2~3% 부적합", options: { bullet: true, breakLine: true } },
    { text: "역량 공백 — 장비 · 인력 · 보고 체계", options: { bullet: true } }], { placeholder: "body", paraSpaceAfter: 8 });

  // =====================================================================
  // P1 법정 의무량
  s = content("Ⅰ Problem", "PROBLEM 1 · 법정 의무량",
    "건물 1개 동마다 34종 설비, 연 1,383개 법정 점검항목이 발생합니다",
    "출처: [고시] 과기정통부 「정보통신설비의 유지보수·관리 기준」 · 설비 구성은 kt MOS북부 제안서(26.10.06) · 실제 적용 항목은 건물 설비와 계약 범위에 따라 확정", "P");
  // equation
  const eq = [["508", "유지보수 점검 항목", "× 2회 (반기)", HEX.navy], ["367", "성능점검 항목", "× 1회 (연)", HEX.blue]];
  eq.forEach(([n, l, m, c], i) => {
    const x = 0.6 + i * 3.25;
    box(s, { x, y: 1.75, w: 2.85, h: 2.1, round: 0.06, fill: { color: HEX.white }, line: { color: HEX.line, width: 1 }, shadow: shadow() });
    txt(s, n, { x, y: 1.9, w: 2.85, h: 0.95, fontSize: 54, bold: true, align: "center", color: i ? S.blue : S.navy });
    txt(s, l, { x, y: 2.85, w: 2.85, h: 0.35, fontSize: 14, bold: true, align: "center", color: S.ink });
    txt(s, m, { x, y: 3.25, w: 2.85, h: 0.35, fontSize: 13, align: "center", color: C.accent6 });
  });
  txt(s, "+", { x: 3.45, y: 2.4, w: 0.4, h: 0.6, fontSize: 30, bold: true, align: "center", color: C.accent6 });
  txt(s, "=", { x: 6.7, y: 2.4, w: 0.4, h: 0.6, fontSize: 30, bold: true, align: "center", color: C.accent6 });
  box(s, { x: 7.1, y: 1.75, w: 2.65, h: 2.1, round: 0.06, fill: { color: HEX.bad }, line: { color: HEX.bad }, shadow: shadow() });
  txt(s, "1,383", { x: 7.1, y: 1.9, w: 2.65, h: 0.95, fontSize: 50, bold: true, align: "center", color: S.white });
  txt(s, "연간 점검항목", { x: 7.1, y: 2.85, w: 2.65, h: 0.35, fontSize: 14, bold: true, align: "center", color: S.white });
  txt(s, "건물 1개 동 기준", { x: 7.1, y: 3.25, w: 2.65, h: 0.35, fontSize: 13, align: "center", color: S.white });
  // donut 34종
  s.addChart(pres.charts.DOUGHNUT, [{ name: "설비", labels: ["정보", "통신", "기타", "방송"], values: [23, 8, 2, 1] }], {
    x: 10.05, y: 1.6, w: 2.7, h: 2.4, holeSize: 62, showLegend: false, showValue: false, showPercent: false,
    chartColors: [HEX.navy, HEX.blue, HEX.sky, HEX.slate], dataBorder: { pt: 1, color: "FFFFFF" }, objectName: "donut-34",
  });
  txt(s, "34종", { x: 10.05, y: 2.55, w: 2.7, h: 0.5, fontSize: 22, bold: true, align: "center", color: S.navy });
  txt(s, "정보 23 · 통신 8 · 기타 2 · 방송 1", { x: 9.95, y: 4.0, w: 2.9, h: 0.3, fontSize: 11, align: "center", color: C.accent6 });
  // MECE implications
  const imp = [
    ["FaCalendarAlt", "주기 관리", "반기·연 단위 의무 주기를 놓치면 법정 점검 공백 발생", "수행 일정 관리 체계 필요"],
    ["FaListOl", "항목 관리", "1,383개 항목을 설비별로 기록 · 판정 · 보관해야 함", "표준 체크리스트 · 기록 도구 필요"],
    ["FaLayerGroup", "설비 관리", "4개 설비군 34종 — 방송·정보·통신·기타 전문 영역이 모두 다름", "다분야 전문 인력 필요"],
  ];
  for (let i = 0; i < 3; i++) {
    const [ic, h, b, so] = imp[i], x = 0.6 + i * 4.1;
    box(s, { x, y: 4.55, w: 3.85, h: 2.2, fill: { color: HEX.bg }, line: { color: HEX.bg } });
    await iconCircle(s, ic, x + 0.25, 4.75, 0.55, HEX.navy);
    txt(s, h, { x: x + 0.95, y: 4.82, w: 2.7, h: 0.4, fontSize: 16, bold: true, color: S.navy, valign: "middle" });
    txt(s, b, { x: x + 0.25, y: 5.45, w: 3.4, h: 0.75, fontSize: 13, color: S.ink });
    txt(s, "→ " + so, { x: x + 0.25, y: 6.25, w: 3.4, h: 0.32, fontSize: 12.5, bold: true, color: S.bad });
  }
  s.addNotes("연 1,383항목 = 508×2 + 367×1 (산출). 고시 기준 항목 수이며 실제 적용 항목은 건물에 있는 설비만 해당, 현장 조사 후 계약으로 확정. 질문 대비: 성능점검만 별도 계약도 가능.");

  // =====================================================================
  // P2 숨은 리스크 - severity colored horizontal bars
  s = content("Ⅰ Problem", "PROBLEM 2 · 숨은 리스크",
    "부적합은 전 설비군에 2~3%씩 숨어 있어 전수 점검이 필요합니다",
    "출처: [평가] 종합평가보고서 — 설비군별 부적합률 상위 6개 · 색상 구분은 본 제안서의 관리 등급(2.5% 이상 주의-상, 미만 주의)", "P");
  const rates = [["케이블", 2.9], ["단자함", 2.8], ["배관", 2.7], ["방송음향", 2.4], ["영상정보", 2.1], ["네트워크", 2.0]];
  const gx = 2.0, gw = 5.8, gmax = 3.5, gy = 1.95, rowH = 0.72;
  txt(s, "설비군별 부적합률 (%)", { x: 0.6, y: 1.55, w: 5, h: 0.3, fontSize: 12, bold: true, color: C.accent6 });
  rates.forEach(([n, v], i) => {
    const y = gy + i * rowH, col = v >= 2.5 ? HEX.bad : HEX.warn;
    txt(s, n, { x: 0.6, y, w: 1.3, h: 0.5, fontSize: 14, bold: true, color: S.ink, align: "right", valign: "middle" });
    box(s, { x: gx, y: y + 0.07, w: gw, h: 0.36, fill: { color: HEX.bg }, line: { color: HEX.bg } });
    box(s, { x: gx, y: y + 0.07, w: gw * v / gmax, h: 0.36, fill: { color: col }, line: { color: col } });
    txt(s, v.toFixed(1) + "%", { x: gx + gw * v / gmax + 0.1, y, w: 0.9, h: 0.5, fontSize: 15, bold: true, color: v >= 2.5 ? S.bad : S.warn, valign: "middle" });
  });
  // threshold line at 2.5
  const tx = gx + gw * 2.5 / gmax;
  s.addShape(pres.shapes.LINE, { x: tx, y: gy - 0.1, w: 0, h: rowH * 6 + 0.05, line: { color: HEX.ink, width: 1, dashType: "dash" }, objectName: "threshold" });
  txt(s, "관리 기준선 2.5%", { x: tx - 0.8, y: gy + rowH * 6 - 0.02, w: 1.6, h: 0.28, fontSize: 10, align: "center", color: S.ink });
  // legend
  [["주의-상 (≥2.5%)", HEX.bad], ["주의 (2.0~2.5%)", HEX.warn]].forEach(([l, c], i) => {
    box(s, { x: 2.0 + i * 2.3, y: 6.5, w: 0.2, h: 0.2, fill: { color: c }, line: { color: c } });
    txt(s, l, { x: 2.28 + i * 2.3, y: 6.46, w: 2, h: 0.28, fontSize: 11, color: S.ink, valign: "middle" });
  });
  // so-what panel
  box(s, { x: 9.0, y: 1.6, w: 3.73, h: 5.15, fill: { color: HEX.navy }, line: { color: HEX.navy } });
  txt(s, "SO WHAT", { x: 9.3, y: 1.85, w: 3, h: 0.3, fontSize: 12, bold: true, color: C.background2, charSpacing: 2 });
  txt(s, "최고 2.9% ↔ 최저 2.0%", { x: 9.3, y: 2.25, w: 3.2, h: 0.45, fontSize: 18, bold: true, color: S.white });
  txt(s, "편차 0.9%p", { x: 9.3, y: 2.72, w: 3.2, h: 0.4, fontSize: 15, color: S.white });
  txt(s, [
    { text: "특정 설비만 골라 점검하면 나머지 설비군의 부적합을 놓칩니다", options: { bullet: true, breakLine: true } },
    { text: "S 등급(우수) 건물에서도 부적합 11건이 발견됐습니다", options: { bullet: true, breakLine: true } },
    { text: "결론: 34종 전수 점검 + 측정 기반 판정이 필요합니다", options: { bullet: true, bold: true } }],
    { x: 9.3, y: 3.35, w: 3.2, h: 3.1, fontSize: 13.5, color: S.white, paraSpaceAfter: 10 });
  s.addNotes("설비군별 부적합률 상위 6개: 케이블 2.9, 단자함 2.8, 배관 2.7, 방송음향 2.4, 영상정보 2.1, 네트워크 2.0 (%). 2.5% 기준선은 시각화를 위한 내부 관리 등급이며 법정 기준이 아님.");

  // =====================================================================
  // P3 관리 공백 matrix
  s = content("Ⅰ Problem", "PROBLEM 3 · 역량 공백",
    "현장의 관리 공백은 책임 · 품질 · 전문성 세 영역에서 동시에 발생합니다",
    "출처: [제안] kt MOS북부 제안서(26.10.06) 세부 전략 · 계측장비 수량과 교정 주기는 kt MOS북부 보유 현황 기준", "P");
  const hdr = ["관리 영역", "현상 (As-Is)", "근거", "영향", "해결 방향 (To-Be)"];
  const cw = [2.0, 3.0, 2.3, 2.4, 2.43];
  const rows = [
    ["FaUserSlash", "책임", "설비 현황 파악 미흡, 전담 인력 · 대응 체계 부족", "34종 설비 · 4개 설비군", "장애 대응 지연, 법정 주기 누락", "설비 전수조사 · DB화, 전담 조직 운영"],
    ["FaClipboardCheck", "품질", "정기 성능 점검 부재, 개선 활동 관리 한계", "측정 315건 / 동", "부적합 장기 방치 (11건 사례)", "주기적 측정 · 분석, 개선 활동 실행"],
    ["FaUserTie", "전문성", "전문 인력 한정, 보고 · 분석 체계 부재", "계측장비 12종 · 교정 연 1회", "점검 결과의 의사결정 활용 불가", "종합평가보고서 표준 보고, 디지털 트윈 확장"],
  ];
  let hx0 = 0.6;
  hdr.forEach((h, i) => {
    box(s, { x: hx0, y: 1.65, w: cw[i] - 0.06, h: 0.5, fill: { color: i === 4 ? HEX.blue : HEX.navy }, line: { color: i === 4 ? HEX.blue : HEX.navy } });
    txt(s, h, { x: hx0 + 0.15, y: 1.65, w: cw[i] - 0.3, h: 0.5, fontSize: 13, bold: true, color: S.white, valign: "middle" });
    hx0 += cw[i];
  });
  for (let r = 0; r < 3; r++) {
    const y = 2.25 + r * 1.5, row = rows[r];
    let x = 0.6;
    for (let i = 0; i < 5; i++) {
      const fillc = i === 4 ? HEX.navyT : (i === 3 ? HEX.badT : HEX.bg);
      box(s, { x, y, w: cw[i] - 0.06, h: 1.4, fill: { color: fillc }, line: { color: fillc } });
      if (i === 0) {
        await iconCircle(s, row[0], x + 0.15, y + 0.42, 0.56, HEX.bad);
        txt(s, row[1], { x: x + 0.8, y, w: 1.1, h: 1.4, fontSize: 18, bold: true, color: S.navy, valign: "middle" });
      } else {
        txt(s, row[i + 1], { x: x + 0.15, y, w: cw[i] - 0.36, h: 1.4, fontSize: 13, valign: "middle", bold: i === 2 || i === 4, color: i === 3 ? S.bad : (i === 4 ? S.blue : S.ink) });
      }
      x += cw[i];
    }
  }
  s.addNotes("세 영역은 상호배타(책임 = 누가, 품질 = 무엇을 얼마나, 전문성 = 어떻게)이며 관리 공백 전체를 포괄. 각 To-Be가 다음 Solution 장의 구성 요소와 1:1 대응.");

  // =====================================================================
  // DIVIDER S
  pres.addSection({ title: "Ⅱ Solution" });
  s = pres.addSlide({ masterName: "DIVIDER", sectionTitle: "Ⅱ Solution" });
  s.addImage({ path: M("image-11-1.png"), x: 0, y: 0, w: 13.333, h: 7.5, objectName: "divider-photo" });
  s.addText("02", { placeholder: "num" });
  s.addText("SOLUTION", { placeholder: "eng" });
  s.addText("어떻게 해결하는가", { placeholder: "title" });
  s.addText([
    { text: "법정 + α 점검 범위", options: { bullet: true, breakLine: true } },
    { text: "6단계 표준 수행 절차", options: { bullet: true, breakLine: true } },
    { text: "전국 6개 거점 · 전진배치 체계", options: { bullet: true, breakLine: true } },
    { text: "계측장비 12종 · 점검앱", options: { bullet: true } }], { placeholder: "body", paraSpaceAfter: 8 });

  // =====================================================================
  // S1 범위: 법정 + 추가
  s = content("Ⅱ Solution", "SOLUTION 1 · 서비스 범위",
    "법정 점검 2종에 예방점검 58항목과 기록 · 도면 관리를 더합니다",
    "출처: [고시] 과기정통부 고시(유지보수 508항목 · 성능점검 367항목) · [제안] kt MOS북부 제안서(26.10.06) · +58항목은 성능점검 367항목 안에서 추가 측정하는 항목으로 합산 아님", "S");
  // left: 법정
  box(s, { x: 0.6, y: 1.65, w: 5.9, h: 5.1, fill: { color: HEX.navy }, line: { color: HEX.navy } });
  txt(s, "법정 필수 업무", { x: 0.9, y: 1.85, w: 4, h: 0.4, fontSize: 18, bold: true, color: S.white });
  txt(s, "과기정통부 고시 기준 · 반드시 수행", { x: 0.9, y: 2.25, w: 5, h: 0.3, fontSize: 12, color: C.background2 });
  const legal = [["FaTools", "유지보수 점검", "508", "항목 · 반기 1회", "외관 · 기능 · 안전"], ["FaTachometerAlt", "성능점검", "367", "항목 · 연 1회", "계측장비 측정 · 기준값 판정"], ["FaFileAlt", "점검 결과서", "1", "식 · 점검 시마다", "결과 기록 · 보고"]];
  for (let i = 0; i < 3; i++) {
    const [ic, h, n, u, d] = legal[i], y = 2.8 + i * 1.28;
    box(s, { x: 0.9, y, w: 5.3, h: 1.1, round: 0.05, fill: { color: HEX.white, transparency: 90 }, line: { color: HEX.white, transparency: 70, width: 0.75 } });
    await iconCircle(s, ic, 1.1, y + 0.25, 0.6, HEX.blue);
    txt(s, h, { x: 1.9, y: y + 0.16, w: 2.2, h: 0.38, fontSize: 16, bold: true, color: S.white });
    txt(s, d, { x: 1.9, y: y + 0.56, w: 2.3, h: 0.34, fontSize: 12, color: C.background2 });
    txt(s, n, { x: 4.0, y: y + 0.1, w: 1.0, h: 0.6, fontSize: 30, bold: true, color: S.white, align: "right" });
    txt(s, u, { x: 4.0, y: y + 0.7, w: 2.05, h: 0.3, fontSize: 11, color: C.background2, align: "right" });
  }
  // plus
  s.addShape(pres.shapes.OVAL, { x: 6.33, y: 3.92, w: 0.55, h: 0.55, fill: { color: HEX.white }, line: { color: HEX.blue, width: 2 }, objectName: "plus-bg" });
  s.addImage({ data: await icon("FaPlus", HEX.blue), x: 6.47, y: 4.06, w: 0.27, h: 0.27, objectName: "plus" });
  // right: 추가
  box(s, { x: 6.75, y: 1.65, w: 5.98, h: 5.1, fill: { color: HEX.bg }, line: { color: HEX.bg } });
  txt(s, "kt MOS북부 추가 제공", { x: 7.15, y: 1.85, w: 5, h: 0.4, fontSize: 18, bold: true, color: S.blue });
  txt(s, "점검 결과를 관리 자료로 바꾸는 서비스", { x: 7.15, y: 2.25, w: 5, h: 0.3, fontSize: 12, color: C.accent6 });
  const extra = [["FaThermometerHalf", "자체 예방점검 +58항목", "발열 26 · 소음 26 · 환경 3 · 조명 3"], ["FaMobileAlt", "점검앱 기록 · 결과 리뷰", "측정값 · 사진 · 위치를 담당자와 함께 검토"], ["FaDraftingCompass", "2D 도면 · 설비대장 · 이력", "점검 결과를 자산 관리 자료로 누적"], ["FaCube", "디지털 트윈 (확장)", "층별 설비 위치 · 내용연수 · 이력 3D 조회 — 구축 진행 중"]];
  for (let i = 0; i < 4; i++) {
    const [ic, h, d] = extra[i], y = 2.75 + i * 0.98;
    await iconCircle(s, ic, 7.15, y + 0.1, 0.56, HEX.white, HEX.blue);
    txt(s, h, { x: 7.9, y: y + 0.05, w: 4.6, h: 0.35, fontSize: 15, bold: true, color: S.navy });
    txt(s, d, { x: 7.9, y: y + 0.42, w: 4.6, h: 0.32, fontSize: 12, color: S.ink });
  }
  s.addNotes("법정 필수 업무와 추가 제공 서비스를 구분. +58항목은 성능점검 367항목 안에서 더 재는 측정이며 합산 아님. 디지털 트윈은 확장 서비스(구축 진행 중)로 현재 제공 범위와 구분.");

  // =====================================================================
  // S2 6단계 절차
  s = content("Ⅱ Solution", "SOLUTION 2 · 표준 수행 절차",
    "6단계 표준 절차, 단계마다 고객이 받는 산출물이 정해져 있습니다",
    "출처: [제안] kt MOS북부 제안서(26.10.06) 수행 절차 · 사업장 수가 늘어나도 점검 기준 · 기록 형식 · 보고 절차를 동일하게 유지", "S");
  const steps = [["FaMapMarkedAlt", "사전 준비", "도면 검토\n점검 계획 수립", "점검 계획서"], ["FaClipboardCheck", "현장 점검", "도면 대조\n육안 · 기능 · 안전", "현장 사진"], ["FaRulerCombined", "측정 · 판정", "계측장비 측정\n고시 기준 판정", "측정값 · 판정"], ["FaMobileAlt", "현장 기록", "측정값 · 사진 · 위치\n점검앱 실시간 기록", "점검 데이터"], ["FaComments", "결과 리뷰", "부적합 원인 · 위치\n다음 조치 협의", "결과 리뷰 회의"], ["FaHistory", "보고 · 이력", "결과서 · 종합평가\n이력 누적 관리", "결과서 · 종합평가보고서"]];
  const sw = 2.0;
  for (let i = 0; i < 6; i++) {
    const [ic, h, d, o] = steps[i], x = 0.6 + i * 2.03;
    const fc = i < 2 ? HEX.navy : i < 4 ? HEX.blue : HEX.sky;
    s.addShape(i === 0 ? pres.shapes.PENTAGON : pres.shapes.CHEVRON, { x, y: 1.75, w: sw + 0.1, h: 0.9, fill: { color: fc }, line: { color: HEX.white, width: 1.5 }, objectName: nm("chevron") });
    txt(s, `0${i + 1}  ${h}`, { x: x + (i ? 0.5 : 0.2), y: 1.75, w: sw - 0.55, h: 0.9, fontSize: 14, bold: true, color: S.white, valign: "middle" });
    await iconCircle(s, ic, x + 0.65, 2.95, 0.7, HEX.bg, fc);
    txt(s, d, { x: x + 0.05, y: 3.8, w: sw - 0.1, h: 0.8, fontSize: 13, align: "center", color: S.ink });
    box(s, { x: x + 0.1, y: 5.35, w: sw - 0.2, h: 0.75, round: 0.08, fill: { color: HEX.white }, line: { color: fc, width: 1.25 } });
    txt(s, o, { x: x + 0.15, y: 5.35, w: sw - 0.3, h: 0.75, fontSize: 12.5, bold: true, align: "center", valign: "middle", color: S.navy });
  }
  s.addShape(pres.shapes.LINE, { x: 0.6, y: 4.85, w: 12.13, h: 0, line: { color: HEX.line, width: 1, dashType: "dash" }, objectName: "deliv-line" });
  txt(s, "고객이 받는 것", { x: 0.6, y: 4.95, w: 3, h: 0.3, fontSize: 12, bold: true, color: S.blue });
  txt(s, "모든 사업장 동일 기준 · 동일 기록 형식 · 동일 보고 절차", { x: 0.6, y: 6.3, w: 12.1, h: 0.35, fontSize: 13, bold: true, align: "center", color: C.accent6 });
  s.addNotes("6단계 수행 절차와 단계별 산출물. 다수 사업장도 같은 기준과 절차로 운영.");

  // =====================================================================
  // S3 전국 거점 현황 MAP
  s = content("Ⅱ Solution", "SOLUTION 3 · 전국 거점 현황",
    "수도권 5개 · 강원 1개 거점이 전국 17개 시 · 도를 관리합니다",
    "출처: kt MOS북부 거점 주소(본사 · 4개 본부 · 품질지원단) · 지도: 통계청 시도 경계(2013) · 담당 권역은 제안(안) · 인력은 발표 전 입력", "S");
  const mapH = 5.35, mapW = mapH * MAP.aspect, mapX = 6.67 - mapW / 2 + 0.25, mapY = 1.5;
  s.addImage({ path: path.join(__dirname, "map_hq.png"), x: mapX, y: mapY, w: mapW, h: mapH, objectName: "korea-map" });
  const P = (f) => [mapX + f[0] * mapW, mapY + f[1] * mapH];
  const HQ = [
    { k: "hq", n: "본사", role: "총괄 PMO · 일정 · 품질 관리", addr: "서울 강남구 광평로47길 28 · 수서동 KT", area: "전국 총괄", side: "L", c: HEX.red, hi: true },
    { k: "gb", n: "강북본부", role: "수도권 북부 현장 점검", addr: "서울 강북구 솔매로50길 43 · KT강북지사", area: "서울 강북 · 경기 북부", side: "L", c: HEX.navy },
    { k: "gn", n: "강남본부", role: "수도권 남부 점검 · 영남 지원", addr: "서울 동작구 등용로4길 139 · KT동작지사", area: "서울 강남 · 인천", side: "L", c: HEX.navy },
    { k: "sb", n: "서부본부", role: "경기 남부 점검 · 충청·호남 배치", addr: "안양시 동안구 평촌대로 243 · KT안양지사", area: "경기 남·서부 · 충청 · 호남", side: "L", c: HEX.navy },
    { k: "qa", n: "품질지원단", role: "계측장비 교정 · 결과서 품질 검수", addr: "경기 과천시 새술막길 39 · KT과천빌딩", area: "전 권역 품질 지원", side: "R", c: HEX.navy, hi: true },
    { k: "gw", n: "강원본부", role: "강원·충북 점검 · 영남 배치", addr: "원주시 중앙로 189 · kt학성빌딩", area: "강원 · 충북 · 영남", side: "R", c: HEX.blue },
  ];
  const cardW = 3.55, cardH = 1.12;
  const Ls = HQ.filter((h) => h.side === "L"), Rs = HQ.filter((h) => h.side === "R");
  const place = (list, x0, ys) => list.forEach((h, i) => { h.cx = x0; h.cy = ys[i]; });
  place(Ls, 0.6, [1.6, 2.85, 4.1, 5.35]);
  place(Rs, 9.18, [1.6, 3.3]);
  for (const h of HQ) {
    const [dx, dy] = P(MAP.hq[h.k]);
    const ax = h.side === "L" ? h.cx + cardW : h.cx, ay = h.cy + cardH / 2;
    const midX = h.side === "L" ? ax + 0.35 : ax - 0.35;
    // elbow leader line
    s.addShape(pres.shapes.LINE, { x: Math.min(ax, midX), y: ay, w: Math.abs(midX - ax), h: 0, line: { color: "A8AFBD", width: 0.75 }, objectName: nm("leader") });
    s.addShape(pres.shapes.LINE, { x: Math.min(midX, dx), y: Math.min(ay, dy), w: Math.abs(dx - midX), h: Math.abs(dy - ay), flipV: (dx - midX) * (dy - ay) < 0, line: { color: "A8AFBD", width: 0.75 }, objectName: nm("leader") });
    box(s, { x: h.cx, y: h.cy, w: cardW, h: cardH, fill: { color: HEX.white }, line: { color: h.hi ? h.c : HEX.line, width: h.hi ? 1.25 : 0.75 }, shadow: shadow() });
    box(s, { x: h.cx + 0.12, y: h.cy + 0.14, w: 0.42, h: cardH - 0.28, fill: { color: h.c }, line: { color: h.c } });
    txt(s, h.n.split("").join("\n").length > 9 ? h.n : h.n, { x: h.cx + 0.12, y: h.cy + 0.14, w: 0.42, h: cardH - 0.28, fontSize: h.n.length > 3 ? 9.5 : 11, bold: true, color: S.white, align: "center", valign: "middle", vert: "eaVert" });
    txt(s, h.role, { x: h.cx + 0.66, y: h.cy + 0.1, w: cardW - 0.75, h: 0.3, fontSize: 12, bold: true, color: S.navy });
    txt(s, h.addr, { x: h.cx + 0.66, y: h.cy + 0.42, w: cardW - 0.75, h: 0.27, fontSize: 9, color: C.accent6 });
    txt(s, [{ text: "담당 ", options: { color: C.accent6 } }, { text: h.area, options: { bold: true, color: S.ink } }, { text: "   인력 ○명", options: { color: S.red, bold: true } }],
      { x: h.cx + 0.66, y: h.cy + 0.73, w: cardW - 0.75, h: 0.28, fontSize: 10 });
  }
  // dots on top
  for (const h of HQ) {
    const [dx, dy] = P(MAP.hq[h.k]);
    const d = h.k === "gw" ? 0.16 : 0.11;
    s.addShape(pres.shapes.OVAL, { x: dx - d / 2, y: dy - d / 2, w: d, h: d, fill: { color: h.k === "hq" ? HEX.red : HEX.white }, line: { color: h.k === "hq" ? HEX.white : HEX.red, width: 1.25 }, objectName: nm("hq-dot") });
  }
  // KPI + legend right bottom
  box(s, { x: 9.18, y: 4.75, w: 3.55, h: 2.0, fill: { color: HEX.bg }, line: { color: HEX.bg } });
  [["6", "거점"], ["5", "수도권"], ["17", "시·도"]].forEach(([n, l], i) => {
    txt(s, n, { x: 9.3 + i * 1.15, y: 4.85, w: 1.1, h: 0.6, fontSize: 28, bold: true, align: "center", color: i === 2 ? S.blue : S.navy });
    txt(s, l, { x: 9.3 + i * 1.15, y: 5.43, w: 1.1, h: 0.28, fontSize: 11, align: "center", color: C.accent6 });
  });
  [["수도권 상주 권역", HEX.navy], ["강원본부 상주 권역", HEX.blue], ["전진배치 권역", HEX.slate]].forEach(([l, c], i) => {
    box(s, { x: 9.4, y: 5.88 + i * 0.27, w: 0.18, h: 0.18, fill: { color: c }, line: { color: c } });
    txt(s, l, { x: 9.68, y: 5.83 + i * 0.27, w: 2.8, h: 0.27, fontSize: 10.5, color: S.ink, valign: "middle" });
  });
  s.addNotes("거점 6곳: 본사(수서, 총괄 PMO), 강북본부(미아동), 강남본부(대방동), 서부본부(안양), 품질지원단(과천), 강원본부(원주). 수도권 5곳은 반경 약 25km 안에 모여 있어 수도권은 상시 대응, 그 외 권역은 다음 장의 전진배치 체계로 커버. 카드의 '인력 ○명'은 본부별 가용 인력으로 발표 전 입력. 담당 권역 배분은 제안(안).");

  // =====================================================================
  // S4 전진배치 MAP
  s = content("Ⅱ Solution", "SOLUTION 4 · 전진배치 체계(안)",
    "거리별 3단계 출동 체계로 본부 인력을 지방 현장에 바로 전진배치합니다",
    "출처: 거점 좌표 기준 직선거리(km, 지도 좌표로 산출 · 실제 도로 거리는 더 김) · 권역 배분 · 출동 방식은 제안(안)으로 협의 후 확정", "S");
  const m2H = 5.3, m2W = m2H * MAP.aspect, m2X = 0.55, m2Y = 1.5;
  s.addImage({ path: path.join(__dirname, "map_deploy.png"), x: m2X, y: m2Y, w: m2W, h: m2H, objectName: "deploy-map" });
  const P2 = (f) => [m2X + f[0] * m2W, m2Y + f[1] * m2H];
  // range rings around 서부본부(안양) : 50km / 200km
  const kmIn = m2W / MAP.km_per_wfrac; // inches per km
  const [ax2, ay2] = P2(MAP.hq.sb);
  [[50, HEX.navy]].forEach(([km, c]) => {
    const r = km * kmIn;
    s.addShape(pres.shapes.OVAL, { x: ax2 - r, y: ay2 - r, w: 2 * r, h: 2 * r, fill: { color: c, transparency: 100 }, line: { color: c, width: 1.25, dashType: "dash" }, objectName: nm("ring") });
  });
  const r200 = 200 * kmIn;
    txt(s, "50km", { x: ax2 + 50 * kmIn * 0.7, y: ay2 + 50 * kmIn * 0.55, w: 0.6, h: 0.22, fontSize: 9, bold: true, color: S.white });
  for (const k of ["sb", "gw", "gb", "gn", "hq", "qa"]) {
    const [dx, dy] = P2(MAP.hq[k]); const d = k === "sb" || k === "gw" ? 0.15 : 0.09;
    s.addShape(pres.shapes.OVAL, { x: dx - d / 2, y: dy - d / 2, w: d, h: d, fill: { color: HEX.white }, line: { color: HEX.red, width: 1.25 }, objectName: nm("dot") });
  }
  // tier legend under map? -> right top tiers
  const tiers = [
    ["1단계", "상시 대응", "50km 이내 · 수도권", "거점 출발 당일 출동", HEX.navy],
    ["2단계", "당일 출동", "50~200km · 강원 · 충청 · 경북 북부", "거점 출발 · 당일 점검 후 복귀", HEX.blue],
    ["3단계", "전진배치", "200km 이상 · 호남 · 영남 남부 · 제주", "점검 기간 현지 상주 · 장비 사전 탁송", HEX.purple],
  ];
  const tx0 = 4.75;
  tiers.forEach(([a, b, c, d, col], i) => {
    const x = tx0 + i * 2.68;
    box(s, { x, y: 1.6, w: 2.55, h: 1.5, fill: { color: HEX.bg }, line: { color: HEX.bg } });
    txt(s, a, { x: x + 0.15, y: 1.7, w: 0.75, h: 0.3, fontSize: 10, bold: true, color: S.white, fill: { color: col }, align: "center", valign: "middle" });
    txt(s, b, { x: x + 1.0, y: 1.68, w: 1.5, h: 0.34, fontSize: 15, bold: true, color: S.navy });
    txt(s, c, { x: x + 0.15, y: 2.12, w: 2.3, h: 0.45, fontSize: 11, color: C.accent6 });
    txt(s, d, { x: x + 0.15, y: 2.58, w: 2.3, h: 0.45, fontSize: 11.5, bold: true, color: S.ink });
  });
  // regional callouts with distance bars (image-1 style)
  const regs = [
    ["충청", "대전 · 세종 · 충남 · 충북", "서부본부", "강원본부(충북)", 122, "대전", HEX.sky, "2단계"],
    ["강원", "강원 전역", "강원본부", "강북본부", 93, "강릉", HEX.blue, "2단계"],
    ["영남", "경북 · 대구 · 경남 · 울산 · 부산", "강원본부", "강남본부", 175, "대구", HEX.purple, "2·3단계"],
    ["호남", "전북 · 전남 · 광주 · 제주", "서부본부", "강북본부", 249, "광주", HEX.teal, "3단계"],
  ];
  const ry0 = 3.3, rh = 0.74, bx0 = 9.5, bW = 2.4, kmMax = 300;
  txt(s, "권역", { x: tx0, y: ry0 - 0.02, w: 0.6, h: 0.25, fontSize: 10, bold: true, color: C.accent6 });
  txt(s, "주관 · 지원 거점", { x: 5.55, y: ry0 - 0.02, w: 2.5, h: 0.25, fontSize: 10, bold: true, color: C.accent6 });
  txt(s, "주관 거점 → 거점 도시 직선거리", { x: bx0, y: ry0 - 0.02, w: 3.2, h: 0.25, fontSize: 10, bold: true, color: C.accent6 });
  regs.forEach(([r, area, main, sub, km, city, col, tier], i) => {
    const y = ry0 + 0.3 + i * rh;
    box(s, { x: tx0, y, w: 0.62, h: 0.62, fill: { color: col }, line: { color: col } });
    txt(s, r, { x: tx0, y, w: 0.62, h: 0.62, fontSize: 13, bold: true, color: S.white, align: "center", valign: "middle" });
    txt(s, [{ text: main, options: { bold: true, color: S.navy } }, { text: "  지원 " + sub, options: { color: C.accent6, fontSize: 10.5 } }], { x: 5.55, y, w: 3.85, h: 0.33, fontSize: 13 });
    txt(s, area, { x: 5.55, y: y + 0.35, w: 3.85, h: 0.3, fontSize: 11, color: S.ink });
    box(s, { x: bx0, y: y + 0.1, w: bW, h: 0.2, fill: { color: HEX.bg }, line: { color: HEX.bg } });
    box(s, { x: bx0, y: y + 0.1, w: bW * km / kmMax, h: 0.2, fill: { color: col }, line: { color: col } });
    txt(s, `${km}km`, { x: bx0 + bW * km / kmMax + 0.06, y: y + 0.03, w: 0.8, h: 0.32, fontSize: 12, bold: true, color: S.ink, valign: "middle" });
    txt(s, `${city} 기준 · ${tier}`, { x: bx0, y: y + 0.37, w: 3.2, h: 0.27, fontSize: 10, color: C.accent6 });
  });
  box(s, { x: tx0, y: 6.42, w: 7.98, h: 0.38, fill: { color: HEX.navyT }, line: { color: HEX.navyT } });
  txt(s, "제주는 서부본부 인력이 항공 이동 후 전진배치 · 계측장비 키트는 품질지원단이 사전 탁송 (안)", { x: tx0 + 0.15, y: 6.42, w: 7.7, h: 0.38, fontSize: 11.5, bold: true, color: S.navy, valign: "middle" });
  s.addNotes("주관 거점 → 거점 도시 직선거리(지도 좌표 산출): 서부본부→대전 122km, 강원본부→강릉 93km, 강원본부→대구 175km(부산 262km), 서부본부→광주 249km, 서부본부→제주 435km. 실제 도로 거리는 이보다 김. 지도의 점선 원은 서부본부(안양) 기준 반경 50km·200km. 권역 배분과 출동 방식은 제안(안).");

  // =====================================================================
  // S5 전진배치 운영 프로세스
  s = content("Ⅱ Solution", "SOLUTION 5 · 전진배치 운영",
    "본사가 배정하고 품질지원단이 장비를 보내면 본부 인력이 투입됩니다",
    "출처: kt MOS북부 거점별 역할(본사 · 4개 본부 · 품질지원단) 기반 운영 프로세스 제안(안) · 리드타임은 사업장 규모 · 일정에 따라 협의", "S");
  const flow = [
    ["FaHeadset", "요청 접수", "본사 PMO", "점검 일정 · 사업장 정보 접수"],
    ["FaProjectDiagram", "권역 배정", "본사 PMO", "주관 · 지원 본부와 투입 인력 결정"],
    ["FaToolbox", "장비 출고", "품질지원단", "교정 완료 계측장비 키트 출고 · 탁송"],
    ["FaTruck", "전진배치", "주관 본부", "현장 투입 · 34종 점검 · 측정"],
    ["FaMobileAlt", "실시간 보고", "본부 → 본사", "점검앱 기록을 본사가 실시간 확인"],
    ["FaFileSignature", "결과 검수", "품질지원단", "결과서 검수 후 고객 보고 · 이력 등록"],
  ];
  for (let i = 0; i < 6; i++) {
    const [ic, h, who, d] = flow[i], x = 0.6 + i * 2.05, col = who.includes("PMO") ? HEX.red : who.includes("품질") ? HEX.teal : HEX.blue;
    box(s, { x, y: 1.7, w: 1.85, h: 2.75, round: 0.06, fill: { color: HEX.white }, line: { color: HEX.line, width: 0.75 }, shadow: shadow() });
    await iconCircle(s, ic, x + 0.6, 1.9, 0.65, col);
    txt(s, `STEP ${i + 1}`, { x, y: 2.65, w: 1.85, h: 0.25, fontSize: 10, bold: true, align: "center", color: C.accent6 });
    txt(s, h, { x, y: 2.9, w: 1.85, h: 0.38, fontSize: 16, bold: true, align: "center", color: S.navy });
    txt(s, who, { x: x + 0.3, y: 3.33, w: 1.25, h: 0.27, fontSize: 10.5, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: col } });
    txt(s, d, { x: x + 0.12, y: 3.7, w: 1.61, h: 0.65, fontSize: 11.5, align: "center", color: S.ink });
    if (i < 5) s.addImage({ data: await icon("FaChevronRight", HEX.line), x: x + 1.88, y: 2.95, w: 0.15, h: 0.15, objectName: nm("chev") });
  }
  // RACI-lite matrix of roles
  txt(s, "거점별 역할 (MECE)", { x: 0.6, y: 4.75, w: 4, h: 0.32, fontSize: 13, bold: true, color: S.navy });
  const roles = [["본사", "계획 · 배정 · 모니터링", "전국 일정 통합 관리, 사업장별 진척 확인", HEX.red], ["4개 본부", "현장 수행", "강북 · 강남 · 서부 · 강원 인력이 권역 점검과 전진배치 수행", HEX.blue], ["품질지원단", "장비 · 품질", "계측장비 교정(연 1회) · 키트 관리, 결과서 품질 검수", HEX.teal]];
  roles.forEach(([a, b, c, col], i) => {
    const x = 0.6 + i * 4.1;
    box(s, { x, y: 5.15, w: 3.95, h: 1.6, fill: { color: HEX.bg }, line: { color: HEX.bg } });
    txt(s, a, { x: x + 0.2, y: 5.3, w: 1.6, h: 0.38, fontSize: 16, bold: true, color: col === HEX.red ? S.red : (col === HEX.blue ? S.blue : S.navy) });
    txt(s, b, { x: x + 1.8, y: 5.32, w: 2.0, h: 0.36, fontSize: 12.5, bold: true, color: S.ink, align: "right" });
    txt(s, c, { x: x + 0.2, y: 5.8, w: 3.55, h: 0.8, fontSize: 12.5, color: S.ink });
  });
  s.addNotes("전진배치 프로세스 6단계(안). 본사=계획·배정·모니터링, 4개 본부=현장 수행, 품질지원단=장비·품질 — 역할이 겹치지 않도록 구분. 실제 운영 체계와 일치하는지 확인 후 사용.");

  // =====================================================================
  // S6 계측장비 12종
  s = content("Ⅱ Solution", "SOLUTION 6 · 계측장비",
    "측정은 직접 보유한 계측장비 12종으로 하며, 모든 장비는 연 1회 교정합니다",
    "출처: [제안] kt MOS북부 계측장비 보유 현황 · 교정 주기 1년 · 사용 전 상태 확인 · 예비품 보유", "S");
  const eqn = ["디지털 다기능 계측기", "열화상 카메라", "클램프미터", "광원", "광심선 대조기", "OTDR", "케이블테스터기", "광파워 측정기", "방송 신호 측정기", "스펙트럼 아날라이저", "전계강도 측정기", "배터리 측정기"];
  const grp = ["전원", "전원", "전원", "광", "광", "광", "통신", "광", "방송", "전파", "전파", "전원"];
  for (let i = 0; i < 12; i++) {
    const c = i % 6, r = Math.floor(i / 6), x = 0.6 + c * 2.03, y = 1.65 + r * 2.35;
    box(s, { x, y, w: 1.88, h: 2.2, round: 0.05, fill: { color: HEX.bg }, line: { color: HEX.bg } });
    s.addImage({ path: M(`image-18-${i + 1}.png`), x: x + 0.34, y: y + 0.15, w: 1.2, h: 1.2, sizing: { type: "contain", w: 1.2, h: 1.2 }, objectName: nm("equip") });
    txt(s, String(i + 1).padStart(2, "0"), { x: x + 0.12, y: y + 0.1, w: 0.4, h: 0.25, fontSize: 10, bold: true, color: S.blue });
    txt(s, eqn[i], { x: x + 0.08, y: y + 1.42, w: 1.72, h: 0.45, fontSize: 12, bold: true, align: "center", valign: "middle", color: S.navy });
    txt(s, grp[i], { x: x + 0.6, y: y + 1.88, w: 0.68, h: 0.22, fontSize: 9, align: "center", valign: "middle", color: S.white, fill: { color: HEX.slate } });
  }
  s.addNotes("보유 계측장비 12종. 교정 주기 1년, 예비품 보유. 분류 태그(전원·광·통신·방송·전파)는 측정 대상 기준 구분.");

  // =====================================================================
  // S7 점검앱
  s = content("Ⅱ Solution", "SOLUTION 7 · 디지털 기록",
    "측정값 · 사진 · 위치를 점검앱에 바로 기록해 대시보드로 공유합니다",
    "출처: kt MOS북부 정보통신설비 점검 시스템 시연 화면 (고객명 제거)", "S");
  s.addImage({ path: M("image-14-1.png"), x: 0.6, y: 1.65, w: 5.55, h: 3.3, objectName: "app-home" });
  s.addImage({ path: M("image-19-4.png"), x: 6.4, y: 1.65, w: 5.28, h: 3.3, objectName: "dashboard" });
  box(s, { x: 0.6, y: 1.65, w: 5.55, h: 3.3, fill: { color: HEX.white, transparency: 100 }, line: { color: HEX.line, width: 0.75 } });
  box(s, { x: 6.4, y: 1.65, w: 5.28, h: 3.3, fill: { color: HEX.white, transparency: 100 }, line: { color: HEX.line, width: 0.75 } });
  txt(s, "점검 유형 선택 화면 — 유지보수 · 성능 · 부적합 보고서 · 대학교", { x: 0.6, y: 5.0, w: 5.55, h: 0.28, fontSize: 10.5, color: C.accent6 });
  txt(s, "결과 대시보드 — 적합률 · 측정 건수 · 부적합 현황", { x: 6.4, y: 5.0, w: 5.3, h: 0.28, fontSize: 10.5, color: C.accent6 });
  const feats = [["즉시 입력", "측정값 · 판정 결과를 현장에서 바로 입력"], ["위치 · 사진", "설비 위치와 현장 사진을 함께 저장"], ["이력 누적", "설비별 점검 이력이 자동으로 쌓임"], ["멀티 디바이스", "단말기 · 태블릿 · PC 모두 지원"]];
  for (let i = 0; i < 4; i++) {
    const x = 0.6 + i * 3.05;
    s.addImage({ data: await icon("FaCheckCircle", HEX.ok), x, y: 5.6, w: 0.32, h: 0.32, objectName: nm("check") });
    txt(s, feats[i][0], { x: x + 0.42, y: 5.57, w: 2.5, h: 0.38, fontSize: 15, bold: true, color: S.navy });
    txt(s, feats[i][1], { x: x + 0.42, y: 5.98, w: 2.5, h: 0.6, fontSize: 12, color: S.ink });
  }
  s.addNotes("점검앱 · 대시보드는 시연 캡처. 고객명 제거.");

  // =====================================================================
  // DIVIDER I
  pres.addSection({ title: "Ⅲ Impact" });
  s = pres.addSlide({ masterName: "DIVIDER", sectionTitle: "Ⅲ Impact" });
  s.addImage({ path: M("image-30-1.png"), x: 0, y: 0, w: 13.333, h: 7.5, objectName: "divider-photo" });
  s.addText("03", { placeholder: "num" });
  s.addText("IMPACT", { placeholder: "eng" });
  s.addText("무엇이 달라지는가", { placeholder: "title" });
  s.addText([
    { text: "적합률 98.3% · 종합 S 등급", options: { bullet: true, breakLine: true } },
    { text: "부적합 11건 원인별 조치", options: { bullet: true, breakLine: true } },
    { text: "4대 개선 로드맵", options: { bullet: true } }], { placeholder: "body", paraSpaceAfter: 8 });

  // =====================================================================
  // I1 scorecard
  s = content("Ⅲ Impact", "IMPACT 1 · 점검 결과",
    "점검항목 98.3% · 성능 측정 97.1% 적합, 종합 S 등급을 받았습니다",
    "출처: [평가] 종합평가보고서(대상 건물 1개 동) · 성능 측정 적합률 97.1% = 306 ÷ 315 산출 · 외부 공개 전 고객사 공개 동의 확인 필요", "I");
  // S badge
  s.addShape(pres.shapes.HEXAGON, { x: 0.75, y: 1.85, w: 2.9, h: 2.5, fill: { color: HEX.navy }, line: { color: HEX.navy }, shadow: shadow(), objectName: "grade-badge" });
  txt(s, "S", { x: 0.75, y: 2.0, w: 2.9, h: 1.5, fontSize: 88, bold: true, align: "center", valign: "middle", color: S.white });
  txt(s, "종합 등급 · 우수", { x: 0.75, y: 3.5, w: 2.9, h: 0.4, fontSize: 15, bold: true, align: "center", color: S.white });
  txt(s, "종합평가보고서", { x: 0.6, y: 4.5, w: 3.2, h: 0.35, fontSize: 13, align: "center", color: C.accent6 });
  // stacked bars
  const sb = [["점검항목", 658, 647, 11, "98.3%"], ["성능 측정", 315, 306, 9, "97.1%"]];
  sb.forEach(([n, tot, ok, bad, pct], i) => {
    const y = 1.85 + i * 1.5, x = 4.35, w = 6.0;
    txt(s, n, { x, y, w: 2, h: 0.35, fontSize: 15, bold: true, color: S.navy });
    txt(s, `총 ${tot}건`, { x: x + 2.0, y, w: 2, h: 0.35, fontSize: 13, color: C.accent6 });
    const wOk = w * ok / tot;
    box(s, { x, y: y + 0.45, w: wOk, h: 0.5, fill: { color: HEX.ok }, line: { color: HEX.white, width: 1 } });
    box(s, { x: x + wOk, y: y + 0.45, w: Math.max(w - wOk, 0.12), h: 0.5, fill: { color: HEX.bad }, line: { color: HEX.white, width: 1 } });
    txt(s, `적합 ${ok}`, { x: x + 0.15, y: y + 0.45, w: 2, h: 0.5, fontSize: 14, bold: true, color: S.white, valign: "middle" });
    txt(s, `부적합 ${bad}`, { x: x + w - 1.8, y: y + 0.97, w: 1.85, h: 0.3, fontSize: 12, bold: true, color: S.bad, align: "right" });
    txt(s, pct, { x: x + w + 0.2, y: y + 0.3, w: 2.1, h: 0.75, fontSize: 36, bold: true, color: S.ok });
  });
  // status legend + KPI tiles
  const tiles = [["658", "점검항목", "34종 설비 현장 확인", HEX.navy, HEX.navyT], ["647", "적합", "기준 충족 항목", HEX.ok, HEX.okT], ["11", "부적합", "원인 5유형 조치", HEX.bad, HEX.badT], ["315", "성능 측정", "계측장비 측정 · 판정", HEX.blue, HEX.navyT]];
  tiles.forEach(([n, l, d, c, t], i) => {
    const x = 0.6 + i * 3.06;
    box(s, { x, y: 5.15, w: 2.9, h: 1.6, fill: { color: t }, line: { color: t } });
    txt(s, n, { x: x + 0.2, y: 5.22, w: 1.5, h: 0.75, fontSize: 36, bold: true, color: c === HEX.ok ? S.ok : c === HEX.bad ? S.bad : c === HEX.blue ? S.blue : S.navy });
    txt(s, l, { x: x + 1.6, y: 5.45, w: 1.2, h: 0.35, fontSize: 14, bold: true, color: S.ink });
    txt(s, d, { x: x + 0.2, y: 6.05, w: 2.6, h: 0.4, fontSize: 12, color: S.ink });
  });
  s.addNotes("종합평가: 점검항목 658 중 647 적합(98.3%), 부적합 11. 성능 측정 315 중 306 적합(97.1%, 산출), 부적합 9. 등급 S. 색상 규칙: 초록=적합, 빨강=부적합, 주황=주의.");

  // =====================================================================
  // I2 부적합 11건 원인 → 조치
  s = content("Ⅲ Impact", "IMPACT 2 · 부적합 조치",
    "부적합 11건을 원인 5유형으로 묶고, 안전 영향이 큰 순서로 조치합니다",
    "출처: [평가] 종합평가보고서 부적합 11건 · 우선순위 · 조치 방향은 점검 결과 기준 제안이며 확정은 현장 협의 후 진행 · 예시 수치는 결과 리뷰 화면 예시", "I");
  const nc = [
    ["접지저항 초과", 3, "긴급", HEX.bad, HEX.badT, "접지단자 정비 후 같은 자리 재측정", "감전 · 낙뢰 피해"],
    ["조도 미달", 3, "중요", HEX.warn, HEX.warnT, "통신실 조명 보강 후 재측정", "작업 안전 · 오조작"],
    ["단자함 고정 불량", 3, "중요", HEX.warn, HEX.warnT, "단자함 고정 보강", "접속 불량 · 탈락"],
    ["케이블 수용공간 부족", 1, "관리", HEX.ok, HEX.okT, "트레이 · 배관 증설 검토", "증설 제약"],
    ["저장공간 관리", 1, "관리", HEX.ok, HEX.okT, "영상 저장 용량 · 보관 주기 정비", "기록 유실"],
  ];
  const nh = ["부적합 원인", "건수", "우선순위", "영향", "조치 방향"];
  const nw = [3.0, 2.6, 1.3, 2.2, 3.03];
  let nx = 0.6;
  nh.forEach((h, i) => { txt(s, h, { x: nx, y: 1.6, w: nw[i], h: 0.32, fontSize: 11, bold: true, color: C.accent6 }); nx += nw[i]; });
  s.addShape(pres.shapes.LINE, { x: 0.6, y: 1.95, w: 12.13, h: 0, line: { color: HEX.navy, width: 1.25 }, objectName: "hdr-line" });
  nc.forEach(([n, cnt, pr, c, t, act, eff], i) => {
    const y = 2.07 + i * 0.78;
    box(s, { x: 0.6, y, w: 12.13, h: 0.68, fill: { color: i % 2 ? HEX.white : HEX.bg }, line: { color: i % 2 ? HEX.white : HEX.bg } });
    txt(s, n, { x: 0.75, y, w: 2.8, h: 0.68, fontSize: 14, bold: true, color: S.navy, valign: "middle" });
    for (let k = 0; k < 3; k++) {
      const on = k < cnt;
      box(s, { x: 3.6 + k * 0.62, y: y + 0.16, w: 0.5, h: 0.36, fill: { color: on ? c : HEX.white }, line: { color: on ? c : HEX.line, width: 0.75 } });
    }
    txt(s, `${cnt}건`, { x: 5.5, y, w: 0.7, h: 0.68, fontSize: 14, bold: true, valign: "middle", color: c === HEX.bad ? S.bad : c === HEX.warn ? S.warn : S.ok });
    txt(s, pr, { x: 6.3, y: y + 0.17, w: 0.9, h: 0.34, fontSize: 12, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: c } });
    txt(s, eff, { x: 7.4, y, w: 2.1, h: 0.68, fontSize: 12.5, valign: "middle", color: S.ink });
    txt(s, act, { x: 9.6, y, w: 3.05, h: 0.68, fontSize: 12.5, bold: true, valign: "middle", color: S.ink });
  });
  // example callout
  box(s, { x: 0.6, y: 6.08, w: 12.13, h: 0.68, round: 0.06, fill: { color: HEX.badT }, line: { color: HEX.bad, width: 1 } });
  txt(s, [
    { text: "예시  ", options: { bold: true, color: S.bad } },
    { text: "B1 MDF 접지저항 ", options: { color: S.ink } },
    { text: "11.4 Ω", options: { bold: true, color: S.bad } },
    { text: " (기준 ", options: { color: S.ink } },
    { text: "10 Ω 이하", options: { bold: true, color: S.ok } },
    { text: ")  →  원인: 접지단자 접촉저항 상승  →  보수 후 다음 점검에서 같은 자리 재측정", options: { color: S.ink } }],
    { x: 0.85, y: 6.08, w: 11.7, h: 0.68, fontSize: 13, valign: "middle" });
  s.addNotes("부적합 11건: 접지저항 초과 3, 조도 미달 3, 단자함 고정 불량 3, 케이블 수용공간 부족 1, 저장공간 관리 1. 우선순위 색상: 빨강=긴급(안전), 주황=중요, 초록=관리. 우선순위 배정은 제안이며 현장 협의 후 확정. B1 MDF 사례는 결과 리뷰 화면 예시.");

  // =====================================================================
  // I3 건물별 측정 분포 (image-2 style columns)
  s = content("Ⅲ Impact", "IMPACT 3 · 측정 분포",
    "측정 315건 중 본관이 57.5%로, 점검 인력과 시간을 본관에 우선 배치합니다",
    "출처: [평가] 종합평가보고서 건물별 성능 측정 건수 · 비율은 315건 기준 반올림", "I");
  const bars = [["본관", 181, 57.5, "FF2E5B"], ["시의회", 65, 20.6, "FFC000"], ["별관", 58, 18.4, "5FD3D4"], ["주차입출구", 11, 3.5, "8497B0"]];
  const base = 6.55, maxH = 3.9, bW2 = 1.75;
  bars.forEach(([n, v, p, c], i) => {
    const x = 0.9 + i * 1.75, h = Math.max(maxH * v / 181, 0.3);
    s.addShape(pres.shapes.RECTANGLE, { x, y: base - h, w: bW2, h, fill: { color: c }, line: { color: HEX.white, width: 0 }, shadow: { type: "outer", color: "000000", blur: 14, offset: 6, angle: 135, opacity: 0.25 }, objectName: nm("col") });
    txt(s, n, { x, y: base + 0.05, w: bW2, h: 0.3, fontSize: 12, bold: true, align: "center", color: S.ink });
    if (i === 0) {
      s.addShape(pres.shapes.WEDGE_RECT_CALLOUT || pres.shapes.RECTANGULAR_CALLOUT, { x: x + 0.05, y: base - h - 0.85, w: bW2 - 0.1, h: 0.55, fill: { color: "FF5C7F" }, line: { color: "FF5C7F" }, objectName: "callout" });
      txt(s, [{ text: `${v}건 `, options: { bold: true } }, { text: `${p}%`, options: {} }], { x: x + 0.05, y: base - h - 0.85, w: bW2 - 0.1, h: 0.55, fontSize: 15, color: S.white, align: "center", valign: "middle" });
    } else {
      txt(s, [{ text: `${v}건 `, options: { bold: true } }, { text: `${p}%`, options: { color: C.accent6 } }], { x: x - 0.1, y: base - h - 0.4, w: bW2 + 0.2, h: 0.32, fontSize: 13, color: S.ink, align: "center" });
    }
  });
  txt(s, "315", { x: 8.4, y: 1.7, w: 4.3, h: 1.0, fontSize: 64, bold: true, color: S.navy, align: "right" });
  txt(s, "건물 4개 영역 · 성능 측정 건수", { x: 8.4, y: 2.75, w: 4.3, h: 0.35, fontSize: 14, color: C.accent6, align: "right" });
  box(s, { x: 8.4, y: 3.45, w: 4.33, h: 3.1, fill: { color: HEX.bg }, line: { color: HEX.bg } });
  txt(s, "시사점", { x: 8.65, y: 3.6, w: 3, h: 0.35, fontSize: 14, bold: true, color: S.blue });
  txt(s, [
    { text: "상위 1개 동(본관)이 측정의 절반 이상 — 점검 동선 · 인력 배치의 기준", options: { bullet: true, breakLine: true } },
    { text: "본관 + 시의회 = 78.1% — 두 영역에 정밀 측정 집중", options: { bullet: true, breakLine: true } },
    { text: "건물별 데이터가 쌓이면 다음 점검의 투입 공수 산정 근거가 됨", options: { bullet: true } }],
    { x: 8.65, y: 4.0, w: 3.9, h: 2.45, fontSize: 13, color: S.ink, paraSpaceAfter: 8 });
  s.addNotes("건물별: 본관 181(57.5%), 시의회 65(20.6%), 별관 58(18.4%), 주차입출구 11(3.5%), 합계 315. 사업장명이 드러나므로 외부 제출 시 고객사 동의 확인 또는 익명화.");

  // =====================================================================
  // I4 개선 로드맵
  s = content("Ⅲ Impact", "IMPACT 4 · 개선 로드맵",
    "점검 데이터를 근거로 4개 방향의 개선을 실행합니다",
    "출처: [제안] kt MOS북부 제안서(26.10.06) 개선 계획 4대 방향 · 제공 가치", "I");
  const road = [
    ["FaSyncAlt", "자산 교체 로드맵", "내용연수 기준 교체 우선순위 · 예산 계획", "설비대장 · 이력", "image-29-1.png"],
    ["FaShieldAlt", "업무 연속성", "단일 장애점 제거, 이중화 검토", "장애 · 부적합 이력", null],
    ["FaLeaf", "그린 IT 전환", "고발열 · 저효율 장비 정비, 전력 · 냉방 효율", "열화상 · 발열 26항목", null],
    ["FaWifi", "체감 품질 개선", "이동통신 · 영상 · 방송 재측정, 지표 관리", "성능 측정 315건", null],
  ];
  for (let i = 0; i < 4; i++) {
    const [ic, h, d, src] = road[i], x = 0.6 + i * 3.06;
    box(s, { x, y: 1.65, w: 2.9, h: 3.6, fill: { color: HEX.white }, line: { color: HEX.line, width: 0.75 }, shadow: shadow() });
    txt(s, `0${i + 1}`, { x: x + 0.25, y: 1.85, w: 1, h: 0.5, fontSize: 26, bold: true, color: S.blue });
    await iconCircle(s, ic, x + 2.0, 1.85, 0.65, HEX.navy);
    txt(s, h, { x: x + 0.25, y: 2.7, w: 2.5, h: 0.4, fontSize: 17, bold: true, color: S.navy });
    txt(s, d, { x: x + 0.25, y: 3.2, w: 2.45, h: 0.95, fontSize: 13, color: S.ink });
    txt(s, "근거 데이터", { x: x + 0.25, y: 4.3, w: 2.4, h: 0.25, fontSize: 10, bold: true, color: C.accent6 });
    txt(s, src, { x: x + 0.25, y: 4.58, w: 2.4, h: 0.35, fontSize: 12.5, bold: true, color: S.blue });
  }
  // value strip
  box(s, { x: 0.6, y: 5.5, w: 12.13, h: 1.25, fill: { color: HEX.navy }, line: { color: HEX.navy } });
  txt(s, "제공 가치", { x: 0.85, y: 5.5, w: 1.4, h: 1.25, fontSize: 15, bold: true, color: S.white, valign: "middle" });
  const vals = [["FaShieldAlt", "안전한 시설 운영"], ["FaChartBar", "운영 효율성 향상"], ["FaLayerGroup", "자산 가치 유지"], ["FaLeaf", "지속 가능한 관리"]];
  for (let i = 0; i < 4; i++) {
    const x = 2.45 + i * 2.55;
    await iconCircle(s, vals[i][0], x, 5.82, 0.6, HEX.blue);
    txt(s, vals[i][1], { x: x + 0.72, y: 5.82, w: 1.8, h: 0.6, fontSize: 14, bold: true, color: S.white, valign: "middle" });
  }
  s.addNotes("개선 계획 4대 방향과 각 방향의 근거 데이터. 제공 가치 4종.");

  // =====================================================================
  // WHY kt MOS북부
  pres.addSection({ title: "Ⅳ 제안사 · 도입" });
  s = content("Ⅳ 제안사 · 도입", "WHY kt MOS북부",
    "2003년부터 쌓은 국가 통신망 운영 경험으로 설비를 관리합니다",
    "출처: [제안] kt MOS북부 제안서(26.10.06) 회사 주요 연혁(2003~2025) 발췌 · 발표 전 최신 연혁과 대조 확인");
  const hist = [["2003", "회사 설립", "2003년 4월 설립"], ["2018", "kt MOS북부 출범", "통합법인 출범 · 평창 동계올림픽 5G 통신망 운영"], ["2019", "재난안전통신망", "국가 재난안전통신망 A·B사업 구축 · 유지보수"], ["2021", "전자파강도 측정", "전자파강도 측정 사업 · 5G_EYE 특허 등록"], ["2023", "노사문화 우수기업", "고용노동부 선정"], ["2025", "유지관리 대행", "건축물 정보통신설비 유지관리 대행서비스 시작"]];
  s.addShape(pres.shapes.LINE, { x: 0.9, y: 2.35, w: 11.5, h: 0, line: { color: HEX.line, width: 2 }, objectName: "timeline" });
  hist.forEach(([y, h, d], i) => {
    const x = 0.6 + i * 2.03, last = i === 5;
    txt(s, y, { x, y: 1.6, w: 1.95, h: 0.45, fontSize: 20, bold: true, align: "center", color: last ? S.blue : S.navy });
    s.addShape(pres.shapes.OVAL, { x: x + 0.86, y: 2.24, w: 0.22, h: 0.22, fill: { color: last ? HEX.blue : HEX.white }, line: { color: last ? HEX.blue : HEX.navy, width: 2 }, objectName: nm("tl-dot") });
    txt(s, h, { x, y: 2.65, w: 1.95, h: 0.35, fontSize: 13.5, bold: true, align: "center", color: S.ink });
    txt(s, d, { x: x + 0.05, y: 3.02, w: 1.85, h: 0.75, fontSize: 11, align: "center", color: C.accent6 });
  });
  const pill = [["FaShieldAlt", "안정적 운영", ["정기 예방 중심 유지보수", "정부 체크리스트 기반 점검", "ICT 인프라 안정성 확보"]], ["FaChartLine", "품질 · 안정성 강화", ["성능 측정 기반 품질 진단", "개선 보완 체계 운영", "서비스 품질 지속 향상"]], ["FaUsers", "전문성 기반 수행", ["병원 · 공공기관 수행 경험", "전문 PM · PL 중심 운영", "보고 · 피드백 체계 제공"]]];
  for (let i = 0; i < 3; i++) {
    const [ic, h, li] = pill[i], x = 0.6 + i * 4.1;
    box(s, { x, y: 4.1, w: 3.85, h: 2.65, fill: { color: HEX.bg }, line: { color: HEX.bg } });
    await iconCircle(s, ic, x + 0.25, 4.3, 0.6, HEX.navy);
    txt(s, h, { x: x + 1.0, y: 4.3, w: 2.7, h: 0.6, fontSize: 17, bold: true, color: S.navy, valign: "middle" });
    txt(s, li.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < 2 } })), { x: x + 0.3, y: 5.1, w: 3.4, h: 1.5, fontSize: 13.5, color: S.ink, paraSpaceAfter: 6 });
  }
  s.addNotes("주요 연혁 발췌와 수행 전략 3개 기둥. 기존 제안서의 '20년 병원·공공기관 경험' 표기는 근거 확인 전이라 '수행 경험'으로 완화함.");

  // =====================================================================
  // 도입 절차 + Next step
  s = content("Ⅳ 제안사 · 도입", "NEXT STEPS",
    "현장 조사로 범위를 확정하면, 계약 후 바로 첫 점검에 들어갑니다",
    "출처: [제안] kt MOS북부 서비스 도입 절차 · 운영 기간 계약일로부터 1년(유지보수 점검 2회 · 성능점검 1회, 성능점검만 별도 계약 가능) · 일정 · 조건은 고객별 협의");
  const intro = [["FaComments", "상담 · 요구 파악", "건물 현황과 요구사항 확인"], ["FaSearch", "현장 조사", "설비 현황 조사, 점검 범위 · 일정 확정"], ["FaFileAlt", "제안 · 견적", "점검 기준 · 범위 반영 맞춤 제안"], ["FaHandshake", "계약 체결", "범위 · 일정 · 조건 협의 후 계약"], ["FaTools", "서비스 수행", "정기 점검 · 결과 보고 · 개선"]];
  for (let i = 0; i < 5; i++) {
    const [ic, h, d] = intro[i], x = 0.6 + i * 2.45, on = i === 1;
    box(s, { x, y: 1.7, w: 2.25, h: 2.7, round: 0.06, fill: { color: on ? HEX.navy : HEX.white }, line: { color: on ? HEX.navy : HEX.line, width: 0.75 }, shadow: shadow() });
    await iconCircle(s, ic, x + 0.8, 1.95, 0.65, on ? HEX.blue : HEX.navy);
    txt(s, `0${i + 1}`, { x, y: 2.72, w: 2.25, h: 0.3, fontSize: 12, bold: true, align: "center", color: on ? C.background2 : S.blue });
    txt(s, h, { x: x + 0.1, y: 3.02, w: 2.05, h: 0.4, fontSize: 15, bold: true, align: "center", color: on ? S.white : S.navy });
    txt(s, d, { x: x + 0.15, y: 3.48, w: 1.95, h: 0.75, fontSize: 12, align: "center", color: on ? S.white : S.ink });
  }
  txt(s, "▲ 다음 단계", { x: 3.05, y: 4.5, w: 2.25, h: 0.3, fontSize: 12, bold: true, align: "center", color: S.red });
  // ask box
  box(s, { x: 0.6, y: 5.05, w: 12.13, h: 1.7, fill: { color: HEX.bg }, line: { color: HEX.bg } });
  txt(s, "요청 사항", { x: 0.9, y: 5.2, w: 3, h: 0.35, fontSize: 15, bold: true, color: S.navy });
  const asks = [["01", "현장 조사 일정 확정", "대상 건물 · 설비 목록 · 도면 공유"], ["02", "점검 범위 선택", "유지보수 + 성능점검 / 성능점검 단독"], ["03", "담당 거점 지정", "사업장 위치 기준 주관 · 지원 본부 확정"]];
  asks.forEach(([n, h, d], i) => {
    const x = 0.9 + i * 3.95;
    txt(s, n, { x, y: 5.65, w: 0.55, h: 0.5, fontSize: 22, bold: true, color: S.blue });
    txt(s, h, { x: x + 0.6, y: 5.63, w: 3.2, h: 0.35, fontSize: 14.5, bold: true, color: S.ink });
    txt(s, d, { x: x + 0.6, y: 6.0, w: 3.2, h: 0.55, fontSize: 12, color: C.accent6 });
  });
  s.addNotes("도입 절차 5단계와 고객 요청 사항 3가지. 의사결정 요청: 현장 조사 일정 확정.");

  // =====================================================================
  // CLOSING
  s = pres.addSlide({ masterName: "COVER", sectionTitle: "Ⅳ 제안사 · 도입" });
  s.addImage({ path: M("image-1-1.png"), x: 0, y: 0, w: 13.333, h: 7.5, objectName: "closing-photo" });
  box(s, { x: 0, y: 0, w: 13.333, h: 7.5, fill: { color: HEX.navy, transparency: 25 }, line: { color: HEX.navy, transparency: 100 } });
  s.addText("THANK YOU", { placeholder: "kicker" });
  s.addText("점검부터 개선까지,\n전국 현장에서 끝까지 책임집니다", { placeholder: "title" });
  s.addText("kt MOS북부 · 사업혁신팀 고객지원파트 · 담당자 연락처 (발표 전 입력)", { placeholder: "body" });
  const end = [["1,383", "연간 법정 점검항목 관리"], ["98.3%", "점검항목 적합률"], ["6", "전국 거점"]];
  end.forEach(([n, l], i) => {
    const x = 0.9 + i * 3.2;
    txt(s, n, { x, y: 5.2, w: 3, h: 0.75, fontSize: 36, bold: true, color: S.white });
    txt(s, l, { x, y: 5.95, w: 3, h: 0.35, fontSize: 13, color: C.background2 });
  });
  s.addImage({ path: LOGO_W, x: 11.2, y: 6.65, w: 1.5, h: 0.323, objectName: "logo-white" });
  s.addNotes("마무리. 담당자 연락처 입력 필요.");

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
