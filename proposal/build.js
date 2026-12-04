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

pres.defineSlideMaster({ title: "WHITE", background: { color: HEX.white }, objects: [] });
const SM = require("./sites_meta.json");
const SITES = require("./sites.json");
// Calendar-style cover / closing (halftone gray, option H)
function calHero(s, kicker, title, body, footer1, footer2) {
  s.addImage({ path: path.join(__dirname, "ht_gray.jpg"), x: 0, y: 0, w: 13.333, h: 7.5, objectName: nm("halftone-bg") });
  s.addImage({ path: LOGO_W, x: 0.8, y: 0.75, w: 1.3, h: 0.28, objectName: nm("logo-white") });
  txt(s, kicker, { x: 6.75, y: 3.7, w: 4.3, h: 0.35, fontSize: 13, bold: true, color: S.white });
  txt(s, title, { x: 6.75, y: 4.08, w: 4.4, h: 1.25, fontSize: 28, bold: true, color: S.white });
  txt(s, body, { x: 6.75, y: 5.4, w: 4.3, h: 0.6, fontSize: 12.5, color: "F0F0F2" });
  s.addShape(pres.shapes.LINE, { x: 11.2, y: 3.8, w: 0, h: 2.15, line: { color: HEX.white, width: 1 }, objectName: nm("divider") });
  txt(s, "27", { x: 11.3, y: 4.3, w: 1.5, h: 1.2, fontSize: 72, bold: true, align: "right", color: S.white });
  s.addShape(pres.shapes.LINE, { x: 0.8, y: 6.3, w: 11.93, h: 0, line: { color: HEX.white, width: 0.75, transparency: 50 }, objectName: nm("footer-rule") });
  txt(s, footer1, { x: 0.8, y: 6.42, w: 11.9, h: 0.32, fontSize: 13, bold: true, color: S.white });
  txt(s, footer2, { x: 0.8, y: 6.8, w: 11.9, h: 0.3, fontSize: 12, color: "FFFFFF" });
}
const NAV = "01 필요성 (법정 의무)      ·      02 해결 방법 (34종 · 1,383항목)      ·      03 기대 효과 (무장애 운영)";
const META = "제안 대상 : [고객사명]     |     제출일 : 2026. 00. 00";
// B-style cover / closing: text left, 본부 map with 수행 사업장 dots right
function mapHero(s, kicker, title, body, statsArr, tsize) {
  s.addShape(pres.shapes.OVAL, { x: 8.15, y: 0.75, w: 4.9, h: 4.9, fill: { color: HEX.bg }, line: { color: HEX.bg }, objectName: nm("map-bg") });
  const mh = 5.9, mw = mh * SM.cover;
  s.addImage({ path: path.join(__dirname, "cover_sites.png"), x: 8.45, y: 0.55, w: mw, h: mh, objectName: nm("cover-map") });
  [["강북본부", HEX.navy], ["강남본부", HEX.blue], ["서부본부", HEX.teal], ["강원본부", HEX.purple]].forEach(([n, c], i) => {
    const x = 8.0 + i * 1.3, y = 6.6;
    s.addShape(pres.shapes.OVAL, { x, y: y + 0.07, w: 0.18, h: 0.18, fill: { color: c }, line: { color: c }, objectName: nm("legend-dot") });
    txt(s, n, { x: x + 0.25, y, w: 1.05, h: 0.32, fontSize: 12, bold: true, valign: "middle" });
  });
  box(s, { x: 11.05, y: 5.75, w: 1.95, h: 0.4, round: 0.2, fill: { color: HEX.white }, line: { color: HEX.line, width: 0.75 } });
  s.addShape(pres.shapes.OVAL, { x: 11.2, y: 5.86, w: 0.18, h: 0.18, fill: { color: HEX.red }, line: { color: HEX.white, width: 1.5 }, objectName: nm("site-dot") });
  txt(s, [{ text: "수행 사업장 ", options: { color: S.ink } }, { text: SITES.length + "곳", options: { color: S.red } }], { x: 11.45, y: 5.75, w: 1.5, h: 0.4, fontSize: 12, bold: true, valign: "middle" });
  txt(s, kicker, { x: 0.8, y: 1.55, w: 6.5, h: 0.4, fontSize: 16, bold: true, color: S.blue });
  txt(s, title, { x: 0.8, y: 2.0, w: 7.0, h: 1.9, fontSize: tsize || 36, bold: true, color: S.navy });
  txt(s, body, { x: 0.8, y: 4.1, w: 6.3, h: 0.75, fontSize: 15, color: C.accent6 });
  box(s, { x: 0.8, y: 5.2, w: 6.3, h: 0.95, fill: { color: HEX.navy }, line: { color: HEX.navy } });
  statsArr.forEach(([n, l], i) => { const x = 0.95 + i * 2.1; txt(s, n, { x, y: 5.27, w: 1.9, h: 0.45, fontSize: 20, bold: true, color: S.white }); txt(s, l, { x, y: 5.72, w: 1.95, h: 0.3, fontSize: 10.5, color: "C8D2E8" }); });
  s.addImage({ path: LOGO, x: 0.8, y: 6.75, w: 1.3, h: 0.28, objectName: nm("logo") });
}
const HERO_STATS = [["50곳", "전국 수행 사업장"], ["98.3%", "점검 기준 통과율"], ["4개 본부", "전국 담당"]];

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
  const items = [["P", "필요성"], ["S", "해결 방법"], ["I", "기대 효과"]];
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
// source tag pill e.g. [법령]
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
  let s = pres.addSlide({ masterName: "WHITE", sectionTitle: "표지 · 요약" });
  calHero(s, "kt MOS북부 제안서", "건축물 정보통신설비\n유지관리 · 성능점검", "법으로 정해진 건물 통신설비 점검,\n처음부터 끝까지 kt MOS북부가 맡겠습니다", NAV, META);
  s.addNotes("표지(달력 스타일). 27 = 2027년 운영 제안. 하단의 [고객사명]과 제출일을 발표 전 입력하세요. 34종 · 1,383항목 = 법정 점검 설비 34종, 연간 점검 항목(유지보수 508×2회 + 성능점검 367×1회). 이 제안서는 Problem → Solution → Impact 로직 트리 구조로 구성됩니다.");

  // =====================================================================
  // 2 한눈에 보기 — hub & spoke circles (design ref: centre circle + 5 number circles)
  s = content("표지 · 요약", "한눈에 보기",
    "법으로 정한 점검을 빠짐없이, 검증된 품질로, 전국 어디서나 대신 해드립니다",
    "출처: [법령] 과기정통부 정보통신설비 유지보수·관리 기준 · [실적] 종합평가보고서(대상 건물 1개 동) · [자사] kt MOS북부 제안서(26.10.06)");
  {
    const YEL = "F2B705", GL = "C9D0DC", hubX = 2.2, hubY = 4.2;
    const CAT = { "필요성": HEX.bad, "해결 방법": HEX.blue, "기대 효과": HEX.ok };
    // [cx, cy, d, fill, num, small, cat, title, desc, src, labelSide, lineY, elbowX]
    const N = [
      [5.6, 2.35, 1.25, null, "34종", "법정 점검 설비", "필요성", "법으로 정한 점검", "통신설비 34종, 매년 1,383개 항목을 꼭 점검해야 합니다", "법령", "L", 3.95, 5.6],
      [7.0, 3.1, 1.25, null, "11건", "보완 필요", "필요성", "숨은 문제", "관리가 잘 된 S 등급 건물에서도 보완할 곳 11건이 나왔습니다", "실적", "R", 4.05, 6.1],
      [8.45, 4.2, 1.45, HEX.teal, "4개", "전국 본부", "해결 방법", "전국 어디서나 직접 관리", "4개 본부가 가까운 곳은 상시로, 먼 곳은 인력을 보내 점검합니다", "자사", "R", 4.2, null],
      [7.0, 5.3, 1.25, null, "58개", "추가 예방 점검", "해결 방법", "법정 항목 + 고장 예방", "법정 항목에 고장 예방 항목 58개를 더해 6단계 절차로 점검합니다", "자사", "R", 4.35, 6.1],
      [5.6, 5.95, 1.45, YEL, "98.3%", "기준 통과율", "기대 효과", "검증된 품질", "실제 점검한 658개 항목 중 647개가 기준을 통과했습니다", "실적", "L", 4.45, 5.6],
    ];
    // connectors first (hub hides their start)
    N.forEach(([cx, cy, d, f, , , , , , , side, ly, ex]) => {
      const col = f || GL, wd = f ? 2 : 1.5, r = d / 2;
      if (ex === null) { s.addShape(pres.shapes.LINE, { x: 3.0, y: ly, w: cx - r - 3.0, h: 0, line: { color: col, width: wd }, objectName: nm("spoke") }); return; }
      s.addShape(pres.shapes.LINE, { x: 3.0, y: ly, w: ex - 3.0, h: 0, line: { color: col, width: wd }, objectName: nm("spoke") });
      if (ex === cx) { // vertical straight into circle top/bottom
        const yEnd = cy < ly ? cy + r : cy - r;
        s.addShape(pres.shapes.LINE, { x: ex, y: Math.min(ly, yEnd), w: 0, h: Math.abs(yEnd - ly), line: { color: col, width: wd }, objectName: nm("spoke") });
      } else { // vertical then horizontal into circle side
        s.addShape(pres.shapes.LINE, { x: ex, y: Math.min(ly, cy), w: 0, h: Math.abs(cy - ly), line: { color: col, width: wd }, objectName: nm("spoke") });
        s.addShape(pres.shapes.LINE, { x: ex, y: cy, w: cx - r - ex, h: 0, line: { color: col, width: wd }, objectName: nm("spoke") });
      }
    });
    // hub
    s.addShape(pres.shapes.OVAL, { x: hubX - 1.0, y: hubY - 1.0, w: 2.0, h: 2.0, fill: { color: HEX.white }, line: { color: HEX.teal, width: 1.5 }, shadow: shadow(), objectName: "hub" });
    await iconCircle(s, "FaBuilding", hubX - 0.42, hubY - 0.62, 0.84, HEX.navy);
    txt(s, "고객님 건물", { x: hubX - 0.9, y: hubY + 0.3, w: 1.8, h: 0.3, fontSize: 12.5, bold: true, align: "center", color: S.navy });
    // number circles + labels
    N.forEach(([cx, cy, d, f, num, small, cat, title, desc, src, side]) => {
      const r = d / 2;
      if (f) s.addShape(pres.shapes.OVAL, { x: cx - r - 0.1, y: cy - r - 0.1, w: d + 0.2, h: d + 0.2, fill: { color: HEX.white }, line: { color: f, width: 1.25, transparency: 40 }, objectName: nm("halo") });
      s.addShape(pres.shapes.OVAL, { x: cx - r, y: cy - r, w: d, h: d, fill: { color: f || HEX.white }, line: { color: f || GL, width: f ? 0 : 1.5 }, shadow: shadow(), objectName: nm("num-circle") });
      txt(s, small, { x: cx - r, y: cy - 0.36, w: d, h: 0.24, fontSize: 9, align: "center", color: f ? S.white : C.accent6 });
      txt(s, num, { x: cx - r, y: cy - 0.12, w: d, h: 0.45, fontSize: num.length > 4 ? 20 : 22, bold: true, align: "center", color: f ? S.white : S.navy });
      const L = side === "L", lx = L ? 0.6 : cx + r + 0.3, lw = L ? (cx - r - 0.3 - 0.6) : (12.73 - (cx + r + 0.3)), al = L ? "right" : "left", ly = num === "11건" ? 1.75 : num === "58개" ? 5.12 : cy - 0.55;
      const cw = 0.16 + cat.length * 0.13;
      box(s, { x: L ? lx + lw - cw : lx, y: ly, w: cw, h: 0.26, round: 0.13, fill: { color: CAT[cat] }, line: { color: CAT[cat] } });
      txt(s, cat, { x: L ? lx + lw - cw : lx, y: ly, w: cw, h: 0.26, fontSize: 9.5, bold: true, align: "center", valign: "middle", color: S.white });
      txt(s, title, { x: lx, y: ly + 0.32, w: lw, h: 0.34, fontSize: 15, bold: true, align: al, color: S.navy });
      txt(s, [{ text: desc + "  " }, { text: `[${src}]`, options: { color: C.accent6, fontSize: 10 } }], { x: lx, y: ly + 0.68, w: lw, h: 0.55, fontSize: 12, align: al, color: S.ink });
    });
  }
  s.addNotes("핵심 메시지: 법적으로 반드시 해야 하는 점검(34종 · 연 1,383항목)을, 숨은 문제(11건)까지 찾아내는 방식(4개 본부 · 추가 58개 항목 · 6단계)으로, 검증된 품질(98.3%)로 해드립니다. 원 색: 청록 = 해결 방법 핵심, 노랑 = 기대 효과 핵심. 라벨 색 칩: 빨강 필요성 / 파랑 해결 방법 / 초록 기대 효과. 연 1,383항목 = 유지보수 508항목 × 반기 2회 + 성능점검 367항목 × 연 1회 (산출값).");

  // =====================================================================
  // 3 왜 전문 업체 — bicycle with ring-gauge wheels (design ref)
  s = content("표지 · 요약", "왜 전문 업체에 맡겨야 할까요",
    "세 가지 질문에 모두 '예'라면, 전문 업체에 맡기는 것이 가장 효율적입니다",
    "출처: [법령] 과기정통부 고시 · [실적] 종합평가보고서(대상 건물 1개 동) · [자사] kt MOS북부 제안서(26.10.06) · 연 1,383항목은 508×2 + 367×1 산출값");
  {
    const YEL = "F2B705", TRACK = "ECEFF3";
    // rider body (FaBiking without wheels / head), 640x512 viewBox
    const body = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 512" width="1280" height="1024"><path fill="#E4E8EE" d="M396 217a31.9 31.9 0 0 0 20 7h64a32 32 0 0 0 0-64h-52.78L356 103a31.94 31.94 0 0 0-40.81.68l-112 96a32 32 0 0 0 3.08 50.92L288 305.12V416a32 32 0 0 0 64 0V288a32 32 0 0 0-14.25-26.62l-41.36-27.57 58.25-49.92z"/></svg>';
    const png = await sharp(Buffer.from(body)).png().toBuffer();
    const X0 = 4.35, Y0 = 2.7, k = 0.0075; // inches per viewBox unit
    const at = (u, v) => [X0 + u * k, Y0 + v * k];
    s.addImage({ data: "image/png;base64," + png.toString("base64"), x: X0, y: Y0, w: 640 * k, h: 512 * k, objectName: "rider" });
    const ring = (u, v, ru, val, col, hole, name) => {
      const [cx, cy] = at(u, v), d = 2 * ru * k;
      s.addChart(pres.charts.DOUGHNUT, [{ name, labels: ["값", "나머지"], values: [val, Math.max(0.0001, 100 - val)] }], {
        x: cx - d / 2, y: cy - d / 2, w: d, h: d, holeSize: hole, showLegend: false, showValue: false, showPercent: false, showLabel: false,
        chartColors: [col, TRACK], dataBorder: { pt: 0, color: "FFFFFF" }, firstSliceAng: 0, objectName: nm("wheel-ring"),
      });
      return [cx, cy, d / 2];
    };
    const rear = ring(128, 384, 128, 100, HEX.teal, 72, "Q1");
    const front = ring(512, 384, 128, 100, YEL, 72, "Q2");
    const head = ring(400, 48, 52, 98.3, HEX.navy, 55, "Q3");
    // root question (top-left)
    txt(s, "건물 통신설비 관리,\n왜 전문 업체에 맡겨야 할까요?", { x: 0.6, y: 1.7, w: 3.9, h: 0.8, fontSize: 17, bold: true, color: S.navy });
    txt(s, "두 바퀴(법적 의무 · 전문성)가 있어야 굴러가고, 머리(검증된 업체)가 방향을 잡아야 끝까지 갑니다", { x: 0.6, y: 2.6, w: 3.6, h: 0.8, fontSize: 12, color: C.accent6 });
    // labels
    const lab = (x, y, w, al, big, bigCol, q, a, desc, src) => {
      txt(s, big, { x, y, w, h: 0.62, fontSize: 32, bold: true, align: al, color: bigCol });
      txt(s, q, { x, y: y + 0.66, w, h: 0.3, fontSize: 12.5, align: al, color: C.accent6 });
      txt(s, a, { x, y: y + 0.96, w, h: 0.36, fontSize: 16, bold: true, align: al, color: S.navy });
      txt(s, [{ text: desc + "  " }, { text: `[${src}]`, options: { color: C.accent6, fontSize: 10 } }], { x, y: y + 1.34, w, h: 0.62, fontSize: 12, align: al, color: S.ink });
    };
    const arrow = (x1, y1, x2, y2) => s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipH: x2 < x1, flipV: y2 < y1, line: { color: "8A8F99", width: 1, dashType: "dash", endArrowType: "triangle" }, objectName: nm("pointer") });
    // Q3 head — top right
    lab(8.75, 1.62, 3.98, "left", "98.3%", S.navy, "Q3. 누구에게 맡길까요?", "검증된 kt MOS북부", "실제 점검 항목 98.3% 기준 통과 · 종합평가 S 등급 · 2003년부터 통신 관리", "실적");
    arrow(8.65, 2.0, head[0] + head[2] + 0.08, head[1]);
    // Q2 front wheel — right
    lab(9.6, 4.15, 3.13, "left", "6개 분야", "D49E00", "Q2. 직접 하기 어렵나요?", "예, 전문성이 필요합니다", "보완할 곳이 6개 분야 모두에 숨어 있고, 측정만 315건 · 장비 12종 필요", "실적");
    arrow(9.5, 4.5, front[0] + front[2] * 0.75, front[1] - front[2] * 0.75);
    // Q1 rear wheel — left
    lab(0.6, 4.15, 3.25, "right", "100%", S.teal !== undefined ? HEX.teal : HEX.teal, "Q1. 꼭 해야 하나요?", "예, 법적 의무입니다", "통신설비 34종 모두 법정 점검 대상 · 매년 1,383개 항목", "법령");
    arrow(3.95, 4.5, rear[0] - rear[2] * 0.75, rear[1] - rear[2] * 0.75);
  }
  s.addNotes("자전거 비유: 뒷바퀴 = Q1 법적 의무(34종 모두 법정 점검 대상 → 100%), 앞바퀴 = Q2 전문성(보완 필요 사항이 6개 분야 모두에서 발견 → 6/6), 머리 = Q3 검증된 업체(점검 항목 98.3% 기준 통과). 세 질문 모두 '예'이면 전문 업체 위탁이 합리적이라는 로직 트리(MECE: 의무 여부 / 자체 수행 난이도 / 수행자 역량).");

  // =====================================================================
  // DIVIDER P
  pres.addSection({ title: "Ⅰ 필요성" });
  s = pres.addSlide({ masterName: "DIVIDER", sectionTitle: "Ⅰ 필요성" });
  s.addImage({ path: M("image-3-1.png"), x: 0, y: 0, w: 13.333, h: 7.5, objectName: "divider-photo" });
  s.addText("01", { placeholder: "num" });
  s.addText("필요성", { placeholder: "eng" });
  s.addText("왜 점검해야 할까요", { placeholder: "title" });
  s.addText([
    { text: "법으로 정해진 점검 — 매년 1,383개 항목", options: { bullet: true, breakLine: true } },
    { text: "눈에 안 보이는 문제 — 모든 설비에 조금씩", options: { bullet: true, breakLine: true } },
    { text: "직접 하기 어려움 — 장비 · 인력 · 보고", options: { bullet: true } }], { placeholder: "body", paraSpaceAfter: 8 });

  // =====================================================================
  // P1 법정 의무량 — triangle peak chart (design ref) + equation + implications
  s = content("Ⅰ 필요성", "필요성 ① 법으로 정해진 점검",
    "건물 한 동마다 통신설비 34종을 매년 1,383개 항목 점검해야 합니다",
    "출처: [법령] 과기정통부 「정보통신설비의 유지보수·관리 기준」 · 설비 구성은 kt MOS북부 제안서(26.10.06) · 실제 적용 항목은 건물 설비와 계약 범위에 따라 확정", "P");
  {
    const YEL = "F2B705", base = 6.3, top = 2.3, sc = (top - base) / -25; // inch per 종
    txt(s, "법정 점검 설비 34종 구성", { x: 0.6, y: 1.62, w: 4, h: 0.32, fontSize: 13, bold: true, color: S.navy });
    for (let v = 0; v <= 25; v += 5) {
      const y = base - v * sc;
      s.addShape(pres.shapes.LINE, { x: 0.95, y, w: 5.45, h: 0, line: { color: v ? "E6E9EF" : HEX.line, width: v ? 0.5 : 1 }, objectName: nm("grid") });
      txt(s, String(v), { x: 0.55, y: y - 0.11, w: 0.32, h: 0.22, fontSize: 8.5, align: "right", color: C.accent6 });
    }
    // [label, value, color, baseX, baseW, callout {x,y} , below]
    const PK = [["정보 설비", 23, HEX.navy, 1.05, 2.0], ["통신 설비", 8, HEX.teal, 2.45, 1.6], ["기타 설비", 2, YEL, 3.65, 1.3], ["방송 설비", 1, HEX.slate, 4.65, 1.15]];
    PK.forEach(([n, v, c, bx, bw]) => {
      const h = v * sc;
      s.addShape(pres.shapes.ISOSCELES_TRIANGLE, { x: bx, y: base - h, w: bw, h, fill: { color: c }, line: { color: HEX.white, width: 0.75 }, shadow: { type: "outer", color: "1A1F2E", blur: 6, offset: 3, angle: 0, opacity: 0.18 }, objectName: nm("peak") });
    });
    const call = (x, y, w, t, c, px, py) => {
      if (py !== undefined) s.addShape(pres.shapes.LINE, { x: px, y: Math.min(py, y + 0.34), w: 0, h: Math.abs(py - (y + 0.34)), line: { color: c, width: 1 }, objectName: nm("leader") });
      txt(s, t, { x, y, w, h: 0.34, fontSize: 11, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: c } });
    };
    call(1.35, 1.98, 1.4, "정보 23종 · 68%", HEX.navy, 2.05, base - 23 * sc);
    call(2.55, 4.2, 1.4, "통신 8종 · 24%", HEX.teal, 3.25, base - 8 * sc);
    call(3.6, 3.55, 1.4, "기타 2종 · 6%", "D49E00", 4.3, base - 2 * sc);
    call(4.55, 2.9, 1.4, "방송 1종 · 3%", HEX.slate, 5.22, base - 1 * sc);
    // equation strip
    const ex = 6.95, eq = [["508", "상태 점검 항목", "× 1년 2번", HEX.navy], ["367", "성능 측정 항목", "× 1년 1번", HEX.blue], ["1,383", "1년 점검 항목", "건물 1개 동", HEX.bad]];
    eq.forEach(([n, l, m, c], i) => {
      const x = ex + i * 2.0, last = i === 2;
      box(s, { x, y: 1.65, w: 1.72, h: 1.45, round: 0.08, fill: { color: last ? c : HEX.white }, line: { color: last ? c : HEX.line, width: 1 }, shadow: shadow() });
      txt(s, n, { x, y: 1.75, w: 1.72, h: 0.55, fontSize: last ? 28 : 30, bold: true, align: "center", color: last ? S.white : (i ? S.blue : S.navy) });
      txt(s, l, { x, y: 2.33, w: 1.72, h: 0.3, fontSize: 11.5, bold: true, align: "center", color: last ? S.white : S.ink });
      txt(s, m, { x, y: 2.65, w: 1.72, h: 0.28, fontSize: 11, align: "center", color: last ? S.white : C.accent6 });
      if (i < 2) txt(s, i ? "=" : "+", { x: x + 1.72, y: 2.1, w: 0.28, h: 0.5, fontSize: 22, bold: true, align: "center", color: C.accent6 });
    });
    // implications (CONTENTS list style)
    const imp = [
      ["FaCalendarAlt", "시기 관리", "6개월 · 1년 주기를 한 번이라도 놓치면 법정 점검을 못 한 상태가 됩니다", "점검 일정을 꼼꼼히 챙겨야 합니다"],
      ["FaListOl", "기록 관리", "1,383개 항목의 결과를 설비별로 기록하고 보관해야 합니다", "체계적인 기록 도구가 필요합니다"],
      ["FaLayerGroup", "전문 지식", "정보 · 통신 · 방송 · 기타 설비마다 필요한 지식이 다릅니다", "분야별 전문 인력이 필요합니다"],
    ];
    for (let i = 0; i < 3; i++) {
      const [ic, h, b, so] = imp[i], y = 3.42 + i * 1.12;
      await iconCircle(s, ic, ex, y + 0.05, 0.5, HEX.navy);
      txt(s, h, { x: ex + 0.68, y, w: 2.0, h: 0.34, fontSize: 15, bold: true, color: S.navy });
      txt(s, "→ " + so, { x: ex + 2.3, y: y + 0.02, w: 3.5, h: 0.3, fontSize: 12, bold: true, color: S.bad, align: "right" });
      txt(s, b, { x: ex + 0.68, y: y + 0.38, w: 5.1, h: 0.55, fontSize: 12, color: S.ink });
      if (i < 2) s.addShape(pres.shapes.LINE, { x: ex, y: y + 1.0, w: 5.78, h: 0, line: { color: HEX.line, width: 0.5 }, objectName: nm("sep") });
    }
  }
  s.addNotes("봉우리 높이 = 설비 종류 수(정보 23 · 통신 8 · 기타 2 · 방송 1 = 34종, 비율은 반올림). 연 1,383항목 = 508×2 + 367×1 (산출). 고시 기준 항목 수이며 실제 적용 항목은 건물에 있는 설비만 해당, 현장 조사 후 계약으로 확정. 질문 대비: 성능점검만 별도 계약도 가능.");

  // =====================================================================
  // P2 숨은 문제 — wave line + magnifier (reference design)
  s = content("Ⅰ 필요성", "필요성 ② 눈에 안 보이는 문제",
    "문제는 특정 설비가 아니라 모든 설비에 조금씩 숨어 있습니다",
    "출처: [실적] 종합평가보고서 — 설비군별 부적합률 상위 6개 · 평균 2.5%는 6개 설비 단순 평균(2.48%) 반올림 · 색상은 자사 관리 기준(2.5% 이상 높음, 미만 보통)", "P");
  {
    // absolute-coordinate smooth path helper
    const path2 = (pts, line, name) => {
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(Math.max(...xs) - x0, 0.01), h = Math.max(Math.max(...ys) - y0, 0.01);
      const P = [{ x: pts[0][0] - x0, y: pts[0][1] - y0 }];
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = (bx - ax) * 0.45;
        P.push({ x: bx - x0, y: by - y0, curve: { type: "cubic", x1: ax + dx - x0, y1: ay - y0, x2: bx - dx - x0, y2: by - y0 } });
      }
      s.addShape(pres.shapes.CUSTOM_GEOMETRY, { x: x0, y: y0, w, h, points: P, fill: { color: HEX.white, transparency: 100 }, line, objectName: nm(name) });
    };
    const WAVE = "00AEEF";
    const data = [["네트워크", 2.0], ["단자함", 2.8], ["영상정보", 2.1], ["케이블", 2.9], ["방송음향", 2.4], ["배관", 2.7]];
    const vy = (v) => 3.7 - (v - 1.8) * 1.45;
    const X = (i) => 1.25 + i * 1.95;
    const pts = [[0.6, vy(1.75)], ...data.map(([, v], i) => [X(i), vy(v)]), [12.4, vy(2.45)]];
    // threshold
    s.addShape(pres.shapes.LINE, { x: 0.6, y: vy(2.5), w: 11.8, h: 0, line: { color: HEX.mute, width: 0.75, dashType: "dash" }, objectName: "threshold" });
    txt(s, "주의 기준 2.5%", { x: 0.6, y: vy(2.5) - 0.3, w: 1.4, h: 0.26, fontSize: 10, align: "left", color: C.accent6 });
    path2(pts, { color: WAVE, width: 3 }, "wave");
    data.forEach(([n, v], i) => {
      const x = X(i), y = vy(v), hi = v >= 2.5, peak = i % 2 === 1;
      const col = hi ? HEX.bad : HEX.warn;
      s.addShape(pres.shapes.OVAL, { x: x - 0.08, y: y - 0.08, w: 0.16, h: 0.16, fill: { color: col }, line: { color: HEX.white, width: 1.5 }, objectName: nm("pt") });
      const focus = i === 3, ly = focus ? y + 0.05 : (peak ? y - 0.62 : y + 0.14), lx = focus ? x - 1.85 : x - 0.6;
      txt(s, `${v.toFixed(1)}%`, { x: lx, y: ly, w: 1.2, h: 0.3, fontSize: i === 3 ? 17 : 14, bold: true, align: "center", color: hi ? S.bad : S.warn });
      txt(s, n, { x: lx, y: ly + 0.3, w: 1.2, h: 0.24, fontSize: 10.5, align: "center", color: C.accent6 });
    });
    // highlight A on 케이블
    const hx = X(3), hy = vy(2.9);
    s.addShape(pres.shapes.OVAL, { x: hx - 0.5, y: hy - 0.45, w: 1.0, h: 1.0, fill: { color: WAVE, transparency: 92 }, line: { color: WAVE, width: 1.5, dashType: "dash" }, objectName: "focus-ring" });
    s.addShape(pres.shapes.OVAL, { x: hx - 0.13, y: hy - 0.62, w: 0.26, h: 0.26, fill: { color: WAVE }, line: { color: HEX.white, width: 1 }, objectName: "focus-badge" });
    txt(s, "A", { x: hx - 0.13, y: hy - 0.62, w: 0.26, h: 0.26, fontSize: 10, bold: true, align: "center", valign: "middle", color: S.white });
    // magnifier
    const mx = 10.75, my = 5.45, mr = 1.2;
    path2([[hx + 0.15, hy + 0.58], [8.9, 4.35], [mx - 0.25, my - mr - 0.02]], { color: WAVE, width: 1.5, dashType: "dash", endArrowType: "triangle" }, "zoom-arrow");
    s.addShape(pres.shapes.OVAL, { x: mx - mr, y: my - mr, w: 2 * mr, h: 2 * mr, fill: { color: HEX.white }, line: { color: WAVE, width: 2.5 }, objectName: "magnifier" });
    path2([[9.65, 5.12], [10.7, 4.78], [11.6, 4.62]], { color: "FF7A85", width: 2, dashType: "dash" }, "zoom-max");
    path2([[9.62, 5.85], [10.75, 5.1], [11.88, 5.78]], { color: WAVE, width: 6 }, "zoom-avg");
    path2([[9.85, 6.2], [10.75, 5.82], [11.9, 5.25]], { color: HEX.navy, width: 2, dashType: "dash" }, "zoom-min");
    txt(s, [{ text: "최고 2.9% ", options: { bold: true } }, { text: "케이블", options: {} }], { x: 11.5, y: 4.22, w: 1.75, h: 0.28, fontSize: 11.5, color: S.bad });
    txt(s, "평균 2.5%", { x: 12.0, y: 5.6, w: 1.25, h: 0.36, fontSize: 15, bold: true, color: S.blue });
    txt(s, [{ text: "최저 2.0% ", options: { bold: true } }, { text: "네트워크", options: {} }], { x: 7.75, y: 6.3, w: 1.95, h: 0.28, fontSize: 11.5, align: "right", color: S.navy });
    // text block (CONTENTS A style)
    txt(s, "차이는 0.9%p뿐입니다", { x: 2.2, y: 4.35, w: 6.6, h: 0.45, fontSize: 22, bold: true, align: "right", color: S.blue });
    txt(s, [
      { text: "가장 높은 케이블(2.9%)과 가장 낮은 네트워크(2.0%)가 거의 같은 수준입니다.", options: { breakLine: true } },
      { text: "일부 설비만 골라 점검하면 나머지 설비의 문제를 놓치게 됩니다.", options: { breakLine: true } },
      { text: "관리가 잘 된 S 등급 건물에서도 보완할 곳이 11건 나왔습니다.", options: { breakLine: true } },
      { text: "그래서 34종 전부를 장비로 측정해 점검해야 합니다.", options: { bold: true, color: S.navy } }],
      { x: 1.6, y: 4.9, w: 7.2, h: 1.6, fontSize: 13, align: "right", color: C.accent6, paraSpaceAfter: 5 });
    // legend
    [["높음 (2.5% 이상)", HEX.bad], ["보통 (2.0~2.5%)", HEX.warn]].forEach(([l, c], i) => {
      s.addShape(pres.shapes.OVAL, { x: 0.6 + i * 2.1, y: 6.58, w: 0.16, h: 0.16, fill: { color: c }, line: { color: c }, objectName: nm("legend") });
      txt(s, l, { x: 0.82 + i * 2.1, y: 6.52, w: 1.9, h: 0.28, fontSize: 10.5, valign: "middle", color: S.ink });
    });
  }
  s.addNotes("설비군별 부적합률 상위 6개: 케이블 2.9, 단자함 2.8, 배관 2.7, 방송음향 2.4, 영상정보 2.1, 네트워크 2.0 (%). 선 그래프는 시각화를 위해 높고 낮은 값을 번갈아 배치한 것으로 시간 순서가 아님. 확대 원은 최고(케이블 2.9%) · 평균(2.48%) · 최저(네트워크 2.0%)가 좁은 범위 안에 있음을 보여줌. 2.5% 기준선은 내부 관리 등급이며 법정 기준이 아님.");

  // =====================================================================
  // P3 직접 하기 어려운 이유 — three phone mockups (design ref)
  s = content("Ⅰ 필요성", "필요성 ③ 직접 하기 어려운 이유",
    "직접 관리하면 담당자 · 점검 품질 · 전문성이 모두 부족해지기 쉽습니다",
    "출처: [자사] kt MOS북부 제안서(26.10.06) 세부 전략 · 계측장비 수량과 교정 주기는 kt MOS북부 보유 현황 기준", "P");
  {
    const PH = [
      ["FaUserSlash", "담당자", "어떤 설비가 어디 있는지 모르고, 맡을 사람이 없습니다", "34종 설비\n4개 분야", "고장 대응이 늦고 법정 점검을 놓칩니다", false, 1.9],
      ["FaClipboardCheck", "품질", "성능을 정기적으로 측정하지 않아 개선이 안 됩니다", "건물 한 동\n측정 315건", "문제가 오래 방치됩니다 (11건 사례)", true, 1.9],
      ["FaUserTie", "전문성", "전문 인력이 부족하고, 결과를 정리할 방법이 없습니다", "측정 장비 12종\n매년 교정", "점검 결과를 예산 · 교체 계획에 쓸 수 없습니다", false, 1.62],
    ];
    const W = 2.35, H = 4.85;
    for (let i = 0; i < 3; i++) {
      const [ic, n, a, b, c, dark, y] = PH[i], x = 0.6 + i * 2.6;
      const scr = dark ? "2F3542" : "EEF1F6", tc = dark ? S.white : S.ink, mc = dark ? "AEB6C6" : C.accent6, lc = dark ? "4A5265" : HEX.line;
      // side buttons
      box(s, { x: x - 0.04, y: y + 1.0, w: 0.06, h: 0.45, fill: { color: "1E2229" }, line: { color: "1E2229" } });
      box(s, { x: x + W - 0.02, y: y + 1.2, w: 0.06, h: 0.7, fill: { color: "1E2229" }, line: { color: "1E2229" } });
      box(s, { x, y, w: W, h: H, round: 0.3, fill: { color: "2B2F38" }, line: { color: "1E2229", width: 1 }, shadow: { type: "outer", color: "1A1F2E", blur: 12, offset: 5, angle: 90, opacity: 0.25 } });
      box(s, { x: x + 0.1, y: y + 0.1, w: W - 0.2, h: H - 0.2, round: 0.22, fill: { color: scr }, line: { color: scr } });
      box(s, { x: x + W / 2 - 0.38, y: y + 0.1, w: 0.76, h: 0.17, round: 0.08, fill: { color: "2B2F38" }, line: { color: "2B2F38" } });
      const sx = x + 0.25, sw = W - 0.5, y0 = y + 0.42;
      await iconCircle(s, ic, sx, y0, 0.44, dark ? HEX.red : HEX.bad);
      txt(s, n, { x: sx + 0.55, y: y0, w: sw - 0.55, h: 0.44, fontSize: 17, bold: true, valign: "middle", color: dark ? S.white : S.navy });
      const blk = [["지금 겪는 어려움", a, 11, false, tc, 0.62], ["수치로 보면", b, 13, true, dark ? "7FC3F0" : S.blue, 1.75], ["그대로 두면", c, 11, true, dark ? "FF8A94" : S.bad, 2.82]];
      blk.forEach(([lab, t, fs, bd, col, dy], j) => {
        if (j) s.addShape(pres.shapes.LINE, { x: sx, y: y0 + dy - 0.1, w: sw, h: 0, line: { color: lc, width: 0.75 }, objectName: nm("phone-sep") });
        txt(s, lab, { x: sx, y: y0 + dy, w: sw, h: 0.24, fontSize: 9.5, bold: true, color: mc });
        txt(s, t, { x: sx, y: y0 + dy + 0.28, w: sw, h: 0.72, fontSize: fs, bold: bd, color: col });
      });
    }
    // right panel — what changes
    const px = 8.55, pw = 4.18;
    txt(s, "kt MOS북부가 바꾸는 점", { x: px, y: 1.9, w: pw, h: 0.46, fontSize: 14, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: HEX.teal } });
    const tb = [["담당자", "전담팀이 맡습니다", "설비를 전부 조사해 목록을 만들고 전담팀이 책임집니다"], ["품질", "정기적으로 측정합니다", "정기적으로 측정하고 고칠 곳을 찾아 개선합니다"], ["전문성", "보고서로 정리해 드립니다", "한눈에 보는 종합 보고서를 드리고, 3D 설비 지도로 확장합니다"]];
    tb.forEach(([k, h, d], i) => {
      const y = 2.6 + i * 1.18;
      txt(s, [{ text: k + "  ", options: { color: S.teal !== undefined ? HEX.teal : HEX.teal } }, { text: h, options: { color: S.navy } }], { x: px, y, w: pw, h: 0.36, fontSize: 15, bold: true, align: "center" });
      txt(s, d, { x: px + 0.15, y: y + 0.4, w: pw - 0.3, h: 0.55, fontSize: 12, align: "center", color: S.ink });
      if (i < 2) s.addShape(pres.shapes.LINE, { x: px, y: y + 1.05, w: pw, h: 0, line: { color: HEX.line, width: 0.75 }, objectName: nm("tb-sep") });
    });
    txt(s, "자세한 방법은 Ⅱ 해결 방법에서 설명합니다", { x: 9.0, y: 6.3, w: 3.3, h: 0.36, fontSize: 11, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: HEX.blue } });
  }
  s.addNotes("세 화면 = 세 영역(담당자 = 누가, 품질 = 무엇을 얼마나, 전문성 = 어떻게)으로 상호배타 · 전체포괄. 화면마다 지금 겪는 어려움 → 수치 → 그대로 두면 순서. 오른쪽 '바꾸는 점'은 다음 해결 방법 장과 1:1 대응.");

  // =====================================================================
  // DIVIDER S
  pres.addSection({ title: "Ⅱ 해결 방법" });
  s = pres.addSlide({ masterName: "DIVIDER", sectionTitle: "Ⅱ 해결 방법" });
  s.addImage({ path: M("image-11-1.png"), x: 0, y: 0, w: 13.333, h: 7.5, objectName: "divider-photo" });
  s.addText("02", { placeholder: "num" });
  s.addText("해결 방법", { placeholder: "eng" });
  s.addText("어떻게 관리하나요", { placeholder: "title" });
  s.addText([
    { text: "법정 점검 + 고장 예방 점검", options: { bullet: true, breakLine: true } },
    { text: "6단계 정해진 점검 절차", options: { bullet: true, breakLine: true } },
    { text: "전국 4개 본부 담당 체계", options: { bullet: true, breakLine: true } },
    { text: "전문 측정 장비 12종 · 점검앱", options: { bullet: true } }], { placeholder: "body", paraSpaceAfter: 8 });

  // =====================================================================
  // S0 4대 설비군 — hub diagram (design: center + 4 petals)
  s = content("Ⅱ 해결 방법", "해결 방법 ① 점검 대상",
    "건물 통신설비 34종을 4개 분야로 나눠 빠짐없이 관리합니다",
    "출처: [법령] 과기정통부 고시(정보통신설비 34종) · [자사] kt MOS북부 제안서(26.10.06) 사업 범위 · 운영 기간 계약일로부터 1년", "S");
  {
    const cx = 6.67, cy = 4.15, R = 1.15, d = 1.55, off = 1.25;
    const pet = [
      { n: "통신설비", k: "8종", ic: "FaBroadcastTower", dx: -1, dy: -1, c: HEX.blue, t: "건물 안팎의 안정적인 통신 연결 보장", b: "통화 품질 시험 · 회선 모니터링 · 배선 점검으로 장애 예방" },
      { n: "정보설비", k: "23종", ic: "FaServer", dx: 1, dy: -1, c: HEX.navy, t: "건물 핵심 정보시스템 안정성 강화", b: "서버 · 네트워크 알람과 상태 점검, 신호 품질 · 연결 안정성 확인" },
      { n: "방송설비", k: "1종", ic: "FaVolumeUp", dx: -1, dy: 1, c: HEX.sky, t: "재난 상황에도 즉각 대응 가능한 방송 체계", b: "정기 시험방송 · 음향 품질 점검, 회선 · 스피커 연결 상태 점검" },
      { n: "기타설비", k: "2종", ic: "FaShieldAlt", dx: 1, dy: 1, c: HEX.slate, t: "건물 안전과 시설 보안을 위한 통합 관리", b: "보안 · 전력 관련 설비 상태 점검으로 중단 위험 최소화" },
    ];
    // faint ring behind petals
    s.addShape(pres.shapes.OVAL, { x: cx - 2.35, y: cy - 2.35, w: 4.7, h: 4.7, fill: { color: HEX.white }, line: { color: HEX.line, width: 1, dashType: "dash" }, objectName: "hub-ring" });
    for (const p of pet) {
      const px = cx + p.dx * off, py = cy + p.dy * off;
      s.addShape(pres.shapes.OVAL, { x: px - d / 2, y: py - d / 2, w: d, h: d, fill: { color: HEX.white }, line: { color: p.c, width: 3 }, shadow: shadow(), objectName: nm("petal") });
      s.addImage({ data: await icon(p.ic, p.c), x: px - 0.22, y: py - 0.5, w: 0.44, h: 0.44, objectName: nm("petal-icon") });
      txt(s, p.n, { x: px - 0.75, y: py - 0.02, w: 1.5, h: 0.3, fontSize: 12.5, bold: true, align: "center", color: S.navy });
      txt(s, p.k, { x: px - 0.75, y: py + 0.27, w: 1.5, h: 0.28, fontSize: 12, bold: true, align: "center", color: S.blue });
      // side description
      const left = p.dx < 0, tx = left ? 0.6 : 9.0, ty = py - 0.75;
      txt(s, [{ text: p.n + " ", options: { bold: true, color: S.navy } }, { text: p.k, options: { bold: true, color: S.blue } }], { x: tx, y: ty, w: 3.7, h: 0.38, fontSize: 17, align: left ? "right" : "left" });
      txt(s, p.t, { x: tx, y: ty + 0.42, w: 3.7, h: 0.32, fontSize: 13, bold: true, color: S.ink, align: left ? "right" : "left" });
      txt(s, p.b, { x: tx, y: ty + 0.78, w: 3.7, h: 0.6, fontSize: 12, color: C.accent6, align: left ? "right" : "left" });
    }
    s.addShape(pres.shapes.OVAL, { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R, fill: { color: HEX.navy }, line: { color: HEX.white, width: 4 }, shadow: shadow(), objectName: "hub-center" });
    txt(s, "34종", { x: cx - R, y: cy - 0.55, w: 2 * R, h: 0.6, fontSize: 32, bold: true, align: "center", color: S.white });
    txt(s, "정보통신설비", { x: cx - R, y: cy + 0.08, w: 2 * R, h: 0.35, fontSize: 13, bold: true, align: "center", color: S.white });
    txt(s, "법정 점검 대상", { x: cx - R, y: cy + 0.42, w: 2 * R, h: 0.28, fontSize: 10, align: "center", color: C.background2 });
  }
  s.addNotes("점검 대상 34종 = 정보 23 · 통신 8 · 기타 2 · 방송 1. 4개 설비군은 상호배타 · 전체포괄(MECE). 기타설비 세부(CCTV · 출입통제 표현)는 기존 제안서 메모에 따라 확인 필요.");

  // =====================================================================
  // S1 범위: 법정 + 추가 — interlocking photo triangles (design ref)
  s = content("Ⅱ 해결 방법", "해결 방법 ② 서비스 범위",
    "법에서 정한 점검에 고장 예방 점검과 도면 · 기록 관리까지 더해 드립니다",
    "출처: [법령] 과기정통부 고시(유지보수 508 · 성능점검 367항목) · [자사] kt MOS북부 제안서(26.10.06) · 예방 58항목은 성능 측정 때 함께 측정(합산 아님)", "S");
  {
    // photo triangles
    s.addImage({ path: path.join(__dirname, "tri_top.png"), x: 5.7, y: 1.55, w: 3.0, h: 3.75, objectName: "tri-photo-top" });
    s.addImage({ path: path.join(__dirname, "tri_bot.png"), x: 4.85, y: 3.3, w: 2.6, h: 3.55, objectName: "tri-photo-bottom" });
    // thin guide lines parallel to triangle edges, each ending in a dot
    const GL = "B8BFCC";
    const guide = (x1, y1, x2, y2, dotAt) => {
      s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipH: (x2 - x1) * (y2 - y1) < 0, line: { color: GL, width: 0.75 }, objectName: nm("guide") });
      const [dx, dy] = dotAt ? [x2, y2] : [x1, y1];
      s.addShape(pres.shapes.OVAL, { x: dx - 0.05, y: dy - 0.05, w: 0.1, h: 0.1, fill: { color: "6B7280" }, line: { color: "6B7280" }, objectName: nm("guide-dot") });
    };
    const topL = (y) => 5.7 + 1.85 * (y - 1.55) / 3.75, topR = (y) => 8.7 - 1.15 * (y - 1.55) / 3.75;
    const botL = (y) => 6.15 - 1.3 * (y - 3.3) / 3.55, botR = (y) => 6.15 + 1.3 * (y - 3.3) / 3.55;
    guide(topL(1.95) - 0.2, 1.95, topL(4.1) - 0.2, 4.1, false);
    guide(topR(2.2) + 0.2, 2.2, topR(3.9) + 0.2, 3.9, false);
    guide(botR(4.6) + 0.2, 4.6, botR(6.6) + 0.2, 6.6, false);
    guide(botL(4.4) - 0.2, 4.4, botL(5.95) - 0.2, 5.95, true);
    // text block helper (CONTENTS style)
    const blk = (x, y, w, al, chip, chipC, title, lines) => {
      const cw = 0.18 + chip.length * 0.13;
      txt(s, chip, { x: al === "right" ? x + w - cw : x, y, w: cw, h: 0.26, fontSize: 9.5, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: chipC } });
      txt(s, title, { x, y: y + 0.32, w, h: 0.4, fontSize: 18, bold: true, align: al, color: S.ink });
      txt(s, lines.map((t, i) => ({ text: t, options: { breakLine: i < lines.length - 1, bold: i === 0, color: i === 0 ? S.navy : C.accent6 } })), { x, y: y + 0.76, w, h: 0.25 * lines.length + 0.1, fontSize: 12, align: al, paraSpaceAfter: 2 });
    };
    blk(0.6, 1.62, 4.75, "right", "법정 필수", HEX.navy, "법에서 정한 점검", ["상태 점검 508항목 · 6개월마다", "성능 측정 367항목 · 1년마다", "점검할 때마다 결과 보고서 제공"]);
    blk(8.95, 1.8, 3.78, "left", "추가 ①", HEX.blue, "고장 예방 점검", ["58항목을 더 측정합니다", "열 26 · 소음 26 · 환경 3 · 조명 3", "고장 나기 전에 미리 찾아냅니다"]);
    blk(8.05, 4.55, 4.68, "left", "추가 ②", HEX.teal, "기록 · 도면 · 3D 설비 지도", ["점검 결과가 해마다 쌓입니다", "점검앱으로 측정값 · 사진 · 위치를 함께 확인", "도면 · 설비 목록 · 점검 기록 정리", "3D 설비 지도로 층별 설비 조회 (준비 중)"]);
    // chart (graph slot)
    s.addChart(pres.charts.BAR, [{ name: "점검 항목", labels: ["상태 점검", "성능 측정", "예방 측정"], values: [508, 367, 58] }], {
      x: 0.75, y: 3.05, w: 4.3, h: 2.45, barDir: "col", barGapWidthPct: 160, chartColors: [HEX.navy, HEX.blue, HEX.teal],
      showValue: true, dataLabelFontSize: 11, dataLabelFontBold: true, dataLabelColor: HEX.ink, dataLabelPosition: "outEnd",
      catAxisLabelFontSize: 10.5, catAxisLabelColor: HEX.gray, valAxisLabelFontSize: 8.5, valAxisLabelColor: HEX.mute, valAxisMaxVal: 600, valAxisMajorUnit: 100,
      valGridLine: { color: "E6E9EF", size: 0.5 }, catAxisLineShow: false, valAxisLineShow: false, showLegend: false, objectName: "items-chart",
    });
    txt(s, "점검 항목 한눈에 보기", { x: 0.6, y: 5.62, w: 4.25, h: 0.36, fontSize: 15, bold: true, align: "right", color: S.ink });
    txt(s, "법정 항목 508 + 367에 더해, 성능 측정 때 예방 항목 58개를 함께 잽니다 (합산 항목 아님)", { x: 0.6, y: 6.02, w: 4.25, h: 0.6, fontSize: 11.5, align: "right", color: C.accent6 });
  }
  s.addNotes("법정 필수 업무(상태 점검 508 · 성능 측정 367 · 보고서)와 추가 제공 서비스(예방 측정 58항목, 기록 · 도면 · 3D 설비 지도)를 구분. +58항목은 성능점검 367항목 안에서 더 재는 측정이며 합산 아님. 3D 설비 지도(디지털 트윈)는 확장 서비스(구축 진행 중). 사진은 현장 점검 사진을 흑백 처리.");

  // =====================================================================
  // S2 6단계 절차
  s = content("Ⅱ 해결 방법", "해결 방법 ③ 점검 절차",
    "6단계로 점검하고, 단계마다 받아보실 자료가 정해져 있습니다",
    "출처: [자사] kt MOS북부 제안서(26.10.06) 수행 절차 · 사업장 수가 늘어나도 점검 기준 · 기록 형식 · 보고 절차를 동일하게 유지", "S");
  const steps = [["FaMapMarkedAlt", "사전 준비", "도면 검토\n점검 계획 수립", "점검 계획서"], ["FaClipboardCheck", "현장 점검", "도면과 실제 비교\n눈 · 작동 · 안전 확인", "현장 사진"], ["FaRulerCombined", "측정 · 판정", "장비로 측정\n법정 기준과 비교", "측정 결과"], ["FaMobileAlt", "현장 기록", "측정값 · 사진 · 위치\n앱에 바로 기록", "점검 기록"], ["FaComments", "결과 설명", "문제 원인 · 위치 설명\n조치 방법 협의", "결과 설명회"], ["FaHistory", "보고 · 기록", "보고서 제출\n점검 기록 누적", "결과 보고서 · 종합 평가서"]];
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
  txt(s, "받아보시는 자료", { x: 0.6, y: 4.95, w: 3, h: 0.3, fontSize: 12, bold: true, color: S.blue });
  txt(s, "건물이 여러 곳이어도 같은 기준 · 같은 양식으로 보고합니다", { x: 0.6, y: 6.3, w: 12.1, h: 0.35, fontSize: 13, bold: true, align: "center", color: C.accent6 });
  s.addNotes("6단계 수행 절차와 단계별 산출물. 다수 사업장도 같은 기준과 절차로 운영.");

  // =====================================================================
  // S3 전국 거점 현황 — 본부별 지정권역 (가로 4열)
  s = content("Ⅱ 해결 방법", "해결 방법 ④ 본부별 담당 지역",
    "4개 본부가 가까운 지역은 상시로, 먼 지역은 인력을 보내 관리합니다",
    "출처: kt MOS북부 본부별 지정권역(1순위 · 2순위) 및 본부 주소 · 지도: 통계청 시군구 경계(2013) · 경기 북부/남부는 행정 구분 기준 · 인력은 발표 전 입력", "S");
  // 본사 banner
  box(s, { x: 0.6, y: 1.58, w: 12.13, h: 0.52, round: 0.06, fill: { color: HEX.bg }, line: { color: HEX.bg } });
  txt(s, "본사", { x: 0.75, y: 1.66, w: 0.75, h: 0.36, fontSize: 12, bold: true, color: S.white, fill: { color: HEX.red }, align: "center", valign: "middle" });
  txt(s, [{ text: "전체 총괄 · 일정 · 품질 관리", options: { bold: true, color: S.navy } }, { text: "    서울 강남구 광평로47길 28 (수서동, KT)  ·  담당 본부 배정 · 진행 상황 확인", options: { color: C.accent6 } }],
    { x: 1.65, y: 1.58, w: 10.9, h: 0.52, fontSize: 12.5, valign: "middle" });
  const HQS = [
    { n: "강북본부", img: "mini_gb.png", c: HEX.navy, addr: "서울 강북구 솔매로50길 43", bld: "미아동, KT강북지사", p1: "서울 · 경기북부", p2: "충청권" },
    { n: "강남본부", img: "mini_gn.png", c: HEX.blue, addr: "서울 동작구 등용로4길 139", bld: "대방동, KT동작지사", p1: "서울 · 경기남부", p2: "충청권" },
    { n: "서부본부", img: "mini_sb.png", c: HEX.teal, addr: "경기 안양시 동안구 평촌대로 243", bld: "비산동, KT안양지사", p1: "인천 · 경기남부", p2: "전라 · 제주" },
    { n: "강원본부", img: "mini_gw.png", c: HEX.purple, addr: "강원 원주시 중앙로 189", bld: "학성동, kt학성빌딩", p1: "강원권", p2: "경상권" },
  ];
  const tintHex = (h, a) => { const n = (i) => Math.round(parseInt(h.substr(i, 2), 16) * a + 255 * (1 - a)).toString(16).padStart(2, "0").toUpperCase(); return n(0) + n(2) + n(4); };
  for (let i = 0; i < 4; i++) {
    const h = HQS[i], x = 0.6 + i * 3.07, w = 2.92, y = 2.28;
    box(s, { x, y, w, h: 4.47, fill: { color: HEX.white }, line: { color: HEX.line, width: 0.75 }, shadow: shadow() });
    box(s, { x, y, w, h: 0.78, fill: { color: h.c }, line: { color: h.c } });
    txt(s, h.n, { x: x + 0.2, y: y + 0.06, w: 1.6, h: 0.38, fontSize: 17, bold: true, color: S.white });
    txt(s, "인력 ○명", { x: x + w - 1.0, y: y + 0.12, w: 0.85, h: 0.27, fontSize: 10, bold: true, align: "center", valign: "middle", color: S.navy, fill: { color: HEX.white } });
    txt(s, `${h.addr} (${h.bld})`, { x: x + 0.2, y: y + 0.44, w: w - 0.3, h: 0.28, fontSize: 9, color: S.white });
    const mh = 2.35, mw = mh * MAP.aspect;
    s.addImage({ path: path.join(__dirname, h.img), x: x + (w - mw) / 2, y: y + 0.92, w: mw, h: mh, objectName: nm("mini-map") });
    // 1순위 / 2순위 rows
    [["1순위", h.p1, h.c, S.white], ["2순위", h.p2, tintHex(h.c, 0.5), S.ink]].forEach(([lab, val, fc, tc], j) => {
      const ry = y + 3.4 + j * 0.5;
      txt(s, lab, { x: x + 0.2, y: ry, w: 0.72, h: 0.36, fontSize: 11, bold: true, align: "center", valign: "middle", color: tc, fill: { color: fc } });
      txt(s, val, { x: x + 1.02, y: ry, w: w - 1.15, h: 0.36, fontSize: 14, bold: true, valign: "middle", color: S.navy });
    });
  }
  s.addNotes("본부별 지정권역 — 강북본부: 1순위 서울·경기북부 / 2순위 충청권. 강남본부: 1순위 서울·경기남부 / 2순위 충청권. 서부본부: 1순위 인천·경기남부 / 2순위 전라·제주. 강원본부: 1순위 강원권 / 2순위 경상권. 지도 진한 색 = 1순위(상시 관리), 연한 색 = 2순위(전진배치). 서울은 강북·강남, 경기남부는 강남·서부, 충청권은 강북·강남이 함께 담당. '인력 ○명'은 발표 전 입력.");

  // =====================================================================
  // S4 전진배치 — 2순위 권역
  s = content("Ⅱ 해결 방법", "해결 방법 ⑤ 지방 건물 대응(안)",
    "수도권 밖 건물도 담당 본부 인력이 직접 내려가 점검합니다",
    "출처: kt MOS북부 본부별 지정권역 · 거리는 본부 주소 기준 거점 도시까지 직선거리(km, 지도 좌표 산출 · 실제 도로 거리는 더 김) · 출동 방식은 제안(안)", "S");
  const m2H = 5.25, m2W = m2H * MAP.aspect, m2X = 0.6, m2Y = 1.55;
  const MAP2 = require("./map2.json");
  s.addImage({ path: path.join(__dirname, "map_deploy2.png"), x: m2X, y: m2Y, w: m2W, h: m2H, objectName: "deploy-map" });
  const Q = (f) => [m2X + f[0] * m2W, m2Y + f[1] * m2H];
  // labels on map
  [["수도권", "capital", "1순위"], ["강원", "gangwon", "1순위"], ["충청", "chung", "2순위"], ["전라", "jeolla", "2순위"], ["경상", "gyeong", "2순위"], ["제주", "jeju", "2순위"]].forEach(([l, k, p]) => {
    const [cx, cy] = Q(MAP2.cent[k]);
    txt(s, l, { x: cx - 0.45, y: cy - 0.13, w: 0.9, h: 0.26, fontSize: 11, bold: true, align: "center", valign: "middle", color: S.white });
  });
  // tiers
  const tiers = [
    ["1순위", "가까운 지역 상시 관리", "수도권 · 강원 (본부 인근)", "본부에서 출발해 당일 점검", HEX.navy],
    ["2순위", "먼 지역 현장 파견", "충청 · 전라 · 제주 · 경상", "담당 본부 인력이 현장으로 바로 이동", HEX.sky],
  ];
  const tx0 = 4.85;
  tiers.forEach(([a, b, c, d, col], i) => {
    const x = tx0 + i * 3.99;
    box(s, { x, y: 1.6, w: 3.85, h: 1.25, fill: { color: HEX.bg }, line: { color: HEX.bg } });
    txt(s, a, { x: x + 0.18, y: 1.72, w: 0.75, h: 0.3, fontSize: 10.5, bold: true, color: S.white, fill: { color: col }, align: "center", valign: "middle" });
    txt(s, b, { x: x + 1.05, y: 1.7, w: 2.6, h: 0.34, fontSize: 15, bold: true, color: S.navy });
    txt(s, c, { x: x + 0.18, y: 2.12, w: 3.5, h: 0.3, fontSize: 11.5, color: C.accent6 });
    txt(s, d, { x: x + 0.18, y: 2.43, w: 3.5, h: 0.3, fontSize: 12, bold: true, color: S.ink });
  });
  // 2순위 region rows
  const regs = [
    ["충청권", "대전 · 세종 · 충남 · 충북", [["강북본부", HEX.navy], ["강남본부", HEX.blue]], [["대전", 135], ["청주", 108]], HEX.sky, "강남본부 기준 · 강북본부 대전 144km"],
    ["전라 · 제주", "전북 · 전남 · 광주 · 제주", [["서부본부", HEX.teal]], [["전주", 175], ["광주", 249]], HEX.teal, "서부본부 기준 · 제주 435km (항공 이동)"],
    ["경상권", "경북 · 대구 · 경남 · 울산 · 부산", [["강원본부", HEX.purple]], [["대구", 175], ["부산", 262]], "A88BD0", "강원본부 기준 · 안동 112km"],
  ];
  const ry0 = 3.1, rh = 1.2, bx0 = 9.0, bW = 2.6, kmMax = 300;
  txt(s, "2순위 지역", { x: tx0, y: ry0, w: 1.6, h: 0.25, fontSize: 10, bold: true, color: C.accent6 });
  txt(s, "담당 본부", { x: 7.1, y: ry0, w: 2, h: 0.25, fontSize: 10, bold: true, color: C.accent6 });
  txt(s, "본부에서 주요 도시까지 거리(직선)", { x: bx0, y: ry0, w: 3.5, h: 0.25, fontSize: 10, bold: true, color: C.accent6 });
  regs.forEach(([r, area, hqs, kms, col, note], i) => {
    const y = ry0 + 0.35 + i * rh;
    box(s, { x: tx0, y, w: 7.88, h: rh - 0.14, fill: { color: i % 2 ? HEX.white : HEX.bg }, line: { color: HEX.line, width: 0.5 } });
    box(s, { x: tx0, y, w: 0.14, h: rh - 0.14, fill: { color: col }, line: { color: col } });
    txt(s, r, { x: tx0 + 0.3, y: y + 0.14, w: 1.5, h: 0.36, fontSize: 15, bold: true, color: S.navy });
    txt(s, area, { x: tx0 + 0.3, y: y + 0.55, w: 1.95, h: 0.4, fontSize: 10, color: C.accent6 });
    hqs.forEach(([hn, hc], j) => {
      txt(s, hn, { x: 7.1, y: y + 0.14 + j * 0.42, w: 1.15, h: 0.34, fontSize: 11.5, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: hc } });
    });
    kms.forEach(([city, km], j) => {
      const yy = y + 0.12 + j * 0.34;
      txt(s, city, { x: bx0, y: yy, w: 0.5, h: 0.28, fontSize: 10.5, color: S.ink, valign: "middle" });
      box(s, { x: bx0 + 0.55, y: yy + 0.06, w: bW, h: 0.16, fill: { color: HEX.line }, line: { color: HEX.line } });
      box(s, { x: bx0 + 0.55, y: yy + 0.06, w: bW * km / kmMax, h: 0.16, fill: { color: col }, line: { color: col } });
      txt(s, `${km}km`, { x: bx0 + 0.6 + bW * km / kmMax, y: yy, w: 0.7, h: 0.28, fontSize: 10.5, bold: true, color: S.ink, valign: "middle" });
    });
    txt(s, note, { x: bx0, y: y + 0.8, w: 3.7, h: 0.24, fontSize: 9.5, color: C.accent6 });
  });
  s.addNotes("2순위 권역 전진배치 — 충청권: 강북·강남본부(강남본부→대전 135km, 청주 108km / 강북본부→대전 144km), 전라·제주: 서부본부(→전주 175km, 광주 249km, 제주 435km 항공), 경상권: 강원본부(→대구 175km, 부산 262km, 안동 112km). 직선거리이며 실제 도로 거리는 더 김. 출동 방식은 제안(안).");

  // =====================================================================
  // S5 전진배치 운영 프로세스
  s = content("Ⅱ 해결 방법", "해결 방법 ⑥ 현장 파견 절차",
    "요청하시면 담당 본부가 정해지고, 인력이 장비를 챙겨 바로 출발합니다",
    "출처: kt MOS북부 본사 · 4개 본부 역할 기반 운영 프로세스 제안(안) · 리드타임은 사업장 규모 · 일정에 따라 협의", "S");
  const flow = [
    ["FaHeadset", "요청 접수", "본사", "점검 일정 · 건물 정보 접수"],
    ["FaProjectDiagram", "담당 본부 지정", "본사", "건물 위치에 맞는 본부 결정"],
    ["FaToolbox", "장비 준비", "담당 본부", "측정 장비 상태 확인 후 출발"],
    ["FaTruck", "현장 출동", "담당 본부", "건물 도착 · 34종 점검 · 측정"],
    ["FaMobileAlt", "실시간 공유", "본부 → 본사", "점검 결과를 앱으로 바로 공유"],
    ["FaFileSignature", "결과 보고", "담당 본부", "보고서 작성 · 결과 설명 · 기록 보관"],
  ];
  for (let i = 0; i < 6; i++) {
    const [ic, h, who, d] = flow[i], x = 0.6 + i * 2.05, col = who === "본사" ? HEX.red : HEX.blue;
    box(s, { x, y: 1.7, w: 1.85, h: 2.75, round: 0.06, fill: { color: HEX.white }, line: { color: HEX.line, width: 0.75 }, shadow: shadow() });
    await iconCircle(s, ic, x + 0.6, 1.9, 0.65, col);
    txt(s, `STEP ${i + 1}`, { x, y: 2.65, w: 1.85, h: 0.25, fontSize: 10, bold: true, align: "center", color: C.accent6 });
    txt(s, h, { x, y: 2.9, w: 1.85, h: 0.38, fontSize: 16, bold: true, align: "center", color: S.navy });
    txt(s, who, { x: x + 0.3, y: 3.33, w: 1.25, h: 0.27, fontSize: 10.5, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: col } });
    txt(s, d, { x: x + 0.12, y: 3.7, w: 1.61, h: 0.65, fontSize: 11.5, align: "center", color: S.ink });
    if (i < 5) s.addImage({ data: await icon("FaChevronRight", HEX.line), x: x + 1.88, y: 2.95, w: 0.15, h: 0.15, objectName: nm("chev") });
  }
  txt(s, "누가 무엇을 하나요", { x: 0.6, y: 4.75, w: 4, h: 0.32, fontSize: 13, bold: true, color: S.navy });
  const roles = [["본사", "계획 · 배정 · 확인", "전국 점검 일정을 관리하고, 담당 본부를 정하며, 진행 상황을 확인합니다", HEX.red], ["1순위 본부", "상시 관리", "본부 가까운 지역의 정기 점검과 고장 대응을 늘 맡습니다", HEX.navy], ["2순위 본부", "현장 파견", "충청 · 전라 · 제주 · 경상 건물에 담당 본부 인력을 보냅니다", HEX.blue]];
  roles.forEach(([a, b, c, col], i) => {
    const x = 0.6 + i * 4.1;
    box(s, { x, y: 5.15, w: 3.95, h: 1.6, fill: { color: HEX.bg }, line: { color: HEX.bg } });
    txt(s, a, { x: x + 0.2, y: 5.3, w: 1.8, h: 0.38, fontSize: 16, bold: true, color: col === HEX.red ? S.red : (col === HEX.blue ? S.blue : S.navy) });
    txt(s, b, { x: x + 1.9, y: 5.32, w: 1.9, h: 0.36, fontSize: 12.5, bold: true, color: S.ink, align: "right" });
    txt(s, c, { x: x + 0.2, y: 5.8, w: 3.55, h: 0.8, fontSize: 12.5, color: S.ink });
  });
  s.addNotes("전진배치 프로세스 6단계(안). 본사=계획·배정·모니터링, 1순위 본부=상시 관리, 2순위 본부=전진배치. 실제 운영 체계와 일치하는지 확인 후 사용.");

  // =====================================================================
  // S6 계측장비 12종
  s = content("Ⅱ 해결 방법", "해결 방법 ⑦ 측정 장비",
    "직접 보유한 전문 측정 장비 12종을 매년 교정해 정확하게 측정합니다",
    "출처: [자사] kt MOS북부 계측장비 보유 현황 · 교정 주기 1년 · 사용 전 상태 확인 · 예비품 보유", "S");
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
  s = content("Ⅱ 해결 방법", "해결 방법 ⑧ 디지털 기록",
    "점검 결과를 현장에서 앱에 바로 기록해 화면으로 함께 확인합니다",
    "출처: kt MOS북부 정보통신설비 점검 시스템 시연 화면 (고객명 제거)", "S");
  s.addImage({ path: M("image-14-1.png"), x: 0.6, y: 1.65, w: 5.55, h: 3.3, objectName: "app-home" });
  s.addImage({ path: M("image-19-4.png"), x: 6.4, y: 1.65, w: 5.28, h: 3.3, objectName: "dashboard" });
  box(s, { x: 0.6, y: 1.65, w: 5.55, h: 3.3, fill: { color: HEX.white, transparency: 100 }, line: { color: HEX.line, width: 0.75 } });
  box(s, { x: 6.4, y: 1.65, w: 5.28, h: 3.3, fill: { color: HEX.white, transparency: 100 }, line: { color: HEX.line, width: 0.75 } });
  txt(s, "점검 종류 선택 화면 — 상태 점검 · 성능 측정 · 보완 보고서 · 대학교", { x: 0.6, y: 5.0, w: 5.55, h: 0.28, fontSize: 10.5, color: C.accent6 });
  txt(s, "결과 화면 — 기준 통과율 · 측정 건수 · 보완 필요 항목", { x: 6.4, y: 5.0, w: 5.3, h: 0.28, fontSize: 10.5, color: C.accent6 });
  const feats = [["바로 입력", "측정값과 결과를 현장에서 바로 입력"], ["위치 · 사진", "설비 위치와 현장 사진을 함께 저장"], ["기록 누적", "설비별 점검 기록이 자동으로 쌓입니다"], ["어떤 기기든", "휴대폰 · 태블릿 · PC 모두 사용"]];
  for (let i = 0; i < 4; i++) {
    const x = 0.6 + i * 3.05;
    s.addImage({ data: await icon("FaCheckCircle", HEX.ok), x, y: 5.6, w: 0.32, h: 0.32, objectName: nm("check") });
    txt(s, feats[i][0], { x: x + 0.42, y: 5.57, w: 2.5, h: 0.38, fontSize: 15, bold: true, color: S.navy });
    txt(s, feats[i][1], { x: x + 0.42, y: 5.98, w: 2.5, h: 0.6, fontSize: 12, color: S.ink });
  }
  s.addNotes("점검앱 · 대시보드는 시연 캡처. 고객명 제거.");

  // =====================================================================
  // DIVIDER I
  pres.addSection({ title: "Ⅲ 기대 효과" });
  s = pres.addSlide({ masterName: "DIVIDER", sectionTitle: "Ⅲ 기대 효과" });
  s.addImage({ path: M("image-30-1.png"), x: 0, y: 0, w: 13.333, h: 7.5, objectName: "divider-photo" });
  s.addText("03", { placeholder: "num" });
  s.addText("기대 효과", { placeholder: "eng" });
  s.addText("무엇이 좋아지나요", { placeholder: "title" });
  s.addText([
    { text: "기준 통과율 98.3% · 최고 S 등급", options: { bullet: true, breakLine: true } },
    { text: "보완 필요 11건, 급한 것부터 조치", options: { bullet: true, breakLine: true } },
    { text: "설비 교체 · 개선 계획", options: { bullet: true } }], { placeholder: "body", paraSpaceAfter: 8 });

  // =====================================================================
  // I1 scorecard
  s = content("Ⅲ 기대 효과", "기대 효과 ① 실제 점검 결과",
    "실제 점검한 건물은 98.3%가 기준을 통과해 최고 S 등급을 받았습니다",
    "출처: [실적] 종합평가보고서(대상 건물 1개 동) · 성능 측정 적합률 97.1% = 306 ÷ 315 산출 · 외부 공개 전 고객사 공개 동의 확인 필요", "I");
  // S badge
  s.addShape(pres.shapes.HEXAGON, { x: 0.6, y: 1.8, w: 2.9, h: 2.5, fill: { color: HEX.navy }, line: { color: HEX.navy }, shadow: shadow(), objectName: "grade-badge" });
  txt(s, "S", { x: 0.6, y: 1.95, w: 2.9, h: 1.5, fontSize: 88, bold: true, align: "center", valign: "middle", color: S.white });
  txt(s, "종합 등급 · 우수", { x: 0.6, y: 3.45, w: 2.9, h: 0.4, fontSize: 15, bold: true, align: "center", color: S.white });
  txt(s, "종합평가보고서", { x: 0.6, y: 4.42, w: 2.9, h: 0.35, fontSize: 13, align: "center", color: C.accent6 });
  // ring gauges (design: % rings)
  const rings = [["점검 항목", 647, 11, "98.3%", "658개 중 647개 통과"], ["장비 측정", 306, 9, "97.1%", "315건 중 306건 통과"]];
  rings.forEach(([n, ok, bad, pct, sub], i) => {
    const x = 3.95 + i * 3.05, y = 1.6, w = 2.7;
    s.addChart(pres.charts.DOUGHNUT, [{ name: n, labels: ["통과", "보완 필요"], values: [ok, bad] }], {
      x, y, w, h: w, holeSize: 82, showLegend: false, showValue: false, showPercent: false, showLabel: false,
      chartColors: [HEX.ok, HEX.bad], dataBorder: { pt: 0.5, color: "FFFFFF" }, firstSliceAng: 0, objectName: nm("ring"),
    });
    txt(s, pct, { x, y: y + w / 2 - 0.4, w, h: 0.5, fontSize: 22, bold: true, align: "center", color: S.ok });
    txt(s, n, { x, y: y + w / 2 + 0.12, w, h: 0.3, fontSize: 13, bold: true, align: "center", color: S.navy });
    txt(s, sub, { x, y: y + w + 0.0, w, h: 0.3, fontSize: 12, align: "center", color: C.accent6 });
    txt(s, `보완 필요 ${bad}`, { x: x + 0.7, y: y + w + 0.3, w: 1.3, h: 0.26, fontSize: 11, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: HEX.bad } });
  });
  // legend
  box(s, { x: 10.2, y: 1.85, w: 2.53, h: 2.6, fill: { color: HEX.bg }, line: { color: HEX.bg } });
  txt(s, "색상 보는 법", { x: 10.4, y: 2.0, w: 2.2, h: 0.3, fontSize: 12, bold: true, color: S.navy });
  [["통과", "기준 충족", HEX.ok], ["주의", "살펴볼 것", HEX.warn], ["보완 필요", "고쳐야 함", HEX.bad]].forEach(([a, b, c], j) => {
    const yy = 2.45 + j * 0.62;
    s.addShape(pres.shapes.OVAL, { x: 10.42, y: yy + 0.06, w: 0.26, h: 0.26, fill: { color: c }, line: { color: c }, objectName: nm("legend-dot") });
    txt(s, a, { x: 10.78, y: yy, w: 1.0, h: 0.38, fontSize: 13, bold: true, valign: "middle", color: S.ink });
    txt(s, b, { x: 11.8, y: yy, w: 0.9, h: 0.38, fontSize: 11, valign: "middle", color: C.accent6 });
  });
  // status legend + KPI tiles
  const tiles = [["658", "점검 항목", "34종 설비를 직접 확인", HEX.navy, HEX.navyT], ["647", "통과", "기준을 충족한 항목", HEX.ok, HEX.okT], ["11", "보완 필요", "원인별로 나눠 조치", HEX.bad, HEX.badT], ["315", "장비 측정", "장비로 측정한 건수", HEX.blue, HEX.navyT]];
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
  s = content("Ⅲ 기대 효과", "기대 효과 ② 문제 보완",
    "보완이 필요한 11건은 원인별로 정리해 위험한 것부터 고칩니다",
    "출처: [실적] 종합평가보고서 부적합 11건 · 우선순위 · 조치 방향은 점검 결과 기준 제안이며 확정은 현장 협의 후 진행 · 예시 수치는 결과 리뷰 화면 예시", "I");
  const nc = [
    ["접지 불량 (전기 안전)", 3, "긴급", HEX.bad, HEX.badT, "접지 연결부 정비 후 다시 측정", "감전 · 낙뢰 피해"],
    ["설비실 조명 어두움", 3, "중요", HEX.warn, HEX.warnT, "조명 보강 후 다시 측정", "작업 중 사고 · 실수"],
    ["단자함 고정 불량", 3, "중요", HEX.warn, HEX.warnT, "단자함 단단히 고정", "선 연결 끊김"],
    ["케이블 넣을 공간 부족", 1, "일반", HEX.ok, HEX.okT, "케이블 통로 추가 검토", "설비 추가 어려움"],
    ["저장공간 관리 필요", 1, "일반", HEX.ok, HEX.okT, "저장 용량 · 보관 기간 정비", "기록 유실 우려"],
  ];
  const nh = ["보완이 필요한 내용", "건수", "급한 정도", "그대로 두면", "조치 방법"];
  const nw = [3.0, 2.6, 1.3, 2.2, 3.03];
  let nx = 0.6;
  nh.forEach((h, i) => { txt(s, h, { x: nx, y: 1.6, w: nw[i], h: 0.32, fontSize: 11, bold: true, color: C.accent6 }); nx += nw[i]; });
  s.addShape(pres.shapes.LINE, { x: 0.6, y: 1.95, w: 12.13, h: 0, line: { color: HEX.navy, width: 1.25 }, objectName: "hdr-line" });
  nc.forEach(([n, cnt, pr, c, t, act, eff], i) => {
    const y = 2.07 + i * 0.7;
    box(s, { x: 0.6, y, w: 12.13, h: 0.62, fill: { color: i % 2 ? HEX.white : HEX.bg }, line: { color: i % 2 ? HEX.white : HEX.bg } });
    txt(s, n, { x: 0.75, y, w: 2.8, h: 0.62, fontSize: 14, bold: true, color: S.navy, valign: "middle" });
    for (let k = 0; k < 3; k++) {
      const on = k < cnt;
      box(s, { x: 3.6 + k * 0.62, y: y + 0.13, w: 0.5, h: 0.36, fill: { color: on ? c : HEX.white }, line: { color: on ? c : HEX.line, width: 0.75 } });
    }
    txt(s, `${cnt}건`, { x: 5.5, y, w: 0.7, h: 0.62, fontSize: 14, bold: true, valign: "middle", color: c === HEX.bad ? S.bad : c === HEX.warn ? S.warn : S.ok });
    txt(s, pr, { x: 6.3, y: y + 0.14, w: 0.9, h: 0.34, fontSize: 12, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: c } });
    txt(s, eff, { x: 7.4, y, w: 2.1, h: 0.62, fontSize: 12.5, valign: "middle", color: S.ink });
    txt(s, act, { x: 9.6, y, w: 3.05, h: 0.62, fontSize: 12.5, bold: true, valign: "middle", color: S.ink });
  });
  // ruler scale example (design: scale bar)
  {
    const y0 = 5.62;
    box(s, { x: 0.6, y: y0, w: 12.13, h: 1.18, fill: { color: HEX.white }, line: { color: HEX.line, width: 0.75 } });
    txt(s, "예시", { x: 0.8, y: y0 + 0.15, w: 0.6, h: 0.26, fontSize: 10.5, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: HEX.bad } });
    txt(s, "지하 1층 통신실 접지", { x: 1.5, y: y0 + 0.12, w: 2.0, h: 0.32, fontSize: 13, bold: true, color: S.navy });
    txt(s, "원인: 연결부 접촉 불량\n→ 정비 후 같은 자리 다시 측정", { x: 0.8, y: y0 + 0.5, w: 2.75, h: 0.6, fontSize: 11, color: S.ink });
    const rx0 = 3.85, rw = 8.6, per = rw / 15, by = y0 + 0.55;
    box(s, { x: rx0, y: by, w: per * 10, h: 0.2, fill: { color: HEX.ok, transparency: 55 }, line: { color: HEX.ok, transparency: 55 } });
    box(s, { x: rx0 + per * 10, y: by, w: per * 5, h: 0.2, fill: { color: HEX.bad, transparency: 55 }, line: { color: HEX.bad, transparency: 55 } });
    for (let v = 0; v <= 15; v++) {
      const tx = rx0 + per * v;
      s.addShape(pres.shapes.LINE, { x: tx, y: by + 0.2, w: 0, h: v % 5 === 0 ? 0.12 : 0.07, line: { color: HEX.mute, width: 0.75 }, objectName: nm("tick") });
      if (v % 5 === 0 || v === 10) txt(s, `${v}`, { x: tx - 0.25, y: by + 0.33, w: 0.5, h: 0.2, fontSize: 9, align: "center", color: C.accent6 });
    }
    txt(s, "통과 · 기준 10 Ω 이하", { x: rx0, y: y0 + 0.17, w: 3, h: 0.3, fontSize: 11.5, bold: true, color: S.ok });
    txt(s, "보완 필요", { x: rx0 + per * 13, y: y0 + 0.17, w: per * 2, h: 0.3, fontSize: 11.5, bold: true, color: S.bad, align: "right" });
    const mx = rx0 + per * 11.4;
    s.addShape(pres.shapes.ISOSCELES_TRIANGLE, { x: mx - 0.1, y: by - 0.17, w: 0.2, h: 0.15, flipV: true, fill: { color: HEX.bad }, line: { color: HEX.bad }, objectName: "marker" });
    txt(s, "11.4 Ω", { x: mx - 0.6, y: y0 + 0.13, w: 1.2, h: 0.28, fontSize: 13, bold: true, align: "center", color: S.bad });
    txt(s, "Ω", { x: rx0 + rw + 0.08, y: by + 0.3, w: 0.25, h: 0.22, fontSize: 9, color: C.accent6 });
  }
  s.addNotes("부적합 11건: 접지저항 초과 3, 조도 미달 3, 단자함 고정 불량 3, 케이블 수용공간 부족 1, 저장공간 관리 1. 우선순위 색상: 빨강=긴급(안전), 주황=중요, 초록=관리. 우선순위 배정은 제안이며 현장 협의 후 확정. B1 MDF 사례는 결과 리뷰 화면 예시.");

  // =====================================================================
  // I3 건물별 측정 분포 (image-2 style columns)
  s = content("Ⅲ 기대 효과", "기대 효과 ③ 건물별 측정량",
    "측정의 57.5%가 본관에 몰려 있어, 본관에 인력을 먼저 배치합니다",
    "출처: [실적] 종합평가보고서 건물별 성능 측정 건수 · 비율은 315건 기준 반올림", "I");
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
  txt(s, "건물 4곳의 장비 측정 건수", { x: 8.4, y: 2.75, w: 4.3, h: 0.35, fontSize: 14, color: C.accent6, align: "right" });
  box(s, { x: 8.4, y: 3.45, w: 4.33, h: 3.1, fill: { color: HEX.bg }, line: { color: HEX.bg } });
  txt(s, "이렇게 활용합니다", { x: 8.65, y: 3.6, w: 3, h: 0.35, fontSize: 14, bold: true, color: S.blue });
  txt(s, [
    { text: "본관 한 곳이 측정의 절반 이상 — 점검 순서와 인력 배치의 기준이 됩니다", options: { bullet: true, breakLine: true } },
    { text: "본관과 시의회가 78.1% — 두 곳을 더 꼼꼼히 측정합니다", options: { bullet: true, breakLine: true } },
    { text: "건물별 기록이 쌓이면 다음 점검에 필요한 인원 · 기간을 정확히 정할 수 있습니다", options: { bullet: true } }],
    { x: 8.65, y: 4.0, w: 3.9, h: 2.45, fontSize: 13, color: S.ink, paraSpaceAfter: 8 });
  s.addNotes("건물별: 본관 181(57.5%), 시의회 65(20.6%), 별관 58(18.4%), 주차입출구 11(3.5%), 합계 315. 사업장명이 드러나므로 외부 제출 시 고객사 동의 확인 또는 익명화.");

  // =====================================================================
  // I4 개선 로드맵
  s = content("Ⅲ 기대 효과", "기대 효과 ④ 개선 계획",
    "점검 기록을 바탕으로 4가지 개선 계획을 세워 드립니다",
    "출처: [자사] kt MOS북부 제안서(26.10.06) 개선 계획 4대 방향 · 제공 가치", "I");
  // cross 2x2 (design: tiles joined by cross lines)
  {
    const cx = 6.67, cy = 3.42, tile = 1.0, g = 0.42;
    s.addShape(pres.shapes.LINE, { x: cx, y: 1.65, w: 0, h: 3.6, line: { color: HEX.sky, width: 4 }, objectName: "cross-v" });
    s.addShape(pres.shapes.LINE, { x: cx - 1.75, y: cy, w: 3.5, h: 0, line: { color: HEX.sky, width: 4 }, objectName: "cross-h" });
    const road = [
      ["FaSyncAlt", "설비 교체 계획", "사용 연수를 보고 교체 순서와 예산을 계획", "설비 목록 · 점검 기록", -1, -1],
      ["FaShieldAlt", "멈추지 않는 운영", "한 곳이 고장 나도 멈추지 않도록 예비 경로 검토", "고장 · 보완 기록", 1, -1],
      ["FaLeaf", "에너지 절감", "열이 많고 효율 낮은 장비 정비로 전기 · 냉방비 절감", "열화상 측정 · 열 26항목", -1, 1],
      ["FaWifi", "사용 품질 개선", "휴대폰 · 영상 · 방송 품질을 다시 측정해 관리", "장비 측정 315건", 1, 1],
    ];
    for (let i = 0; i < 4; i++) {
      const [ic, h, d, src, dx, dy] = road[i];
      const tx = dx < 0 ? cx - g - tile : cx + g, ty = dy < 0 ? cy - g - tile : cy + g, solid = i === 0;
      box(s, { x: tx, y: ty, w: tile, h: tile, round: 0.12, fill: { color: solid ? HEX.blue : HEX.white }, line: { color: HEX.sky, width: 3 }, shadow: shadow() });
      s.addImage({ data: await icon(ic, solid ? HEX.white : HEX.blue), x: tx + 0.3, y: ty + 0.3, w: 0.4, h: 0.4, objectName: nm("tile-icon") });
      const left = dx < 0, bx = left ? 0.6 : cx + g + tile + 0.35, bw = left ? (cx - g - tile - 0.35 - 0.6) : (12.73 - (cx + g + tile + 0.35)), al = left ? "right" : "left";
      const by = dy < 0 ? 1.7 : cy + g - 0.05;
      txt(s, [{ text: `0${i + 1}  `, options: { color: S.blue } }, { text: h, options: { color: S.navy } }], { x: bx, y: by, w: bw, h: 0.4, fontSize: 17, bold: true, align: al });
      txt(s, d, { x: bx, y: by + 0.45, w: bw, h: 0.55, fontSize: 13, color: S.ink, align: al });
      txt(s, [{ text: "근거 자료  ", options: { color: C.accent6, bold: false } }, { text: src, options: { color: S.blue, bold: true } }], { x: bx, y: by + 1.05, w: bw, h: 0.3, fontSize: 12, align: al });
    }
  }
  // value strip
  box(s, { x: 0.6, y: 5.5, w: 12.13, h: 1.25, fill: { color: HEX.navy }, line: { color: HEX.navy } });
  txt(s, "고객 혜택", { x: 0.85, y: 5.5, w: 1.4, h: 1.25, fontSize: 15, bold: true, color: S.white, valign: "middle" });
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
  s = content("Ⅳ 제안사 · 도입", "왜 kt MOS북부인가요",
    "2003년부터 국가 통신망을 운영해 온 경험으로 고객님 건물을 관리합니다",
    "출처: [자사] kt MOS북부 제안서(26.10.06) 회사 주요 연혁(2003~2025) 발췌 · 발표 전 최신 연혁과 대조 확인");
  const hist = [["2003", "회사 설립", "2003년 4월 설립"], ["2018", "kt MOS북부 출범", "통합 회사 출범 · 평창 동계올림픽 5G 통신망 운영"], ["2019", "재난안전통신망", "국가 재난안전통신망 A·B사업 구축 · 유지보수"], ["2021", "전자파 측정", "전자파 세기 측정 사업 · 네트워크 관리 특허 등록"], ["2023", "노사문화 우수기업", "고용노동부 선정"], ["2025", "설비 관리 대행", "건물 통신설비 관리 대행 서비스 시작"]];
  s.addShape(pres.shapes.LINE, { x: 0.9, y: 2.35, w: 11.5, h: 0, line: { color: HEX.line, width: 2 }, objectName: "timeline" });
  hist.forEach(([y, h, d], i) => {
    const x = 0.6 + i * 2.03, last = i === 5;
    txt(s, y, { x, y: 1.6, w: 1.95, h: 0.45, fontSize: 20, bold: true, align: "center", color: last ? S.blue : S.navy });
    s.addShape(pres.shapes.OVAL, { x: x + 0.86, y: 2.24, w: 0.22, h: 0.22, fill: { color: last ? HEX.blue : HEX.white }, line: { color: last ? HEX.blue : HEX.navy, width: 2 }, objectName: nm("tl-dot") });
    txt(s, h, { x, y: 2.65, w: 1.95, h: 0.35, fontSize: 13.5, bold: true, align: "center", color: S.ink });
    txt(s, d, { x: x + 0.05, y: 3.02, w: 1.85, h: 0.75, fontSize: 11, align: "center", color: C.accent6 });
  });
  // hexagon · circle · hexagon (design: OUR TEAM)
  const pill = [["FaShieldAlt", "안정적 운영", ["고장 나기 전에 미리 점검", "정부 점검표 기준으로 점검", "통신 설비 안정적 운영"], "hex"], ["FaChartLine", "품질 · 안정성 강화", ["장비로 측정해 품질 진단", "문제는 끝까지 보완", "서비스 품질 꾸준히 향상"], "circle"], ["FaUsers", "전문성 기반 수행", ["병원 · 공공기관 수행 경험", "전문 관리자가 직접 책임", "알기 쉬운 보고 · 의견 반영"], "hex"]];
  for (let i = 0; i < 3; i++) {
    const [ic, h, li, shp] = pill[i], colX = 0.6 + i * 4.1, mid = colX + 1.95;
    const sw = shp === "hex" ? 1.35 : 1.25, sh = shp === "hex" ? 1.17 : 1.25;
    s.addShape(shp === "hex" ? pres.shapes.HEXAGON : pres.shapes.OVAL, { x: mid - sw / 2, y: 3.95, w: sw, h: sh, fill: { color: i === 1 ? HEX.blue : HEX.navy }, line: { color: i === 1 ? HEX.blue : HEX.navy }, shadow: shadow(), objectName: nm("team-shape") });
    s.addImage({ data: await icon(ic, HEX.white), x: mid - 0.25, y: 3.95 + sh / 2 - 0.25, w: 0.5, h: 0.5, objectName: nm("team-icon") });
    txt(s, h, { x: colX, y: 5.22, w: 3.9, h: 0.36, fontSize: 16, bold: true, align: "center", color: S.navy });
    txt(s, li.join("  ·  ").replace(/ · /g, "·").length > 0 ? li.map((t, j) => ({ text: t, options: { breakLine: j < 2 } })) : "", { x: colX, y: 5.62, w: 3.9, h: 1.1, fontSize: 12.5, align: "center", color: S.ink, paraSpaceAfter: 3 });
  }
  s.addNotes("주요 연혁 발췌와 수행 전략 3개 기둥. 기존 제안서의 '20년 병원·공공기관 경험' 표기는 근거 확인 전이라 '수행 경험'으로 완화함.");

  // =====================================================================
  // 전국 수행 실적
  s = content("Ⅳ 제안사 · 도입", "전국 수행 실적",
    "수도권부터 경상 · 전라까지, 전국 50곳 건물을 맡아 왔습니다",
    "출처: [실적] kt MOS북부 사업장 수행 내역(고객 목록 · 주소) · 반복 계약은 1곳으로 집계 · 위치는 주소 기준 대략 표시");
  {
    const TY = { "공공기관": HEX.navy, "KT": HEX.red, "민간기업": HEX.warn, "병원": HEX.teal, "학교": HEX.purple };
    const cnt = (f) => SITES.filter(f).length;
    // national map
    const fh = 5.15, fw = fh * SM.full, fx = 0.55, fy = 1.6;
    s.addImage({ path: path.join(__dirname, "sites_full.png"), x: fx, y: fy, w: fw, h: fh, objectName: "sites-map" });
    Object.entries(SM.lab).forEach(([r, [u, v]]) => {
      const x = fx + u * fw, y = fy + v * fh, n = cnt((t) => t[0] === r);
      txt(s, [{ text: r + " ", options: { color: S.navy } }, { text: n + "곳", options: { color: S.red } }], { x: x - 0.55, y: y - 0.16, w: 1.1, h: 0.32, fontSize: 11, bold: true, align: "center", valign: "middle", fill: { color: HEX.white }, line: { color: HEX.line, width: 0.75 } });
    });
    // zoom panel
    const zx = 4.65, zy = 1.6, zh = 3.55, zw = zh * SM.cap;
    const [[b0x, b0y], [b1x, b1y]] = SM.capbox;
    s.addShape(pres.shapes.LINE, { x: fx + b1x * fw, y: fy + b0y * fh, w: zx - (fx + b1x * fw), h: 0, line: { color: HEX.navy, width: 1, dashType: "dash" }, objectName: "zoom-line-1" });
    s.addShape(pres.shapes.LINE, { x: fx + b1x * fw, y: fy + b1y * fh, w: zx - (fx + b1x * fw), h: zy + zh - (fy + b1y * fh), line: { color: HEX.navy, width: 1, dashType: "dash" }, objectName: "zoom-line-2" });
    s.addImage({ path: path.join(__dirname, "sites_cap.png"), x: zx, y: zy, w: zw, h: zh, objectName: "sites-zoom" });
    box(s, { x: zx, y: zy, w: zw, h: zh, fill: { color: HEX.white, transparency: 100 }, line: { color: HEX.navy, width: 1.5 } });
    txt(s, "수도권 확대", { x: zx, y: zy, w: 1.15, h: 0.3, fontSize: 10.5, bold: true, color: S.white, fill: { color: HEX.navy }, align: "center", valign: "middle" });
    Object.entries(SM.caplab).forEach(([r, [u, v]]) => {
      const n = cnt((t) => t[0] === r);
      txt(s, [{ text: r + " ", options: { color: S.navy } }, { text: n + "곳", options: { color: S.red } }], { x: Math.min(zx + u * zw - 0.55, zx + zw - 1.2), y: zy + v * zh - 0.16, w: 1.1, h: 0.32, fontSize: 11, bold: true, align: "center", valign: "middle", fill: { color: HEX.white }, line: { color: HEX.line, width: 0.75 } });
    });
    // type legend
    txt(s, "건물 유형별", { x: zx, y: 5.32, w: 3, h: 0.3, fontSize: 12.5, bold: true, color: S.navy });
    Object.entries(TY).forEach(([t, c], i) => {
      const x = zx + (i % 2) * 1.85, y = 5.7 + Math.floor(i / 2) * 0.36;
      s.addShape(pres.shapes.OVAL, { x, y: y + 0.08, w: 0.16, h: 0.16, fill: { color: c }, line: { color: c }, objectName: nm("type-dot") });
      txt(s, [{ text: t + "  ", options: { color: S.ink } }, { text: cnt((r) => r[1] === t) + "곳", options: { color: S.navy, bold: true } }], { x: x + 0.24, y, w: 1.55, h: 0.32, fontSize: 12, valign: "middle" });
    });
    // region table
    const RG = [["경기", HEX.navy, "분당서울대병원 · 아주대병원 · 킨텍스 외"], ["서울", HEX.navy, "경찰청 · 연세대학교 · KT광화문East 외"], ["인천", HEX.navy, "인하대병원 · 셀트리온 · 연수구청 외"],
      ["충청", HEX.sky, "충남대병원 · 건양대병원 · 사학연금 외"], ["경상", "C397CC", "대구신용보증재단 · KT김해연수원 외"], ["강원", HEX.purple, "KT원주연수원 · 교직원공제회 강원회관"], ["전라", HEX.teal, "교직원공제회 전북회관 · 광주회관"]];
    const tx = 8.55, tw = 4.18;
    txt(s, "지역별 수행 현황", { x: tx, y: 1.6, w: 3, h: 0.32, fontSize: 12.5, bold: true, color: S.navy });
    RG.forEach(([r, c, d], i) => {
      const y = 2.02 + i * 0.68, n = cnt((t) => t[0] === r);
      txt(s, r, { x: tx, y, w: 0.6, h: 0.3, fontSize: 13, bold: true, valign: "middle" });
      box(s, { x: tx + 0.65, y: y + 0.07, w: 2.75, h: 0.16, fill: { color: HEX.bg }, line: { color: HEX.bg } });
      box(s, { x: tx + 0.65, y: y + 0.07, w: 2.75 * n / 16, h: 0.16, fill: { color: c }, line: { color: c } });
      txt(s, n + "곳", { x: tx + 3.45, y, w: 0.73, h: 0.3, fontSize: 14, bold: true, align: "right", valign: "middle", color: S.navy });
      txt(s, d, { x: tx + 0.65, y: y + 0.3, w: tw - 0.65, h: 0.28, fontSize: 10, color: C.accent6 });
      if (i < 6) s.addShape(pres.shapes.LINE, { x: tx, y: y + 0.63, w: tw, h: 0, line: { color: HEX.line, width: 0.5 }, objectName: nm("row-line") });
    });
  }
  s.addNotes("수행 사업장 50곳: 서울 12 · 경기 16 · 인천 6 · 충청(대전·세종 포함) 6 · 경상(부산·대구 포함) 6 · 강원 2 · 전라(광주 포함) 2. 유형: 공공기관 18 · KT 14 · 민간기업 8 · 병원 7 · 학교 3. 집계 기준: 고객 목록에서 같은 고객의 반복 계약(분당서울대병원, 건양대병원, 사학연금공단, 아주대요양병원, 교직원공제회 대전회관 등)은 1곳으로 계산, 인하대병원은 부속병원·정석빌딩 2곳으로 계산. 점 위치는 주소 기준 대략 위치. 발표 전 최신 목록과 대조 필요.");

  // =====================================================================
  // 도입 절차 + Next step
  s = content("Ⅳ 제안사 · 도입", "다음 단계",
    "건물을 둘러보고 범위를 정하면, 계약 후 바로 첫 점검을 시작합니다",
    "출처: [자사] kt MOS북부 서비스 도입 절차 · 운영 기간 계약일로부터 1년(유지보수 점검 2회 · 성능점검 1회, 성능점검만 별도 계약 가능) · 일정 · 조건은 고객별 협의");
  // chevron band (design: coloured panel with chevron separators)
  const intro = [["FaComments", "상담", "건물 상황과 원하시는 점 확인"], ["FaSearch", "현장 방문", "설비를 둘러보고 점검 범위 · 일정 결정"], ["FaFileAlt", "제안 · 견적", "건물에 맞춘 제안서와 견적 제공"], ["FaHandshake", "계약", "범위 · 일정 · 조건 확정 후 계약"], ["FaTools", "점검 시작", "정기 점검 · 결과 보고 · 개선까지"]];
  box(s, { x: 0.6, y: 1.65, w: 12.13, h: 2.95, fill: { color: HEX.teal }, line: { color: HEX.teal } });
  const cwid = 12.13 / 5;
  for (let i = 0; i < 5; i++) {
    const [ic, h, d] = intro[i], x = 0.6 + i * cwid, on = i === 1;
    if (on) box(s, { x: x + 0.08, y: 1.65, w: cwid - 0.16, h: 2.95, fill: { color: HEX.navy, transparency: 75 }, line: { color: HEX.navy, transparency: 100 } });
    if (i > 0) s.addShape(pres.shapes.CHEVRON, { x: x - 0.17, y: 1.85, w: 0.34, h: 2.55, fill: { color: HEX.white, transparency: 80 }, line: { color: HEX.white, transparency: 100 }, objectName: nm("band-chevron") });
    s.addImage({ data: await icon(ic, HEX.white), x: x + cwid / 2 - 0.3, y: 1.95, w: 0.6, h: 0.6, objectName: nm("band-icon") });
    txt(s, `STEP 0${i + 1}`, { x, y: 2.72, w: cwid, h: 0.28, fontSize: 11, bold: true, align: "center", color: S.white });
    txt(s, h, { x: x + 0.15, y: 3.02, w: cwid - 0.3, h: 0.4, fontSize: 16, bold: true, align: "center", color: S.white });
    txt(s, d, { x: x + 0.3, y: 3.48, w: cwid - 0.6, h: 0.75, fontSize: 12, align: "center", color: S.white });
  }
  txt(s, "▲ 다음 단계", { x: 0.6 + cwid, y: 4.68, w: cwid, h: 0.3, fontSize: 12, bold: true, align: "center", color: S.red });
  // ask box
  box(s, { x: 0.6, y: 5.05, w: 12.13, h: 1.7, fill: { color: HEX.bg }, line: { color: HEX.bg } });
  txt(s, "함께 정할 것", { x: 0.9, y: 5.2, w: 3, h: 0.35, fontSize: 15, bold: true, color: S.navy });
  const asks = [["01", "현장 방문 날짜", "건물 · 설비 목록 · 도면을 미리 공유해 주세요"], ["02", "점검 범위", "상태 점검 + 성능 측정 / 성능 측정만"], ["03", "담당 본부", "건물 위치에 맞는 담당 본부 확정"]];
  asks.forEach(([n, h, d], i) => {
    const x = 0.9 + i * 3.95;
    txt(s, n, { x, y: 5.65, w: 0.55, h: 0.5, fontSize: 22, bold: true, color: S.blue });
    txt(s, h, { x: x + 0.6, y: 5.63, w: 3.2, h: 0.35, fontSize: 14.5, bold: true, color: S.ink });
    txt(s, d, { x: x + 0.6, y: 6.0, w: 3.2, h: 0.55, fontSize: 12, color: C.accent6 });
  });
  s.addNotes("도입 절차 5단계와 고객 요청 사항 3가지. 의사결정 요청: 현장 조사 일정 확정.");

  // =====================================================================
  // CLOSING
  s = pres.addSlide({ masterName: "WHITE", sectionTitle: "Ⅳ 제안사 · 도입" });
  calHero(s, "감사합니다", "점검부터 개선까지,\n끝까지 책임집니다", "전국 4개 본부 · 수행 사업장 50곳\nkt MOS북부가 함께하겠습니다", "kt MOS북부 · 사업혁신팀 고객지원파트", "담당자 : [이름]     |     연락처 : [전화 · 이메일]  (발표 전 입력)");
  s.addNotes("마무리. 담당자 연락처 입력 필요.");

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
