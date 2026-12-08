const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const lu = require("react-icons/lu");
const fs = require("fs");

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.title = "건축물 정보통신설비 유지관리 기술제안서";
const F = "맑은 고딕";
const C = {
  dark: "1B1E23", navy: "1B2B45", navy2: "22324E", orange: "F26B1F", cream: "F7F3EE",
  white: "FFFFFF", ink: "1E2633", gray: "5E6673", lgray: "8C939E", line: "DCE1E7",
  soft: "D5DAE2", green: "1E9E5A", red: "D7263D", panel: "16233A",
};
const MOOD = process.env.MOOD || "M0";
const MD = MOOD === "M2" || MOOD === "M3" ? "_" + MOOD : "";
const ACC = { M0: ["F26B1F","F39A4E","FFC48A","FFF4EA","F6D2B3"], M1: ["E60012","EF5A63","F7A1A7","FDEEEF","F5C2C6"], M2: ["F26B1F","F39A4E","FFC48A","FFF4EA","F6D2B3"], M3: ["0091DA","4FB3E8","9FD6F3","EAF6FC","BFE3F6"] }[MOOD];
C.orange = ACC[0];
const IMG = (n) => __dirname + "/img" + MD + "/" + n + ".jpg";
const TH = process.env.TH || "A";
const BG = (n) => __dirname + (TH === "A" ? "/bg" + (MOOD === "M2" ? "_M2" : "") + "/" : "/bg_" + TH + "/") + n + ".jpg";
let PAGE = 1;
const LU = (n, f = "LuClipboardList") => (lu[n] ? n : f);
const LOGO_W = __dirname + "/img/logo_w.png", LOGO_N = __dirname + "/img/logo_n.png";
const SZ = JSON.parse(fs.readFileSync(__dirname + "/img/sizes.json"));

const cache = {};
async function icon(name, color) {
  const k = name + color;
  if (cache[k]) return cache[k];
  const Comp = lu[name];
  if (!Comp) throw new Error("icon " + name);
  const svg = RDS.renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: 256, strokeWidth: 1.6 }));
  const buf = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
  return (cache[k] = "image/png;base64," + buf.toString("base64"));
}
async function ic(s, name, x, y, d, color) { s.addImage({ data: await icon(name, color), x, y, w: d, h: d }); }

// cover-fit image into box
function photo(s, key, x, y, w, h, opts = {}) {
  const [iw, ih] = SZ[key];
  s.addImage({ path: IMG(key), x, y, w, h, sizing: { type: "cover", w, h }, ...opts });
}
function t(s, text, x, y, w, h, o = {}) {
  s.addText(text, { x, y, w, h, fontFace: F, fontSize: 12, color: C.ink, margin: 0, valign: "top", ...o });
}
const SH = process.env.SH || "S1";
const DG = (process.env.DG || "").split(",");
const dg = (n) => DG.includes(n) || DG.includes("1");
function dln(s, x, y, w, h, color, wt = 1.25, arrow) { const fh = w < 0, fv = h < 0; s.addShape(pres.shapes.LINE, { x: fh ? x + w : x, y: fv ? y + h : y, w: Math.abs(w), h: Math.abs(h), flipH: fh, flipV: fv, line: { color, width: wt, endArrowType: arrow } }); }
function rect(s, x, y, w, h, fill, o = {}) {
  const sq = SH === "S2";
  const card = sq && o.shadow && ["FFFFFF", "F7F3EE", "F6F3EF"].includes(fill);
  s.addShape(o.round && !sq ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE, {
    x, y, w, h, fill: { color: fill, transparency: o.tr || 0 },
    line: o.line ? { color: o.line, width: o.lw || 0.75 } : card ? { color: "CFD8E3", width: 0.75 } : { type: "none" },
    rectRadius: o.round || 0, shadow: o.shadow && !sq ? { type: "outer", color: "000000", opacity: 0.14, blur: 8, offset: 2, angle: 90 } : undefined,
  });
  if (card) s.addShape(pres.shapes.RECTANGLE, { x, y, w: Math.min(w, 1.2), h: 0.05, fill: { color: C.orange }, line: { type: "none" } });
}
function hline(s, x, y, w, color, wt = 0.75) { s.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color, width: wt } }); }
function vline(s, x, y, h, color, wt = 0.75) { s.addShape(pres.shapes.LINE, { x, y, w: 0, h, line: { color, width: wt } }); }

function header(s, num, title, dark, logo = true) {
  if (num !== "01") num = String(++PAGE).padStart(2, "0");
  const fg = dark ? C.white : C.ink;
  if (TH === "A") {
    t(s, [{ text: num, options: { bold: true, fontSize: 15 } }, { text: "   " + title, options: { bold: true, fontSize: 13 } }], 0.55, 0.26, 7.5, 0.34, { color: fg, valign: "middle" });
    rect(s, 0.55, 0.64, 0.5, 0.05, C.orange);
    hline(s, 1.05, 0.665, 5.4, dark ? "4A5262" : "CBD2DB", 0.5);
  } else if (TH === "B") {
    rect(s, 0.42, 0.24, 0.07, 0.4, C.orange);
    t(s, [{ text: num, options: { bold: true, fontSize: 15, color: C.orange } }, { text: "  |  " + title, options: { bold: true, fontSize: 13 } }], 0.6, 0.26, 7.5, 0.36, { color: fg, valign: "middle" });
    hline(s, 0.42, 0.8, 12.5, dark ? "3E4A5E" : "D9DEE5", 0.5);
    hline(s, 0.42, 7.08, 12.5, dark ? "3E4A5E" : "D9DEE5", 0.5);
    t(s, num + " / 21", 12.1, 7.12, 0.83, 0.26, { fontSize: 9, color: dark ? "9AA3B2" : C.lgray, align: "right", valign: "middle" });
  } else {
    rect(s, 0, 0, 13.333, 0.06, C.orange);
    rect(s, 0.5, 0.24, 0.5, 0.42, C.orange);
    t(s, num, 0.5, 0.24, 0.5, 0.42, { fontSize: 15, bold: true, color: C.white, align: "center", valign: "middle" });
    t(s, title, 1.12, 0.24, 7, 0.42, { fontSize: 13.5, bold: true, color: fg, valign: "middle" });
    s.addShape(pres.shapes.LINE, { x: 1.12, y: 0.72, w: 3.2, h: 0, line: { color: C.orange, width: 0.75, dashType: "sysDot" } });
  }
  if (logo) s.addImage({ path: dark ? LOGO_W : LOGO_N, x: 11.55, y: 0.3, w: 1.3, h: 0.29 });
}
// headline runs: array of [text, orange?] ; "\n" breaks allowed in text
function headline(s, parts, x, y, w, h, size, dark) {
  const runs = [];
  parts.forEach(([tx, hi]) => {
    const segs = tx.split("\n");
    segs.forEach((sg, i) => {
      runs.push({ text: sg, options: { color: hi ? C.orange : dark ? C.white : C.ink, bold: true, breakLine: i < segs.length - 1 } });
    });
  });
  t(s, runs, x, y, w, h, { fontSize: size, lineSpacingMultiple: 1.05, valign: "top" });
}
function tagPent(s, text, x, y, w, h, fill = C.orange, size = 14) {
  if (SH === "S2") s.addShape(pres.shapes.SNIP_1_RECTANGLE, { x, y, w: w - 0.1, h, fill: { color: fill }, line: { type: "none" }, rectRadius: 0.18 });
  else s.addShape(pres.shapes.PENTAGON, { x, y, w, h, fill: { color: fill }, line: { type: "none" } });
  t(s, text, x, y, w - 0.18, h, { fontSize: size, bold: true, color: C.white, align: "center", valign: "middle" });
}
function pill(s, text, x, y, w, h, fill, color = C.white, size = 11) {
  if (SH === "S2") s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { type: "none" } });
  else s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { type: "none" }, rectRadius: h / 2 });
  t(s, text, x, y, w, h, { fontSize: size, bold: true, color, align: "center", valign: "middle" });
}
function chev(s, x, y, color = C.orange, size = 18) {
  if (SH === "S2") s.addShape(pres.shapes.LINE, { x: x + 0.02, y: y + 0.2, w: 0.26, h: 0, line: { color: C.orange, width: 1.5, endArrowType: "triangle" } });
  else t(s, "›", x, y, 0.3, 0.4, { fontSize: size, color, align: "center", valign: "middle", bold: true });
}
function note(s, text) { s.addNotes(text); }
function foot(s, text, dark, x = 0.55, w = 10.5) { t(s, text, x, 7.12, w, 0.26, { fontSize: 8.5, color: dark ? "9AA3B2" : C.lgray, valign: "middle" }); }

(async () => {
  // ---------- 01 COVER
  let s = pres.addSlide(); s.background = { path: BG("s01") };
  if (TH === "A") { t(s, [{ text: "01", options: { bold: true } }, { text: "     Proposal" }], 0.6, 0.28, 4, 0.3, { fontSize: 11, color: "D8DCE2", valign: "middle" }); hline(s, 0.6, 0.66, 5.6, "4A5262", 0.5); }
  else header(s, "01", "Proposal", true, false);
  t(s, "건축물 정보통신설비 유지관리 기술제안서", 0.6, 1.2, 6.5, 0.45, { fontSize: 17, color: "E6E8EC" });
  t(s, [{ text: "BEYOND", options: { breakLine: true } }, { text: "INSPECTION" }, { text: ".", options: { color: C.orange } }], 0.6, 1.75, 7, 2.0,
    { fontSize: 60, bold: true, italic: true, color: "EDEEF0", lineSpacingMultiple: 0.92, fontFace: "Arial Black" });
  hline(s, 0.65, 4.05, 0.55, "D8DCE2", 1);
  t(s, [{ text: "점검을 넘어,", options: { breakLine: true } }, { text: "건물의 가치를 " }, { text: "관리하다.", options: { color: C.orange, bold: true } }],
    0.6, 4.3, 6, 1.1, { fontSize: 25, color: "F0F1F3", lineSpacingMultiple: 1.1 });
  s.addImage({ path: LOGO_W, x: 0.65, y: 5.75, w: 1.75, h: 0.39 });
  t(s, "제안 대상 : [고객사명]     |     제출일 : 2026. 00. 00", 0.65, 6.75, 6, 0.3, { fontSize: 11, color: "9AA3B2" });
  note(s, "표지. [고객사명]과 제출일은 발표 전 입력하세요. 메시지: 법정 점검(Inspection)을 넘어 건물의 가치를 관리한다.");

  // ---------- 02 VALUE
  s = pres.addSlide(); s.background = { path: BG("s02") };
  header(s, "02", "사업의 가치", true, false);
  rect(s, 0.6, 1.45, 0.5, 0.05, C.orange);
  headline(s, [["보이지 않는\n정보통신 인프라가\n"], ["건물의 운영", 1], ["을 지탱합니다."]], 0.6, 1.65, 7.6, 2.4, 34, true);
  t(s, "CCTV, 네트워크, 방송설비 등 정보통신설비는\n건물의 안전, 소통, 운영 효율을 책임지는\n핵심 기반 시설입니다.", 0.6, 4.35, 7, 1.3, { fontSize: 15, color: "D3D7DD", lineSpacingMultiple: 1.25 });
  rect(s, 8.75, 0, 4.583, 7.5, C.cream);
  s.addImage({ path: LOGO_N, x: 11.6, y: 0.32, w: 1.3, h: 0.29 });
if (dg("02")) {
    const vals = [["LuShieldCheck", "안전", "재난 대응 · 보안 강화"], ["LuWaypoints", "연결", "사람과 공간을 잇는 네트워크"], ["LuSettings", "운영", "시설 운영의 안정성"], ["LuChartColumn", "가치", "자산 가치 유지 · 향상"]];
    const cx = 11.04, cy = 4.15;
    const pos = [[-1.15, -1.75], [1.15, -1.75], [-1.15, 1.75], [1.15, 1.75]];
    pos.forEach(([dx, dy]) => dln(s, cx, cy, dx * 0.75, dy * 0.62, ACC[2], 2));
    s.addShape(pres.shapes.OVAL, { x: cx - 0.85, y: cy - 0.85, w: 1.7, h: 1.7, fill: { color: C.orange }, line: { color: ACC[2], width: 6 } });
    t(s, "정보통신\n인프라", cx - 0.85, cy - 0.85, 1.7, 1.7, { fontSize: 15, bold: true, color: C.white, align: "center", valign: "middle" });
    for (let i = 0; i < 4; i++) {
      const nx = cx + pos[i][0], ny = cy + pos[i][1];
      s.addShape(pres.shapes.OVAL, { x: nx - 0.42, y: ny - 0.62, w: 0.84, h: 0.84, fill: { color: C.white }, line: { color: C.orange, width: 1.5 } });
      await ic(s, vals[i][0], nx - 0.22, ny - 0.42, 0.44, C.navy);
      t(s, vals[i][1], nx - 1.0, ny + 0.27, 2.0, 0.34, { fontSize: 16, bold: true, align: "center", valign: "middle" });
      t(s, vals[i][2], nx - 1.05, ny + 0.6, 2.1, 0.3, { fontSize: 10, color: C.gray, align: "center", valign: "middle" });
    }
  } else {
  const vals = [["LuShieldCheck", "안전", "재난 대응 및 보안 강화"], ["LuWaypoints", "연결", "사람과 공간을 잇는 네트워크"], ["LuSettings", "운영", "시설 운영의 안정성 확보"], ["LuChartColumn", "가치", "건물의 자산 가치 유지 · 향상"]];
  for (let i = 0; i < 4; i++) {
    const y = 1.35 + i * 1.42;
    await ic(s, vals[i][0], 9.15, y + 0.12, 0.62, C.navy);
    t(s, vals[i][1], 10.05, y + 0.05, 3, 0.4, { fontSize: 18, bold: true, color: C.ink });
    t(s, vals[i][2], 10.05, y + 0.48, 3.1, 0.35, { fontSize: 12.5, color: C.gray });
    if (i < 3) hline(s, 9.15, y + 1.15, 3.8, "DDD5CB", 0.75);
  }
  }
    note(s, "정보통신설비가 건물 운영의 기반이라는 문제 제기. 안전·연결·운영·가치 4가지 관점.");

  // ---------- 03 LEGAL
  s = pres.addSlide(); s.background = { path: BG("s03") };
  header(s, "03", "관리 체계 및 법적 기준", true, false);
  headline(s, [["법정 기준에 따른\n체계적인 "], ["유지관리.", 1]], 0.6, 1.2, 7, 1.7, 36, true);
  t(s, "정보통신설비의 안정적 운영과 성능 유지를 위해,\n법령에 따른 점검 · 관리 체계를 제공합니다.", 0.6, 3.0, 6.6, 1.0, { fontSize: 15, color: "D3D7DD", lineSpacingMultiple: 1.25 });
if (dg("03")) {
    rect(s, 0.45, 4.45, 12.43, 2.45, C.cream, { round: 0.12 });
    const legal = [["LuClipboardList", "유지보수 · 관리점검", "연 2회 · 508항목"], ["LuActivity", "성능점검", "연 1회 · 367항목"], ["LuDatabase", "기록관리", "점검 결과 · 이력 보관"], ["LuUsers", "관리자 선임 · 신고", "관리자 선임 · 관할청 신고"]];
    const hs = [0.85, 1.15, 1.45, 1.75], fills = [ACC[2], ACC[1], C.orange, C.navy2];
    for (let i = 0; i < 4; i++) {
      const x = 0.7 + i * 3.05, w = 2.9, top = 6.72 - hs[i], dk = i >= 2;
      rect(s, x, top, w, hs[i], fills[i]);
      await ic(s, legal[i][0], x + 0.15, top + 0.12, 0.34, dk ? C.white : C.ink);
      t(s, legal[i][1], x + 0.58, top + 0.08, w - 0.65, 0.42, { fontSize: 14.5, bold: true, color: dk ? C.white : C.ink, valign: "middle" });
      t(s, legal[i][2], x + 0.18, top + 0.5, w - 0.3, 0.3, { fontSize: 11, color: dk ? "E6EEF7" : C.ink, valign: "middle" });
      t(s, "STEP " + (i + 1), x + w - 0.95, 6.72 - 0.34, 0.85, 0.28, { fontSize: 9, bold: true, color: dk ? "C9D6E6" : "3B5168", align: "right", valign: "middle" });
    }
    dln(s, 0.75, 5.6, 11.7, -0.98, C.orange, 2, "triangle");
  } else {
  rect(s, 0.45, 4.45, 12.43, 2.45, C.cream, { round: 0.12 });
  const legal = [["LuClipboardList", "유지보수 · 관리점검", "설비 상태 점검\n연 2회 · 508항목"], ["LuActivity", "성능점검", "법정 기준 정기 측정\n연 1회 · 367항목"], ["LuDatabase", "기록관리", "점검 결과 · 이력\n체계적 보관"], ["LuUsers", "관리자 선임 · 신고", "정보통신설비 관리자\n선임 및 관할청 신고"]];
  for (let i = 0; i < 4; i++) {
    const x = 0.6 + i * 3.08;
    await ic(s, legal[i][0], x + 1.18, 4.7, 0.6, C.ink);
    t(s, legal[i][1], x, 5.42, 2.8, 0.4, { fontSize: 16, bold: true, align: "center" });
    t(s, legal[i][2], x, 5.88, 2.8, 0.7, { fontSize: 12, color: C.gray, align: "center", lineSpacingMultiple: 1.15 });
    if (i < 3) { vline(s, x + 2.94, 4.75, 1.85, "DDD5CB"); chev(s, x + 2.8, 5.35, C.orange, 22); }
  }
  }
    foot(s, "근거: 과학기술정보통신부 「정보통신설비의 유지보수 · 관리 기준」 · 연간 1,383항목 = 508항목 × 연 2회 + 367항목 × 연 1회", true);
  note(s, "법정 관리 체계 4요소. 유지보수·관리점검(반기 1회, 연 2회, 508항목), 성능점검(연 1회, 367항목), 기록 보관, 관리자 선임·신고.");

  // ---------- 04 OVERVIEW
  s = pres.addSlide(); s.background = { path: BG("s04") };
  header(s, "04", "한눈에 보는 서비스", true);
  headline(s, [["점검부터 기록 · 결과서 · 도면 · 이력까지,\n"], ["건물 하나를 끝까지 관리", 1], ["해 드립니다."]], 0.6, 0.9, 9, 1.25, 28, true);
  s.addShape(pres.shapes.OVAL, { x: 3.55, y: 2.15, w: 6.23, h: 4.3, fill: { type: "none" }, line: { color: ACC[1], width: 1.5, transparency: 20, dashType: SH === "S2" ? "dash" : "solid" } });
  const ov = [
    ["01", "현장 점검", "도면과 현장을 대조해\n34종 설비를 직접 확인", "ov6", "LuClipboardList"],
    ["02", "측정 · 판정", "전문 계측장비로\n기준값과 비교해 판정", "meter", "LuGauge"],
    ["03", "현장 기록", "측정값 · 판정 · 사진을\n점검앱에 실시간 기록", "r_app", "LuSmartphone"],
    ["04", "결과 리뷰", "점검 결과를 화면으로\n담당자와 함께 확인", "r_dash", "LuMonitor"],
    ["05", "결과서", "개선 사항까지 정리한\n점검 · 종합평가보고서", "ov5", "LuFileText"],
    ["06", "도면 · 이력 관리", "2D 도면 · 설비대장 구축,\n점검 이력 지속 관리", "r_plan", "LuLayers"],
  ];
  for (let i = 0; i < 6; i++) {
    const left = i < 3, r = i % 3;
    const x = left ? 0.4 : 8.93, y = 2.3 + r * 1.42, w = 4.0, h = 1.27;
    rect(s, x, y, w, h, "F6F3EF", { round: 0.1, shadow: 1 });
    const px = left ? x + w - 1.62 : x + 0.08;
    photo(s, ov[i][3], px, y + 0.08, 1.54, h - 0.16, { rounding: false });
    const tx = left ? x + 0.15 : x + 1.75;
    pill(s, ov[i][0] + "  " + ov[i][1], tx, y + 0.12, 1.9, 0.36, C.orange, C.white, 12);
    await ic(s, ov[i][4], tx, y + 0.6, 0.42, C.ink);
    t(s, ov[i][2], tx + 0.5, y + 0.55, 1.72, 0.62, { fontSize: 10, color: C.ink, valign: "middle", lineSpacingMultiple: 1.1 });
    const dx = left ? x + w + 0.02 : x - 0.14;
    s.addShape(pres.shapes.OVAL, { x: dx, y: y + h / 2 - 0.06, w: 0.12, h: 0.12, fill: { color: ACC[2] }, line: { color: C.orange, width: 1 } });
  }
  hline(s, 0.4, 6.55, 12.53, "3B4A63", 0.5);
  tagPent(s, "제공 가치", 0.4, 6.68, 1.6, 0.5, C.orange, 14);
  const pv = [["LuShieldCheck", "안전한 시설 운영"], ["LuChartColumn", "운영 효율 향상"], ["LuLayers", "자산 가치 유지"], ["LuLeaf", "지속 가능한 관리"]];
  for (let i = 0; i < 4; i++) {
    const x = 2.35 + i * 2.7;
    await ic(s, pv[i][0], x, 6.7, 0.45, C.white);
    t(s, pv[i][1], x + 0.58, 6.68, 2.0, 0.5, { fontSize: 14, bold: true, color: C.white, valign: "middle" });
    if (i < 3) vline(s, x + 2.5, 6.75, 0.36, "4A5A75");
  }
  note(s, "서비스 전체 흐름 6단계(현장 점검→측정·판정→현장 기록→결과 리뷰→결과서→도면·이력 관리)와 제공 가치 4가지. 상세는 이후 장에서 설명.");

  // ---------- 05 SCOPE
  s = pres.addSlide(); s.background = { path: BG("s05") };
  header(s, "05", "점검 범위와 기술 역량", false, false);
  headline(s, [["경험을 기준으로 만들고,\n"], ["기준을 데이터로 증명", 1], ["합니다."]], 0.6, 0.95, 7.5, 1.55, 32, false);
  t(s, "34종 정보통신설비를 표준화된 점검항목과 전문 계측장비로\n빠짐없이, 정확하게 점검합니다.", 0.6, 2.55, 7, 0.8, { fontSize: 14, color: C.gray, lineSpacingMultiple: 1.2 });
if (dg("05")) {
    rect(s, 2.75, 3.4, 4.4, 0.72, C.navy2, { round: 0.08, shadow: 1 });
    await ic(s, "LuClipboardCheck", 2.95, 3.53, 0.46, C.white);
    t(s, [{ text: "표준 점검항목  ", options: { fontSize: 14, bold: true, color: C.white } }, { text: "875", options: { fontSize: 30, bold: true, color: C.orange } }, { text: " 개", options: { fontSize: 14, bold: true, color: C.white } }], 3.55, 3.4, 3.5, 0.72, { valign: "middle" });
    vline(s, 4.95, 4.12, 0.22, C.orange, 1.5);
    hline(s, 2.55, 4.34, 4.8, C.orange, 1.5); // children centers 2.55 / 7.35
    const kids = [["유지보수 · 관리", "508", "연 2회 · 반기 1회"], ["성능점검", "367", "연 1회 · 예방점검 58 포함"]];
    for (let k = 0; k < 2; k++) {
      const kx = 0.55 + k * 4.8;
      vline(s, kx + 2.0, 4.34, 0.18, C.orange, 1.5);
      rect(s, kx, 4.52, 4.0, 0.62, C.white, { round: 0.08, line: C.orange, lw: 1.25 });
      t(s, kids[k][0], kx + 0.15, 4.52, 1.65, 0.62, { fontSize: 13, bold: true, valign: "middle" });
      t(s, [{ text: kids[k][1], options: { fontSize: 22, bold: true, color: C.orange } }, { text: " 개", options: { fontSize: 11, bold: true } }], kx + 1.75, 4.52, 1.05, 0.62, { valign: "middle" });
      t(s, kids[k][2], kx + 2.8, 4.52, 1.15, 0.62, { fontSize: 9, lineSpacingMultiple: 1.1, color: C.gray, valign: "middle" });
    }
    t(s, "1회 점검 기준", 7.25, 3.4, 1.5, 0.72, { fontSize: 10, color: C.gray, valign: "middle" });
  } else {
  rect(s, 0.4, 3.45, 9.1, 1.65, C.navy2, { round: 0.12, shadow: 1 });
  const eq = [["508", "유지보수 · 관리 항목", "× 연 2회 (반기 1회)", "2C3F60", C.white], ["367", "성능점검 항목", "× 연 1회", "2C3F60", C.white], ["1,383", "연간 점검 항목", "1회 점검 기준 875개", C.orange, C.white]];
  for (let k = 0; k < 3; k++) {
    const ex = 0.6 + k * 2.95;
    rect(s, ex, 3.62, 2.5, 1.31, eq[k][3], { round: 0.08 });
    t(s, eq[k][0], ex + 0.15, 3.66, 2.2, 0.62, { fontSize: 32, bold: true, color: k === 2 ? C.white : C.orange, valign: "middle" });
    t(s, eq[k][1], ex + 0.15, 4.27, 2.25, 0.3, { fontSize: 12.5, bold: true, color: C.white, valign: "middle" });
    t(s, eq[k][2], ex + 0.15, 4.56, 2.25, 0.28, { fontSize: 10, color: k === 2 ? "E6F4FC" : "B8C0CC", valign: "middle" });
    if (k < 2) t(s, k === 0 ? "+" : "=", ex + 2.5, 3.62, 0.45, 1.31, { fontSize: 26, bold: true, color: C.white, align: "center", valign: "middle" });
  }
  }
  const sc = [
    ["LuServer", "34", "종", "정보통신설비", "통신 8종 · 방송 1종 · 정보 23종 · 기타 2종", "servers"],
    ["LuShieldCheck", "58", "항목", "자체 예방점검", "발열 26 · 소음 26 · 환경 3 · 조명 3\n(성능점검 367항목에 포함)", "thermo_s"],
    ["LuSettings", "12", "종", "계측장비 직접 보유", "전원 4 · 광 4 · 전파 2 · 통신방송 2\n(연 1회 교정 · 예비품 보유)", "equip"],
  ];
  for (let i = 0; i < 3; i++) {
    const x = 0.4 + i * 4.22, y = 5.35, w = 4.08, h = 1.7;
    rect(s, x, y, w, h, C.white, { round: 0.1, shadow: 1 });
    photo(s, sc[i][5], x + w - 1.45, y + 0.1, 1.35, h - 0.2);
    await ic(s, sc[i][0], x + 0.18, y + 0.2, 0.45, C.ink);
    t(s, [{ text: sc[i][1], options: { fontSize: 30, bold: true, color: C.orange } }, { text: sc[i][2], options: { fontSize: 16, bold: true, color: C.orange } }], x + 0.72, y + 0.08, 1.9, 0.62, { valign: "middle" });
    t(s, sc[i][3], x + 0.18, y + 0.74, 2.45, 0.34, { fontSize: 13.5, bold: true });
    t(s, sc[i][4], x + 0.18, y + 1.08, 2.5, 0.55, { fontSize: 9.5, color: C.gray, lineSpacingMultiple: 1.1 });
  }
  foot(s, "※ 연간 점검 항목 1,383 = 유지보수 · 관리 508항목 × 연 2회 + 성능점검 367항목 × 연 1회  ·  출처: kt MOS북부 점검앱 표준 항목, 계측장비 보유 현황", false);
  note(s, "875 = 508 + 367 (각 1회 기준). 연간으로는 508×2 + 367 = 1,383항목. 34종 = 통신 8 + 방송 1 + 정보 23 + 기타 2. 58항목 = 발열 26 + 소음 26 + 환경 3 + 조명 3, 성능점검 367항목 안에 포함(별도 추가 아님).");

  // ---------- 06 2D

  // ---------- NEW: SITE DIAGNOSIS & PLAN
  s = pres.addSlide(); s.background = { path: BG("light") };
  header(s, "xx", "현장 진단 및 점검계획 수립", false);
  headline(s, [["현장을 정확히 이해하고,\n체계적인 "], ["점검 계획", 1], ["을 세웁니다."]], 0.6, 0.95, 6.4, 1.5, 30, false);
  t(s, "도면과 현장을 대조하여 설비의 종류 · 수량 · 위치를 확인하고,\n점검 범위와 일정을 수립합니다.", 0.6, 2.5, 6.3, 0.75, { fontSize: 13.5, color: C.gray, lineSpacingMultiple: 1.2 });
  photo(s, "r_panel", 7.1, 1.0, 5.83, 4.8);
  rect(s, 0.4, 3.4, 6.5, 2.4, C.white, { round: 0.1, shadow: 1 });
  rect(s, 0.55, 3.55, 3.6, 2.1, "F3F5F8");
  photo(s, "r_plan", 0.6, 3.6, 3.5, 2.0);
  t(s, "현장 확인 항목", 4.35, 3.6, 2.4, 0.38, { fontSize: 13.5, bold: true, valign: "middle" });
  t(s, ["설비 종류 (34종 기준)", "설비 수량 · 설치 위치", "배선 · 연결 관계", "설치 환경 · 접근성"].map((v, k, a) => [{ text: "✓  ", options: { color: C.orange, bold: true } }, { text: v, options: { breakLine: k < a.length - 1 } }]).flat(), 4.35, 4.05, 2.45, 1.5, { fontSize: 11.5, lineSpacingMultiple: 1.45 });
  rect(s, 0.4, 6.05, 12.53, 0.98, C.white, { round: 0.08, shadow: 1 });
  tagPent(s, "주요 수행 과정", 0.4, 6.19, 2.1, 0.7, C.orange, 14);
  const pl = [["LuMap", "도면 검토", "기존 도면 · 자료 확인"], ["LuScanSearch", "현장 확인", "도면과 현장 대조"], ["LuClipboardList", "설비 현황 정리", "종류 · 수량 · 위치"], ["LuCalendarDays", "점검계획 수립", "범위 · 일정 · 인력"]];
  for (let i = 0; i < 4; i++) {
    const x = 2.8 + i * 2.55;
    await ic(s, LU(pl[i][0]), x, 6.29, 0.45, C.ink);
    t(s, pl[i][1], x + 0.55, 6.22, 1.85, 0.32, { fontSize: 13, bold: true, valign: "middle" });
    t(s, pl[i][2], x + 0.55, 6.53, 1.9, 0.3, { fontSize: 10, color: C.gray, valign: "middle" });
    if (i < 3) chev(s, x + 2.22, 6.33, C.lgray, 18);
  }
  note(s, "현장 진단 단계: 도면 검토 → 현장 확인 → 설비 현황 정리(종류·수량·위치) → 점검계획 수립(범위·일정·인력). 이 결과로 다음 장의 2D 도면 · 설비대장을 구축.");

  s = pres.addSlide(); s.background = { path: BG("s06") };
  header(s, "06", "현장조사 및 설비 도면 구축 (2D)", true);
  rect(s, 0.6, 0.98, 0.07, 1.05, C.orange);
  headline(s, [["건물의 설비 현황을 정확히 파악하고,\n"], ["관리의 기준이 되는 2D 도면", 1], ["을 구축합니다."]], 0.85, 0.92, 10, 1.2, 28, true);
  rect(s, 0.4, 2.35, 8.65, 4.05, C.panel, { round: 0.1, line: "3A4A66" });
  await ic(s, "LuLayers", 0.62, 2.48, 0.38, C.orange);
  t(s, [{ text: "정보통신설비 2D 평면도 ", options: { bold: true, fontSize: 15 } }, { text: "(예시)", options: { fontSize: 11 } }], 1.08, 2.45, 5, 0.42, { color: C.white, valign: "middle" });
  rect(s, 0.58, 2.98, 8.3, 3.25, C.white, { round: 0.08 });
  photo(s, "plan", 0.68, 3.08, 6.25, 3.05);
  const lg = [["LuServer", "2563EB", "통신랙 (MDF/IDF)"], ["LuCctv", "16A34A", "CCTV"], ["LuVolume2", "EA580C", "방송 (스피커)"], ["LuWifi", "7C3AED", "무선 AP"]];
  for (let i = 0; i < lg.length; i++) {
    const y = 3.18 + i * 0.5;
    if (!lu[lg[i][0]]) lg[i][0] = "LuSpeaker";
    await ic(s, lg[i][0], 7.05, y, 0.32, lg[i][1]);
    t(s, lg[i][2], 7.45, y - 0.02, 1.4, 0.36, { fontSize: 10, valign: "middle" });
  }
  const ln = [["2563EB", "통신 배선", 0], ["7C3AED", "방송 배선", 0], ["EA580C", "전원 배선", 1]];
  for (let i = 0; i < 3; i++) {
    const y = 5.32 + i * 0.28;
    s.addShape(pres.shapes.LINE, { x: 7.05, y: y + 0.12, w: 0.32, h: 0, line: { color: ln[i][0], width: 2, dashType: ln[i][2] ? "dash" : "solid" } });
    t(s, ln[i][1], 7.45, y, 1.4, 0.26, { fontSize: 10, valign: "middle" });
  }
  rect(s, 9.25, 2.35, 3.68, 4.05, C.panel, { round: 0.1, line: "3A4A66" });
  await ic(s, "LuClipboardList", 9.45, 2.48, 0.38, C.orange);
  t(s, [{ text: "설비대장 ", options: { bold: true, fontSize: 15 } }, { text: "(예시)", options: { fontSize: 11 } }], 9.9, 2.45, 2.8, 0.42, { color: C.white, valign: "middle" });
  photo(s, "mdf", 9.42, 3.0, 1.15, 1.15);
  const kv = [["설비명", "주배선반 (MDF)"], ["위치", "3F · MDF실"], ["수량", "1식"], ["주요기능", "기간통신 배선 수용"]];
  kv.forEach((r, i) => {
    t(s, r[0], 10.68, 3.0 + i * 0.29, 0.75, 0.27, { fontSize: 9.5, bold: true, color: "C9D2E0", valign: "middle" });
    t(s, r[1], 11.45, 3.0 + i * 0.29, 1.45, 0.27, { fontSize: 9.5, color: C.white, valign: "middle" });
  });
  const hdrO = { bold: true, color: C.white, fill: { color: "2A3B58" }, align: "center" };
  const rows = [["No", "설비명", "위치", "수량"].map((x) => ({ text: x, options: hdrO })),
    ...[["1", "통신랙 (MDF)", "3F MDF실", "1"], ["2", "서버랙", "3F 서버실", "4"], ["3", "CCTV", "3F 복도/공용부", "12"], ["4", "방송 (스피커)", "각 층 공용부", "8"], ["5", "무선 AP", "사무공간", "6"]]
      .map((r) => r.map((x) => ({ text: x, options: { color: "E6EAF0", align: "center" } })))];
  s.addTable(rows, { x: 9.42, y: 4.35, w: 3.35, colW: [0.4, 1.1, 1.3, 0.55], rowH: 0.31, fontFace: F, fontSize: 9, border: { type: "solid", color: "3A4A66", pt: 0.5 }, fill: { color: C.panel }, margin: 0.02 });
  hline(s, 0.4, 6.58, 12.53, "34445F", 0.5);
  const b6 = [["LuMapPin", "설비 위치 파악"], ["LuWaypoints", "연결 관계 확인"], ["LuLayers", "관리자료 확보"]];
  for (let i = 0; i < 3; i++) {
    const x = 1.6 + i * 4.0;
    await ic(s, b6[i][0], x, 6.72, 0.5, C.orange);
    t(s, b6[i][1], x + 0.65, 6.7, 2.8, 0.55, { fontSize: 17, bold: true, color: C.white, valign: "middle" });
    if (i < 2) vline(s, x + 3.3, 6.78, 0.4, "4A5A75");
  }
  note(s, "현장조사 후 2D 평면도와 설비대장을 구축해 관리의 기준 자료로 제공. 도면·대장 내용은 예시 화면이며 실제 건물 기준으로 작성.");

  // ---------- 07 JUDGE
  s = pres.addSlide(); s.background = { path: BG("light") };
  header(s, "07", "현장 점검과 판정", false);
  headline(s, [["설비마다 다른 기준, "], ["측정값으로 판단", 1], ["하는 설비의 상태."]], 0.6, 0.95, 11, 0.7, 28, false);
  t(s, "주요 설비를 전문 계측장비로 측정하고, 기준값과 비교해 적합 여부를 판정합니다.", 0.6, 1.68, 11, 0.4, { fontSize: 14, color: C.gray });
  const jd = [["LuZap", "접지저항 측정", "접지설비의 유효성 및 안전성 확인", "j1", "≤ 10 Ω", "2.7 Ω"],
    ["LuShare2", "광 수신 레벨 측정", "광통신 신호의 세기 및 품질 확인", "j2", "-10 ~ -3 dBm", "-6.8 dBm"],
    ["LuRadioTower", "방송 공동수신 측정", "TV 방송 신호의 수신 레벨 확인", "j3", "57 ~ 80 dBμV", "72.5 dBμV"]];
  for (let i = 0; i < 3; i++) {
    const x = 0.4 + i * 4.22, y = 2.3, w = 4.08;
    rect(s, x, y, w, 3.7, C.white, { round: 0.08, shadow: 1 });
    photo(s, jd[i][3], x, y + 0.72, w, 2.05);
    rect(s, x, y, w, 0.75, C.navy2);
    await ic(s, jd[i][0], x + 0.15, y + 0.14, 0.46, C.white);
    t(s, jd[i][1], x + 0.72, y + 0.07, 3.3, 0.36, { fontSize: 15, bold: true, color: C.white, valign: "middle" });
    t(s, jd[i][2], x + 0.72, y + 0.41, 3.3, 0.28, { fontSize: 10, color: "C9D2E0", valign: "middle" });
    t(s, "판정 기준", x + 0.15, y + 2.88, 1.6, 0.25, { fontSize: 9.5, color: C.gray });
    t(s, jd[i][4], x + 0.15, y + 3.12, 1.6, 0.45, { fontSize: 15, bold: true, color: C.orange, valign: "middle" });
    vline(s, x + 1.72, y + 2.92, 0.62, C.line);
    t(s, "측정값(예시)", x + 1.85, y + 2.88, 1.3, 0.25, { fontSize: 9.5, color: C.gray });
    t(s, jd[i][5], x + 1.85, y + 3.12, 1.3, 0.45, { fontSize: 15, bold: true, color: C.ink, valign: "middle" });
    pill(s, "✓ 적합", x + 3.08, y + 3.08, 0.85, 0.38, C.green, C.white, 11);
  }
  rect(s, 0.4, 6.2, 12.53, 0.82, C.white, { round: 0.08, shadow: 1 });
  tagPent(s, "점검 · 판정 절차", 0.4, 6.36, 2.0, 0.5, C.navy, 13);
if (dg("07")) {
    const pr7 = [["기준값 확인", "설비별 점검 기준 검토"], ["현장 계측", "전문 장비로 실측"], ["적합 여부 판정", "기준값과 비교해 판정"], ["앱 기록", "측정값 · 사진 저장"]];
    hline(s, 3.0, 6.6, 8.3, C.orange, 3);
    for (let i = 0; i < 4; i++) {
      const cx = 3.3 + i * 2.6;
      s.addShape(pres.shapes.OVAL, { x: cx - 0.15, y: 6.45, w: 0.3, h: 0.3, fill: { color: i === 3 ? C.orange : C.white }, line: { color: C.orange, width: 2 } });
      t(s, String(i + 1), cx - 0.15, 6.45, 0.3, 0.3, { fontSize: 9, bold: true, color: i === 3 ? C.white : C.orange, align: "center", valign: "middle" });
      t(s, pr7[i][0], cx + 0.25, 6.24, 2.1, 0.3, { fontSize: 12.5, bold: true, valign: "middle" });
      t(s, pr7[i][1], cx + 0.25, 6.66, 2.2, 0.28, { fontSize: 9.5, color: C.gray, valign: "middle" });
    }
  } else {
  const pr7 = [["LuFileSearch", "기준값 확인", "설비별 점검 기준 검토"], ["LuGauge", "현장 계측", "전문 장비로 실측"], ["LuShieldCheck", "적합 여부 판정", "기준값과 비교해 판정"], ["LuSmartphone", "앱 기록", "측정값 · 판정 · 위치 사진 저장"]];
  for (let i = 0; i < 4; i++) {
    const x = 2.65 + i * 2.6;
    await ic(s, pr7[i][0], x, 6.4, 0.45, C.ink);
    t(s, pr7[i][1], x + 0.55, 6.32, 1.95, 0.32, { fontSize: 12.5, bold: true, valign: "middle" });
    t(s, pr7[i][2], x + 0.55, 6.62, 2.0, 0.3, { fontSize: 9.5, color: C.gray, valign: "middle" });
    if (i < 3) chev(s, x + 2.3, 6.42, C.lgray, 18);
  }
  }
    foot(s, "※ 판정 기준은 설비 · 규격별 적용 기준에 따르며, 측정값은 예시입니다.", false);
  note(s, "측정 사례 3종(접지저항, 광 수신 레벨, 방송 공동수신). 판정 기준 수치는 설비·규격에 따라 다를 수 있으므로 현장 적용 기준으로 확인. 측정값은 예시.");


  // ---------- NEW: PRECISE MEASUREMENT CASE
  s = pres.addSlide(); s.background = { color: "172235" };
  header(s, "xx", "정밀 계측 및 상태 판정", true);
  rect(s, 0.6, 1.0, 0.5, 0.05, C.orange);
  headline(s, [["측정값으로\n설비의 상태를\n"], ["객관적으로 판단", 1], ["합니다."]], 0.6, 1.2, 6.1, 2.1, 32, true);
  t(s, "전기설비의 안전성을 확인하기 위해 정해진 기준에 따라\n정밀 계측을 수행하고, 측정값을 근거로 적합 여부를 판정합니다.", 0.6, 3.45, 6.2, 0.75, { fontSize: 13, color: "D3D7DD", lineSpacingMultiple: 1.25 });
  photo(s, "meter", 6.95, 1.0, 2.85, 3.25);
  photo(s, "ground", 9.95, 1.0, 2.98, 3.25);
  t(s, "접지저항계 정밀 계측", 6.95, 4.28, 2.85, 0.25, { fontSize: 9.5, color: "AEB7C4" });
  t(s, "현장 접지저항 측정 (당사 직원)", 9.95, 4.28, 2.98, 0.25, { fontSize: 9.5, color: "AEB7C4" });
  rect(s, 0.4, 4.7, 12.53, 2.3, C.cream, { round: 0.1 });
  rect(s, 0.4, 4.7, 2.0, 2.3, C.navy2, { round: 0.1 });
  rect(s, 2.1, 4.7, 0.3, 2.3, C.navy2);
  t(s, "접지저항\n측정 사례", 0.4, 4.7, 2.0, 2.3, { fontSize: 17, bold: true, color: C.white, align: "center", valign: "middle", lineSpacingMultiple: 1.2 });
  const mc = [["LuClipboardList", "판정 기준", "10 Ω 이하", C.orange], ["LuGauge", "실측 결과", "2.7 Ω", C.orange], ["LuShieldCheck", "판정", "적합", C.green]];
  for (let i = 0; i < 3; i++) {
    const x = 2.6 + i * 1.95;
    await ic(s, mc[i][0], x + 0.7, 4.95, 0.5, i === 2 ? C.green : C.ink);
    t(s, mc[i][1], x, 5.55, 1.9, 0.35, { fontSize: 13, bold: true, align: "center", valign: "middle" });
    t(s, mc[i][2], x, 5.92, 1.9, 0.6, { fontSize: 24, bold: true, color: mc[i][3], align: "center", valign: "middle" });
    vline(s, x + 1.95, 5.0, 1.7, "DDD5CB");
  }
  await ic(s, "LuSettings", 8.65, 5.0, 0.34, C.ink);
  t(s, "측정 개요", 9.08, 4.97, 2, 0.4, { fontSize: 14, bold: true, valign: "middle" });
  t(s, [["측정 장비", "HIOKI FT6031-50"], ["측정 위치", "본관 접지단자 (PE)"], ["측정 방법", "3극법 (보조접지봉 사용)"]].map(([a, b], k) => [{ text: "·  " + a + "   ", options: { bold: true, color: C.gray } }, { text: b, options: { bold: true, breakLine: k < 2 } }]).flat(), 8.65, 5.45, 4.2, 1.3, { fontSize: 12, lineSpacingMultiple: 1.55 });
  foot(s, "※ 판정 기준은 설비 · 규격별 적용 기준에 따르며, 측정 사례의 수치는 예시입니다.", true);
  note(s, "접지저항 정밀 계측 사례. 기준 10Ω 이하, 실측 2.7Ω → 적합. 장비 HIOKI FT6031-50, 본관 접지단자(PE), 3극법. 수치는 예시.");

  // ---------- 08 PREVENT
  s = pres.addSlide(); s.background = { path: BG("plain") };
  header(s, "08", "자체 예방점검", false);
  headline(s, [["법정 점검을 넘어,\n"], ["이상 징후를 미리 발견", 1], ["합니다."]], 0.6, 0.95, 6.4, 1.45, 30, false);
  t(s, "자체 예방점검(58항목)으로 잠재적인 이상을 조기에 확인해\n장애와 운영 중단을 예방합니다.", 0.6, 2.42, 6.3, 0.75, { fontSize: 13.5, color: C.gray, lineSpacingMultiple: 1.2 });
  photo(s, "thermo_eng", 0, 3.2, 6.7, 2.75);
  pill(s, "열화상 카메라 예방점검", 0.3, 3.35, 2.5, 0.36, C.navy, C.white, 10.5);
  rect(s, 7.0, 1.0, 5.93, 4.35, C.white, { round: 0.1, shadow: 1 });
  pill(s, "점검 사례 (예시)", 7.2, 1.18, 1.75, 0.4, C.orange, C.white, 12);
  t(s, "분전반 접속부 온도 점검", 9.1, 1.18, 3.6, 0.4, { fontSize: 16, bold: true, valign: "middle" });
  photo(s, "th_ok", 7.2, 1.75, 2.7, 2.0);
  photo(s, "th_ng", 10.08, 1.75, 2.65, 2.0);
  s.addShape(pres.shapes.OVAL, { x: 9.71, y: 2.52, w: 0.46, h: 0.46, fill: { color: C.white }, line: { color: C.line, width: 0.75 } });
  chev(s, 9.79, 2.55, C.ink, 18);
  rect(s, 7.2, 3.92, 3.65, 1.25, "F3F5F8", { round: 0.08 });
  t(s, "온도차\n(ΔT)", 7.3, 3.98, 0.8, 1.1, { fontSize: 12, bold: true, valign: "middle", align: "center" });
  vline(s, 8.15, 4.08, 0.95, C.line);
  t(s, [{ text: "기준", options: { fontSize: 9.5, color: C.gray, breakLine: true } }, { text: "≤ 40 ℃", options: { fontSize: 17, bold: true, color: C.orange, breakLine: true } }, { text: "(부하 상태 고려)", options: { fontSize: 8.5, color: C.gray } }], 8.25, 4.0, 1.25, 1.1, { valign: "middle" });
  vline(s, 9.5, 4.08, 0.95, C.line);
  t(s, [{ text: "측정값", options: { fontSize: 9.5, color: C.gray, breakLine: true } }, { text: "44.8 ℃", options: { fontSize: 17, bold: true, color: C.orange, breakLine: true } }, { text: "(78.4 ℃ − 33.6 ℃)", options: { fontSize: 8.5, color: C.gray } }], 9.6, 4.0, 1.25, 1.1, { valign: "middle" });
  rect(s, 11.0, 3.92, 1.73, 1.25, C.orange, { round: 0.08 });
  await ic(s, "LuTriangleAlert", 11.12, 4.05, 0.34, C.white);
  t(s, "조치 권고", 11.5, 4.02, 1.2, 0.36, { fontSize: 13, bold: true, color: C.white, valign: "middle" });
  t(s, "접속부 체결 상태\n확인 및 보수", 11.12, 4.45, 1.55, 0.6, { fontSize: 10, color: C.white, lineSpacingMultiple: 1.1 });
  rect(s, 0.3, 5.7, 8.4, 1.55, C.white, { round: 0.1, shadow: 1 });
  t(s, "자체 예방점검", 0.55, 5.82, 2.2, 0.35, { fontSize: 14, bold: true });
  t(s, [{ text: "58", options: { fontSize: 34, bold: true, color: C.orange } }, { text: "항목", options: { fontSize: 18, bold: true, color: C.orange } }], 0.55, 6.12, 2.2, 0.65, { valign: "middle" });
  t(s, "성능점검 367항목에 포함", 0.55, 6.8, 2.3, 0.3, { fontSize: 10, color: C.gray });
  vline(s, 2.9, 5.9, 1.15, C.line);
  t(s, [{ text: "주요 예방점검 항목 ", options: { bold: true } }, { text: "(예시)", options: { fontSize: 9.5 } }], 3.05, 5.78, 4, 0.3, { fontSize: 11.5 });
  const pv8 = [["LuThermometer", "이상 발열", "(26항목)"], ["LuActivity", "이상 소음", "(26항목)"], ["LuSettings", "설치 환경", "(3항목)"], ["LuLightbulb", "조명", "(3항목)"]];
  for (let i = 0; i < 4; i++) {
    const x = 3.05 + i * 1.4;
    await ic(s, pv8[i][0], x + 0.45, 6.12, 0.4, C.ink);
    t(s, [{ text: pv8[i][1], options: { bold: true, breakLine: true } }, { text: pv8[i][2], options: { fontSize: 9.5, color: C.gray } }], x, 6.55, 1.3, 0.6, { fontSize: 11.5, align: "center" });
  }
  rect(s, 8.95, 5.55, 3.98, 1.7, ACC[3], { round: 0.1, line: ACC[4] });
  await ic(s, "LuShieldCheck", 9.12, 5.68, 0.4, C.orange);
  t(s, "기대 효과", 9.6, 5.68, 2, 0.4, { fontSize: 15, bold: true, color: C.orange, valign: "middle" });
  t(s, ["설비 이상 조기 발견 및 선제 조치", "장애 · 서비스 중단 리스크 감소", "설비 수명 연장 및 유지비 절감"].map((x, i) => ({ text: x, options: { bullet: { code: "2713" }, breakLine: i < 2 } })), 9.15, 6.15, 3.7, 1.0, { fontSize: 11, color: C.ink, lineSpacingMultiple: 1.2 });
  note(s, "자체 예방점검 58항목(발열 26, 소음 26, 환경 3, 조명 3)은 성능점검 367항목 안에서 추가로 확인하는 측정. 열화상 사례와 온도차 기준은 예시이며 실제 판정은 부하 상태를 고려해 현장 확인.");

  // ---------- NEW: DIGITAL FIELD RECORD
  s = pres.addSlide(); s.background = { path: BG("plain") };
  header(s, "xx", "디지털 현장기록", false);
  headline(s, [["점검의 모든 과정을\n현장에서 "], ["디지털로 기록", 1], ["합니다."]], 0.6, 0.95, 6.3, 1.5, 30, false);
  t(s, "점검 결과를 모바일로 실시간 기록하여\n측정값, 판정, 사진 등 객관적인 증거를 남깁니다.", 0.6, 2.5, 6.2, 0.75, { fontSize: 13.5, color: C.gray, lineSpacingMultiple: 1.2 });
  rect(s, 0.5, 3.35, 4.2, 2.45, C.navy2, { round: 0.06 });
  photo(s, "lt_result", 0.56, 3.41, 4.08, 2.08);
  t(s, "점검 결과 화면 (실제 시스템 시연)", 0.6, 5.5, 4.0, 0.27, { fontSize: 9.5, bold: true, color: C.white, valign: "middle" });
  rect(s, 4.8, 3.5, 2.05, 2.2, C.white, { round: 0.1, shadow: 1 });
  t(s, ["현장 즉시 입력", "위치 · 사진 저장", "기록 자동 누적", "휴대폰 · 태블릿 · PC"].map((v, k, a) => [{ text: "✓ ", options: { color: C.orange, bold: true } }, { text: v, options: { breakLine: k < a.length - 1 } }]).flat(), 4.95, 3.6, 1.85, 2.0, { fontSize: 11.5, bold: true, valign: "middle", lineSpacingMultiple: 1.6 });
  rect(s, 7.05, 1.0, 5.88, 4.75, C.navy2, { round: 0.1, shadow: 1 });
  photo(s, "r_app", 7.2, 1.15, 5.58, 3.85);
  await ic(s, "LuMonitorSmartphone", 7.25, 5.15, 0.36, C.white).catch(() => {});
  t(s, "kt MOS북부 정보통신설비 점검 시스템 화면", 7.7, 5.1, 5.1, 0.45, { fontSize: 12, bold: true, color: C.white, valign: "middle" });
  rect(s, 0.4, 6.05, 12.53, 0.98, C.white, { round: 0.08, shadow: 1 });
  tagPent(s, "기록 항목", 0.4, 6.19, 2.1, 0.7, C.orange, 14);
  const rc = [["LuGauge", "측정값", "예: 2.7 Ω"], ["LuShieldCheck", "판정 결과", "적합 / 부적합"], ["LuImage", "현장 사진", "설비 · 측정 위치"], ["LuFileText", "점검 이력", "일시 · 담당자"]];
  for (let i = 0; i < 4; i++) {
    const x = 2.8 + i * 2.55;
    await ic(s, LU(rc[i][0]), x, 6.29, 0.45, C.ink);
    t(s, rc[i][1], x + 0.55, 6.22, 1.85, 0.32, { fontSize: 13, bold: true, valign: "middle" });
    t(s, rc[i][2], x + 0.55, 6.53, 1.9, 0.3, { fontSize: 10, color: C.gray, valign: "middle" });
    if (i < 3) vline(s, x + 2.35, 6.25, 0.6, C.line);
  }
  note(s, "현장 기록 4요소: 측정값, 판정 결과, 현장 사진(설비·측정 위치), 점검 이력(일시·담당자). 오른쪽은 실제 점검 시스템 화면.");

  // ---------- 09 REVIEW
  s = pres.addSlide(); s.background = { path: BG("s09") };
  header(s, "09", "결과 리뷰", false);
  headline(s, [["점검 결과를 전달하는 데 그치지 않고,\n"], ["고객과 함께 검토", 1], ["합니다."]], 0.6, 0.95, 8, 1.4, 30, false);
  rect(s, 0.6, 2.5, 0.05, 1.0, C.orange);
  t(s, "측정 결과를 한눈에 확인하고,\n보완 필요 여부와 관리 방향을\n고객과 함께 검토합니다.", 0.8, 2.45, 4.6, 1.1, { fontSize: 14, color: C.gray, lineSpacingMultiple: 1.25 });
  rect(s, 0.6, 3.75, 4.75, 2.62, "1F2733", { round: 0.06, shadow: 1 });
  photo(s, "r_dash", 0.68, 3.83, 4.59, 2.46);
  pill(s, "실제 점검 시스템 결과 화면", 0.75, 3.92, 2.3, 0.32, C.orange, C.white, 9.5);
  rect(s, 5.55, 1.95, 7.55, 4.35, "1F2733", { round: 0.08, shadow: 1 });
  rect(s, 5.67, 2.07, 7.31, 4.11, "F2F4F7");
  rect(s, 5.67, 2.07, 7.31, 0.45, C.navy);
  s.addImage({ path: LOGO_W, x: 5.85, y: 2.17, w: 1.1, h: 0.25 });
  t(s, "|   점검 결과 리뷰", 7.05, 2.07, 3, 0.45, { fontSize: 11, bold: true, color: C.white, valign: "middle" });
  const kp = [["LuChartColumn", "측정 건수", "315", "건"], ["LuCircleCheck", "점검 항목 통과율", "98.3", "%"], ["LuTriangleAlert", "보완 필요", "11", "건"], ["LuLayers", "점검 설비", "34", "종"]];
  for (let i = 0; i < 4; i++) {
    const x = 5.8 + i * 1.79;
    rect(s, x, 2.65, 1.68, 0.92, C.white, { round: 0.06 });
    await ic(s, kp[i][0], x + 0.1, 2.85, 0.42, C.ink);
    t(s, kp[i][1], x + 0.58, 2.7, 1.1, 0.3, { fontSize: 9, bold: true, color: C.gray, valign: "middle" });
    t(s, [{ text: kp[i][2], options: { fontSize: 20, bold: true } }, { text: kp[i][3], options: { fontSize: 11, bold: true } }], x + 0.58, 2.98, 1.1, 0.5, { color: C.orange, valign: "middle" });
  }
  // gauge-like doughnuts
  const gcard = (x, title, val, pct, col, sub) => {
    rect(s, x, 3.7, 2.3, 2.35, C.white, { round: 0.06 });
    t(s, title, x + 0.12, 3.77, 2.1, 0.3, { fontSize: 11, bold: true });
    s.addChart(pres.charts.DOUGHNUT, [{ name: "v", labels: ["a", "b"], values: [pct, 100 - pct] }], { x: x + 0.45, y: 4.05, w: 1.4, h: 1.4, holeSize: 72, chartColors: [col, "E3E7EC"], showLegend: false, showValue: false, showLabel: false, dataBorder: { pt: 0.5, color: "FFFFFF" } });
    t(s, val, x + 0.45, 4.55, 1.4, 0.4, { fontSize: 15, bold: true, align: "center", valign: "middle" });
    pill(s, sub, x + 0.2, 5.55, 1.9, 0.34, "EEF0F3", C.gray, 9);
  };
  gcard(5.8, "접지저항 최고값", "3.9 Ω", 39, C.green, "참고기준 10 Ω 이하");
  gcard(8.18, "점검 항목 통과율", "98.3%", 98.3, C.orange, "658개 중 647개 통과");
  rect(s, 10.56, 3.7, 2.3, 2.35, C.white, { round: 0.06 });
  t(s, "보완 필요 11건 분야별", 10.68, 3.77, 2.1, 0.3, { fontSize: 11, bold: true });
  s.addChart(pres.charts.BAR, [{ name: "건", labels: ["접지저항", "조도", "단자함 고정", "케이블 공간", "저장공간"], values: [3, 3, 3, 1, 1] }],
    { x: 10.6, y: 4.05, w: 2.22, h: 1.95, barDir: "bar", chartColors: [C.orange], catAxisLabelFontSize: 8, catAxisLabelFontFace: F, valAxisHidden: true, valGridLine: { style: "none" }, showValue: true, dataLabelFontSize: 8, dataLabelColor: C.ink, catAxisOrientation: "maxMin", barGapWidthPct: 60, catAxisLineShow: false });
  t(s, "※ 화면 구성은 소개용 예시이며, 수치는 실제 점검 결과(건물 1개 동) 기준", 7.6, 6.3, 5.4, 0.25, { fontSize: 8.5, color: C.lgray, align: "right" });
  rect(s, 0.3, 6.6, 12.73, 0.72, C.white, { round: 0.1, shadow: 1 });
  pill(s, "결과 리뷰 프로세스", 0.45, 6.74, 2.2, 0.44, C.navy, C.white, 12.5);
  const pr9 = [["LuSearch", "기준 밖 항목 확인"], ["LuSettings", "원인 분석"], ["LuMapPin", "위치 확인"], ["LuClipboardCheck", "다음 조치 (보완)"]];
  for (let i = 0; i < 4; i++) {
    const x = 3.0 + i * 2.55;
    await ic(s, pr9[i][0], x, 6.76, 0.4, C.ink);
    t(s, pr9[i][1], x + 0.5, 6.7, 1.9, 0.52, { fontSize: 12.5, bold: true, valign: "middle" });
    if (i < 3) chev(s, x + 2.15, 6.76, C.lgray, 18);
  }
  note(s, "결과 리뷰 화면 구성 예시. 수치는 실제 점검 1개 동 결과: 측정 315건, 점검 항목 658개 중 647개 기준 통과(98.3%), 보완 필요 11건(접지저항 초과 3, 조도 미달 3, 단자함 고정 불량 3, 케이블 수용공간 부족 1, 저장공간 관리 1).");

  // ---------- 10 ANALYSIS
  s = pres.addSlide(); s.background = { path: BG("light") };
  header(s, "10", "점검 결과 분석", false);
  headline(s, [["데이터로 원인을 찾고,\n실행 가능한 "], ["관리 방안을 제시", 1], ["합니다."]], 0.6, 0.95, 6.8, 1.35, 28, false);
  t(s, "측정 데이터를 기반으로 이상 원인과 개선 우선순위를 분석하여,\n설비의 안정적 운영과 유지관리 의사결정을 지원합니다.", 0.6, 2.32, 6.8, 0.65, { fontSize: 12, color: C.gray, lineSpacingMultiple: 1.2 });
  rect(s, 7.4, 1.0, 5.53, 1.2, C.white, { round: 0.1, shadow: 1 });
  const pr10 = [["LuClipboardCheck", "상태 평가", "정상 · 주의 · 불량"], ["LuListOrdered", "개선 우선순위", "긴급 · 단기 · 중장기"], ["LuWrench", "개선 권고안", "보수 · 교체 · 보강"], ["LuCalendarClock", "후속 관리 계획", "일정 · 비용 · 효과"]];
  for (let i = 0; i < 4; i++) {
    const x = 7.5 + i * 1.36;
    if (!lu[pr10[i][0]]) pr10[i][0] = "LuClipboardList";
    await ic(s, pr10[i][0], x + 0.08, 1.1, 0.36, C.ink);
    t(s, pr10[i][1], x + 0.05, 1.5, 1.3, 0.3, { fontSize: 10.5, bold: true });
    t(s, pr10[i][2], x + 0.05, 1.78, 1.3, 0.3, { fontSize: 8.5, color: C.gray });
    if (i < 3) vline(s, x + 1.33, 1.15, 0.9, C.line);
  }
  rect(s, 0.4, 3.15, 6.95, 4.05, "1F2733", { round: 0.08, shadow: 1 });
  rect(s, 0.5, 3.25, 6.75, 3.85, "F6F7F9");
  rect(s, 0.5, 3.25, 6.75, 0.42, C.navy);
  s.addImage({ path: LOGO_W, x: 0.65, y: 3.34, w: 1.05, h: 0.24 });
  t(s, "|   점검 결과 분석", 1.8, 3.25, 3, 0.42, { fontSize: 11, bold: true, color: C.white, valign: "middle" });
if (dg("10")) {
    rect(s, 0.62, 3.78, 3.0, 3.2, C.white, { round: 0.06 });
    t(s, [{ text: "점검 결과 깔때기  ", options: { bold: true } }, { text: "통과율 98.3%", options: { fontSize: 9, bold: true, color: C.orange } }], 0.72, 3.82, 2.8, 0.28, { fontSize: 10.5 });
    const fn = [["점검 항목", "658", "개", ACC[3], C.ink], ["기준 통과", "647", "개", ACC[2], C.ink], ["보완 필요", "11", "건", C.orange, C.white], ["보완 분야", "5", "개", C.navy2, C.white]];
    for (let i = 0; i < 4; i++) {
      const fw = 2.8 - i * 0.42, fx = 0.72 + i * 0.21, fy = 4.2 + i * 0.68;
      s.addShape(pres.shapes.TRAPEZOID, { x: fx, y: fy, w: fw, h: 0.62, fill: { color: fn[i][3] }, line: { type: "none" }, rotate: 180 });
      t(s, [{ text: fn[i][0] + "  ", options: { fontSize: 9, bold: true } }, { text: fn[i][1], options: { fontSize: 16, bold: true } }, { text: fn[i][2], options: { fontSize: 9, bold: true } }], fx, fy, fw, 0.62, { color: fn[i][4], align: "center", valign: "middle" });
    }
    rect(s, 3.72, 3.78, 3.41, 3.2, C.white, { round: 0.06 });
    t(s, [{ text: "보완 필요 11건 ", options: { bold: true } }, { text: "· 급한 정도", options: { fontSize: 8.5, color: C.gray } }], 3.82, 3.82, 3.2, 0.28, { fontSize: 10.5 });
    const ur = [["접지 불량 (전기 안전)", 3, "긴급", C.red], ["설비실 조명 어두움", 3, "중요", "E0A100"], ["단자함 고정 불량", 3, "중요", "E0A100"], ["케이블 넣을 공간 부족", 1, "일반", C.green], ["저장공간 관리 필요", 1, "일반", C.green]];
    ur.forEach(([nm, n, lv, col], r) => {
      const ry = 4.22 + r * 0.5;
      if (r % 2 === 0) rect(s, 3.78, ry, 3.29, 0.44, "F4F6F9");
      t(s, nm, 3.85, ry, 1.58, 0.44, { fontSize: 8.8, bold: true, valign: "middle" });
      for (let q = 0; q < 3; q++) rect(s, 5.45 + q * 0.2, ry + 0.13, 0.17, 0.18, q < n ? col : "FFFFFF", { line: q < n ? undefined : "CFD6DE", lw: 0.5 });
      t(s, n + "건", 6.07, ry, 0.38, 0.44, { fontSize: 9, bold: true, color: col, valign: "middle" });
      pill(s, lv, 6.47, ry + 0.09, 0.55, 0.26, col, C.white, 8.5);
    });
    t(s, "위험한 것부터 정비 후 같은 자리 재측정", 3.82, 6.7, 3.2, 0.24, { fontSize: 8.5, color: C.gray, valign: "middle" });
  } else {
  const k10 = [["점검 항목", "658", "개", C.ink], ["기준 통과", "647", "개", C.green], ["보완 필요", "11", "건", C.orange], ["보완 분야", "5", "개", C.ink]];
  for (let i = 0; i < 4; i++) {
    const x = 0.62 + i * 1.64;
    rect(s, x, 3.78, 1.55, 0.78, C.white, { round: 0.06 });
    t(s, k10[i][0], x + 0.1, 3.82, 1.4, 0.26, { fontSize: 9, bold: true, color: C.gray });
    t(s, [{ text: k10[i][1], options: { fontSize: 19, bold: true } }, { text: " " + k10[i][2], options: { fontSize: 10, bold: true } }], x + 0.1, 4.06, 1.4, 0.45, { color: k10[i][3], valign: "middle" });
  }
  rect(s, 0.62, 4.68, 2.75, 2.3, C.white, { round: 0.06 });
  t(s, "설비별 점검 결과", 0.72, 4.72, 2.5, 0.28, { fontSize: 10.5, bold: true });
  s.addChart(pres.charts.DOUGHNUT, [{ name: "r", labels: ["통과", "보완"], values: [647, 11] }], { x: 0.72, y: 5.05, w: 1.6, h: 1.6, holeSize: 70, chartColors: [C.green, C.orange], showLegend: false, showValue: false, showLabel: false, dataBorder: { pt: 0.5, color: "FFFFFF" } });
  t(s, [{ text: "통과율", options: { fontSize: 8.5, color: C.gray, breakLine: true } }, { text: "98.3%", options: { fontSize: 14, bold: true } }], 0.72, 5.55, 1.6, 0.6, { align: "center", valign: "middle" });
  t(s, [{ text: "● ", options: { color: C.green } }, { text: "통과 647건", options: { breakLine: true } }, { text: "(98.3%)", options: { color: C.gray, breakLine: true } }, { text: " ", options: { breakLine: true } },
    { text: "● ", options: { color: C.orange } }, { text: "보완 11건", options: { breakLine: true } }, { text: "(1.7%)", options: { color: C.gray } }], 2.35, 5.15, 1.0, 1.6, { fontSize: 9 });
  rect(s, 3.47, 4.68, 3.66, 2.3, C.white, { round: 0.06 });
  t(s, [{ text: "보완 필요 Top 5 ", options: { bold: true } }, { text: "(건수)", options: { fontSize: 8.5, color: C.gray } }], 3.57, 4.72, 3.4, 0.28, { fontSize: 10.5 });
  s.addChart(pres.charts.BAR, [{ name: "건", labels: ["접지저항 초과", "조도 미달", "단자함 고정 불량", "케이블 수용공간", "저장공간 관리"], values: [3, 3, 3, 1, 1] }],
    { x: 3.5, y: 5.02, w: 3.6, h: 1.9, barDir: "bar", chartColors: [C.orange], catAxisLabelFontSize: 8.5, catAxisLabelFontFace: F, valAxisHidden: true, valGridLine: { style: "none" }, showValue: true, dataLabelFontSize: 8.5, catAxisOrientation: "maxMin", barGapWidthPct: 55, catAxisLineShow: false });
  }
    rect(s, 7.55, 2.45, 5.38, 4.75, C.white, { round: 0.1, shadow: 1 });
  rect(s, 7.55, 2.45, 5.38, 0.5, C.navy, { round: 0.1 });
  rect(s, 7.55, 2.7, 5.38, 0.25, C.navy);
  t(s, "분석 사례   |   접지설비 보완 (예시)", 7.75, 2.45, 5, 0.5, { fontSize: 13, bold: true, color: C.white, valign: "middle" });
  photo(s, "ov3", 7.72, 3.1, 2.45, 1.65);
  const cs = [["LuMapPin", "위치", "지하 1층 통신실"], ["LuSettings", "설비", "접지설비"], ["LuSearch", "측정값", "11.4 Ω"], ["LuFileText", "기준값", "≤ 10 Ω"], ["LuCircleAlert", "판정", "보완 필요"]];
  for (let i = 0; i < 5; i++) {
    const y = 3.1 + i * 0.33;
    if (!lu[cs[i][0]]) cs[i][0] = "LuTriangleAlert";
    await ic(s, cs[i][0], 10.32, y + 0.04, 0.24, i === 4 ? C.red : C.ink);
    t(s, cs[i][1], 10.62, y, 0.7, 0.32, { fontSize: 10.5, bold: true, color: i === 4 ? C.red : C.ink, valign: "middle" });
    t(s, cs[i][2], 11.35, y, 1.55, 0.32, { fontSize: 10.5, bold: i === 4, color: i === 4 ? C.red : C.ink, valign: "middle" });
  }
  await ic(s, "LuSearch", 7.75, 4.95, 0.3, C.ink);
  t(s, "원인 분석", 8.1, 4.93, 2, 0.34, { fontSize: 12.5, bold: true, valign: "middle" });
  t(s, ["접지저항 기준 초과 (11.4 Ω)", "접지 연결부 접촉 불량"].map((x, i) => ({ text: x, options: { bullet: { code: "2713" }, breakLine: i < 1 } })), 7.75, 5.32, 2.55, 0.75, { fontSize: 9.5, lineSpacingMultiple: 1.15 });
  vline(s, 10.3, 5.0, 1.0, C.line);
  await ic(s, "LuWrench", 10.42, 4.95, 0.3, C.ink);
  t(s, "개선 방안", 10.77, 4.93, 2, 0.34, { fontSize: 12.5, bold: true, valign: "middle" });
  t(s, ["접지 연결부 정비", "정비 후 같은 자리 재측정"].map((x, i) => ({ text: x, options: { bullet: { code: "2713" }, breakLine: i < 1 } })), 10.42, 5.32, 2.45, 0.75, { fontSize: 9.5, lineSpacingMultiple: 1.15 });
  rect(s, 7.72, 6.2, 5.05, 0.85, ACC[3], { round: 0.08 });
  pill(s, "기대 효과", 7.85, 6.42, 1.25, 0.4, C.orange, C.white, 12);
  t(s, "설비 안정성 확보 및 장애 예방\n장기적 유지관리 비용 절감", 9.25, 6.25, 3.5, 0.75, { fontSize: 10.5, bold: true, valign: "middle", lineSpacingMultiple: 1.15 });
  foot(s, "출처: 종합평가보고서(건물 1개 동) 보완 필요 11건 · 분석 사례의 위치 · 수치는 예시", false);
  note(s, "실제 데이터: 점검 658항목 중 647 통과(98.3%), 보완 11건. Top5 = 접지저항 초과 3, 조도 미달 3, 단자함 고정 불량 3, 케이블 수용공간 부족 1, 저장공간 관리 1. 오른쪽 분석 사례(12.4Ω)는 예시.");

  // ---------- NEW: RESULT ANALYSIS & IMPROVEMENT (종합평가보고서 실측 분석)
  s = pres.addSlide(); s.background = { path: BG("light") };
  header(s, "xx", "점검 결과 분석 및 개선 제안", false);
  headline(s, [["실측 데이터로 확인한 "], ["종합 결과와 개선 우선순위", 1]], 0.6, 0.95, 10, 0.6, 26, false);
  t(s, "종합평가보고서 실측 분석 예시  ·  건물 1개 동  ·  점검 658항목 · 장비 측정 315건 · 보완 11건", 0.6, 1.62, 9.6, 0.4, { fontSize: 13, color: C.gray });
  // grade badge
  rect(s, 10.75, 0.9, 2.18, 1.45, C.navy, { round: 0.1, shadow: 1 });
  t(s, "종합 등급", 10.75, 0.98, 2.18, 0.3, { fontSize: 11, bold: true, color: "C9D2E0", align: "center" });
  t(s, "S", 10.75, 1.2, 2.18, 0.85, { fontSize: 46, bold: true, color: C.orange, align: "center", valign: "middle" });
  t(s, "(예시)", 10.75, 2.02, 2.18, 0.26, { fontSize: 9, color: "C9D2E0", align: "center" });
  // row1: donuts
  rect(s, 0.4, 2.5, 6.15, 2.0, C.white, { round: 0.08, shadow: 1 });
  t(s, "통과율", 0.6, 2.58, 3, 0.32, { fontSize: 12.5, bold: true, valign: "middle" });
  const dnR = [["98.3%", "점검 항목 통과", "647 / 658 항목", 647, 11], ["97.1%", "장비 측정 통과", "306 / 315 건", 306, 9]];
  for (let i = 0; i < 2; i++) {
    const x = 0.6 + i * 3.0;
    s.addChart(pres.charts.DOUGHNUT, [{ name: "r", labels: ["통과", "보완"], values: [dnR[i][3], dnR[i][4]] }], { x, y: 2.9, w: 1.5, h: 1.5, holeSize: 68, chartColors: [i ? C.navy2 : C.orange, "E6E9EE"], showLegend: false, showValue: false, showLabel: false, dataBorder: { pt: 0.5, color: "FFFFFF" } });
    t(s, "통과", x, 3.4, 1.5, 0.5, { fontSize: 12, bold: true, color: C.gray, align: "center", valign: "middle" });
    t(s, [{ text: dnR[i][0], options: { fontSize: 20, bold: true, color: i ? C.navy2 : C.orange, breakLine: true } }, { text: dnR[i][1], options: { fontSize: 11, bold: true, breakLine: true } }, { text: dnR[i][2], options: { fontSize: 9.5, color: C.gray } }], x + 1.55, 3.1, 1.4, 1.1, { valign: "middle", lineSpacingMultiple: 1.1 });
  }
  vline(s, 3.48, 2.95, 1.4, C.line);
  // row1: KPIs
  rect(s, 6.7, 2.5, 6.23, 2.0, C.white, { round: 0.08, shadow: 1 });
  t(s, "점검 결과 요약", 6.9, 2.58, 3, 0.32, { fontSize: 12.5, bold: true, valign: "middle" });
  const kpR = [["LuClipboardList", "점검 항목", "658", "개", C.ink], ["LuCircleCheck", "통과", "647", "개", C.green], ["LuTriangleAlert", "보완 필요", "11", "건", C.orange], ["LuGauge", "장비 측정", "315", "건", C.navy2]];
  for (let i = 0; i < 4; i++) {
    const x = 6.88 + i * 1.5;
    rect(s, x, 2.98, 1.4, 1.38, "F4F6F9", { round: 0.06 });
    await ic(s, LU(kpR[i][0]), x + 0.12, 3.08, 0.3, kpR[i][4]);
    t(s, kpR[i][1], x + 0.48, 3.06, 0.9, 0.34, { fontSize: 10, bold: true, color: C.gray, valign: "middle" });
    t(s, [{ text: kpR[i][2], options: { fontSize: 26, bold: true } }, { text: " " + kpR[i][3], options: { fontSize: 11, bold: true } }], x + 0.1, 3.5, 1.25, 0.7, { color: kpR[i][4], valign: "middle" });
  }
  // row2: priority list
  rect(s, 0.4, 4.62, 6.15, 1.76, C.white, { round: 0.08, shadow: 1 });
  t(s, [{ text: "보완 11건 우선순위  ", options: { bold: true } }, { text: "위험한 것부터 정비", options: { fontSize: 9.5, color: C.gray } }], 0.6, 4.68, 5, 0.32, { fontSize: 12.5, valign: "middle" });
  const prR = [["접지 불량 (전기 안전)", 3, "긴급", C.red], ["설비실 조명 어두움", 3, "중요", "E0A100"], ["단자함 고정 불량", 3, "중요", "E0A100"], ["케이블 넣을 공간 부족", 1, "일반", C.green], ["저장공간 관리 필요", 1, "일반", C.green]];
  prR.forEach(([nm, n, lv, col], r) => {
    const ry = 5.03 + r * 0.265;
    if (r % 2 === 0) rect(s, 0.55, ry, 5.85, 0.25, "F4F6F9");
    t(s, (r + 1) + ".  " + nm, 0.65, ry, 2.9, 0.25, { fontSize: 10, bold: true, valign: "middle" });
    for (let q = 0; q < 3; q++) rect(s, 3.7 + q * 0.24, ry + 0.04, 0.2, 0.17, q < n ? col : "FFFFFF", { line: q < n ? undefined : "CFD6DE", lw: 0.5 });
    t(s, n + "건", 4.5, ry, 0.6, 0.25, { fontSize: 10, bold: true, color: col, valign: "middle" });
    pill(s, lv, 5.55, ry + 0.02, 0.72, 0.21, col, C.white, 9);
  });
  // row2: measured case bar
  rect(s, 6.7, 4.62, 6.23, 1.76, C.white, { round: 0.08, shadow: 1 });
  t(s, [{ text: "실측 보완 사례  ", options: { bold: true } }, { text: "지하 1층 통신실 · 접지저항", options: { fontSize: 10, color: C.gray } }], 6.9, 4.68, 5.8, 0.32, { fontSize: 12.5, valign: "middle" });
  const bxR = 6.95, bwR = 5.7, maxR = 14, byR = 5.45;
  rect(s, bxR, byR, bwR, 0.34, "EEF1F5", { round: 0.05 });
  rect(s, bxR, byR, bwR * 11.4 / maxR, 0.34, C.orange, { round: 0.05 });
  t(s, "실측 11.4 Ω", bxR + 0.1, byR, 2, 0.34, { fontSize: 11, bold: true, color: C.white, valign: "middle" });
  const txR = bxR + bwR * 10 / maxR;
  dln(s, txR, byR - 0.12, 0, 0.58, C.navy, 1.75);
  t(s, "기준 ≤ 10 Ω", txR - 1.3, byR - 0.33, 1.25, 0.26, { fontSize: 10, bold: true, color: C.navy, align: "right", valign: "middle" });
  [0, 5].forEach(v => t(s, String(v), bxR + bwR * v / maxR - 0.2, byR + 0.38, 0.4, 0.2, { fontSize: 8, color: C.lgray, align: "center" }));
  await ic(s, LU("LuCircleCheck"), 6.95, 6.0, 0.28, C.green);
  t(s, [{ text: "접지 연결부 정비 → ", options: { bold: true } }, { text: "같은 자리 재측정 완료", options: { bold: true, color: C.green } }], 7.3, 5.98, 5.5, 0.32, { fontSize: 11, valign: "middle" });
  // row3 strip
  rect(s, 0.4, 6.48, 12.53, 0.58, C.white, { round: 0.08, shadow: 1 });
  tagPent(s, "분석 결과 예시", 0.4, 6.52, 1.95, 0.5, C.orange, 12);
  const stR = [["LuClipboardCheck", "설비 상태 평가", "정상 · 주의 · 불량"], ["LuListOrdered", "개선 우선순위", "긴급 · 단기 · 중장기"], ["LuWrench", "개선 권고안", "보수 · 교체 · 보강"], ["LuCalendarClock", "후속 관리 계획", "일정 · 비용 · 효과"]];
  for (let i = 0; i < 4; i++) {
    const x = 2.55 + i * 2.6;
    await ic(s, LU(stR[i][0]), x, 6.6, 0.32, C.ink);
    t(s, [{ text: stR[i][1], options: { bold: true, breakLine: true } }, { text: stR[i][2], options: { fontSize: 9, color: C.gray } }], x + 0.42, 6.5, 2.0, 0.54, { fontSize: 10.5, valign: "middle", lineSpacingMultiple: 1.0 });
    if (i < 3) vline(s, x + 2.5, 6.6, 0.34, C.line);
  }
  foot(s, "출처: 종합평가보고서(건물 1개 동) 실측 분석 · 종합 등급 및 사례 수치는 예시이며 건물별로 달라질 수 있음", false);
  note(s, "종합평가보고서 실측 분석 예시. 점검 658항목 중 647 통과(98.3%), 장비 측정 315건 중 306 통과(97.1%), 보완 11건(접지 3 긴급, 조도 3 중요, 단자함 3 중요, 케이블 공간 1, 저장공간 1). 사례: 지하 1층 통신실 접지저항 기준 ≤10Ω, 실측 11.4Ω → 정비 후 재측정 완료. S 등급은 예시.");

  // ---------- 11 TWIN
  s = pres.addSlide(); s.background = { path: BG("light") };
  header(s, "11", "3D 디지털 트윈 (선택 서비스)", false);
  headline(s, [["2D 도면과 설비 정보를 기반으로,\n"], ["건물의 설비를 입체적으로 확인", 1], ["하는 "], ["3D 디지털 트윈", 1], ["을 제공합니다."]], 0.6, 0.95, 11.5, 1.2, 26, false);
  t(s, "구축된 2D 도면과 설비대장을 연계하여, 건물 내 정보통신설비의 위치와 정보를 3D 공간에서 직관적으로 확인하고 관리할 수 있습니다.", 0.6, 2.18, 12, 0.35, { fontSize: 12.5, color: C.gray });
  rect(s, 0.4, 2.75, 8.45, 4.35, "1C2433", { round: 0.1, shadow: 1 });
  await ic(s, "LuBox", 0.62, 2.92, 0.45, C.orange);
  t(s, "3D 디지털 트윈", 1.15, 2.92, 3, 0.45, { fontSize: 16, bold: true, color: C.white, valign: "middle" });
  const menu = [["LuHouse", "전체보기"], ["LuLayers", "층별보기"], ["LuServer", "설비보기"], ["LuCalendarDays", "점검이력"]];
  for (let i = 0; i < 4; i++) {
    const y = 3.6 + i * 0.68;
    rect(s, 0.6, y, 1.85, 0.56, i === 0 ? C.orange : "263043", { round: 0.06 });
    await ic(s, menu[i][0], 0.72, y + 0.12, 0.32, C.white);
    t(s, menu[i][1], 1.15, y, 1.25, 0.56, { fontSize: 12, bold: true, color: C.white, valign: "middle" });
  }
  photo(s, "twin", 2.6, 3.5, 6.1, 3.45);
  rect(s, 9.05, 2.75, 3.88, 4.35, C.white, { round: 0.1, shadow: 1 });
  rect(s, 9.05, 2.75, 3.88, 0.55, C.navy, { round: 0.1 });
  rect(s, 9.05, 3.0, 3.88, 0.3, C.navy);
  t(s, "주요 제공 기능", 9.25, 2.75, 3.5, 0.55, { fontSize: 14, bold: true, color: C.white, valign: "middle" });
  const fn = [["LuBox", "설비 위치 시각화", "CCTV, 통신랙, 방송설비 등\n설비 위치를 3D 공간에서 확인"], ["LuFileSearch", "설비 정보 통합 조회", "상세정보 · 점검결과 · 설치현황을\n한 화면에서 확인"], ["LuCalendarDays", "점검 이력 관리", "점검 일정과 이력, 개선 조치\n현황을 시각적으로 관리"], ["LuTriangleAlert", "이상 징후 확인", "설비 이상 및 관리 필요\n구간을 빠르게 파악"]];
  for (let i = 0; i < 4; i++) {
    const y = 3.45 + i * 0.9;
    rect(s, 9.2, y, 0.68, 0.68, "EEF1F5", { round: 0.08 });
    await ic(s, fn[i][0], 9.34, y + 0.14, 0.4, C.ink);
    t(s, fn[i][1], 10.0, y - 0.02, 2.85, 0.3, { fontSize: 12.5, bold: true });
    t(s, fn[i][2], 10.0, y + 0.28, 2.9, 0.48, { fontSize: 9.5, color: C.gray, lineSpacingMultiple: 1.05 });
    if (i < 3) hline(s, 9.2, y + 0.81, 3.6, C.line, 0.5);
  }
  note(s, "선택 서비스. 2D 도면·설비대장을 기반으로 3D 공간에서 설비 위치·정보·점검 이력을 확인. 범위·비용은 별도 협의.");

  // ---------- 12 CAPABILITY
  s = pres.addSlide(); s.background = { path: BG("s12") };
  header(s, "12", "기술 운영 역량", false, false);
  headline(s, [["통신 인프라 운영 경험과\n전문 기술인력으로\n"], ["신뢰할 수 있는", 1], [" 운영을 제공합니다."]], 0.6, 1.0, 7, 2.1, 30, false);
  const hs = [["2003", "회사 설립"], ["2018", "kt MOS북부\n출범 · 평창 5G"], ["2019", "재난안전\n통신망"], ["2021", "전자파\n측정 사업"], ["2023", "노사문화\n우수기업"], ["2025", "설비 관리\n대행 시작"], ["2026", "전국 50곳\n수행"]];
  hline(s, 0.75, 3.75, 6.2, "C5CEDA", 1.5);
  hs.forEach(([y, l], k) => {
    const hx = 0.75 + k * 1.03, last = k === hs.length - 1;
    t(s, y, hx - 0.45, 3.28, 0.9, 0.3, { fontSize: 12, bold: true, color: last ? C.orange : C.ink, align: "center", valign: "middle" });
    s.addShape(pres.shapes.OVAL, { x: hx - 0.08, y: 3.67, w: 0.16, h: 0.16, fill: { color: last ? C.orange : C.white }, line: { color: last ? C.orange : C.navy, width: 1.5 } });
    t(s, l, hx - 0.5, 3.9, 1.0, 0.55, { fontSize: 8.5, color: C.gray, align: "center", valign: "top", lineSpacingMultiple: 1.1 });
  });
  rect(s, 0.4, 4.95, 12.53, 2.15, C.cream, { round: 0.12, shadow: 1 });
  const st = [["LuUsers", "995", "명", "임직원"], ["LuHardHat", "796", "명", "기술인력"], ["LuSettings", "195", "명", "특급기술자"]];
  for (let i = 0; i < 3; i++) {
    const x = 0.6 + i * 2.15;
    await ic(s, st[i][0], x + 0.72, 5.15, 0.55, C.ink);
    t(s, [{ text: st[i][1], options: { fontSize: 32, bold: true } }, { text: st[i][2], options: { fontSize: 14, bold: true } }], x, 5.75, 2.0, 0.62, { align: "center", valign: "middle" });
    t(s, st[i][3], x, 6.4, 2.0, 0.35, { fontSize: 13, color: C.gray, align: "center" });
    vline(s, x + 2.07, 5.25, 1.55, "DDD5CB");
  }
  await ic(s, "LuShieldCheck", 7.47, 5.15, 0.55, C.ink);
  t(s, "BBB+", 6.85, 5.75, 1.8, 0.62, { fontSize: 32, bold: true, color: C.orange, align: "center", valign: "middle" });
  t(s, "신용등급 (NICE디앤비)", 6.75, 6.4, 2.0, 0.35, { fontSize: 11.5, color: C.gray, align: "center" });
  vline(s, 8.85, 5.25, 1.55, "DDD5CB");
  await ic(s, "LuRadioTower", 9.1, 5.55, 0.6, C.ink);
  t(s, "KT 통신망\n국가 재난안전통신망\n5G 특화망 수행 경험", 9.85, 5.3, 3, 1.4, { fontSize: 13.5, bold: true, valign: "middle", lineSpacingMultiple: 1.3 });
  foot(s, "출처: kt MOS북부 회사 소개 · 주요 연혁(2003~2026) · 인원 및 신용등급은 제출 시점 기준으로 확인", false);
  note(s, "인원 수(995/796/195)와 신용등급(BBB+, NICE디앤비)은 제출 전 최신 자료로 반드시 확인하세요. 연혁: 2003 설립, 2018 평창 5G, 2019 재난안전통신망.");

  // ---------- 13 MULTI-SITE
  s = pres.addSlide(); s.background = { path: BG("s13") };
  header(s, "13", "다수 사업장 통합 운영", true);
  headline(s, [["여러 사업장도\n하나의 체계로\n"], ["효율적으로", 1], [" 운영합니다."]], 0.6, 1.0, 5.3, 2.1, 30, true);
  t(s, "점검일정, 이력, 보고, 협의까지\n통합 관리하여 고객의 운영 부담을 줄이고,\n일관된 품질을 제공합니다.", 0.6, 3.25, 5, 1.1, { fontSize: 13.5, color: "D3D7DD", lineSpacingMultiple: 1.25 });
  pill(s, "전국 50곳 수행  ·  4개 본부 대응", 0.6, 4.55, 3.4, 0.42, C.orange, C.white, 12.5);
  rect(s, 5.95, 1.15, 3.85, 3.95, "121C2E", { round: 0.08, line: "3A4A66" });
  t(s, "전국 4개 본부 권역별 통합 운영 체계", 6.1, 1.22, 3.6, 0.36, { fontSize: 11, bold: true, color: C.white, valign: "middle" });
  s.addImage({ path: __dirname + "/img/map4.png", x: 6.02, y: 1.7, w: 1.9, h: 2.556 });
  const hq = [["강북본부", "1D2F5E", "서울 · 경기북부", "충청권"], ["강남본부", "4FA3DB", "서울 · 경기남부", "충청권"], ["서부본부", "17A2A6", "인천 · 경기남부", "전라 · 제주"], ["강원본부", "7B3FA0", "강원권", "경상권"]];
  hq.forEach(([nm, col, a, b], k) => {
    const hy = 1.72 + k * 0.7;
    rect(s, 7.98, hy, 1.72, 0.62, "1B2740", { round: 0.06, line: col, lw: 1 });
    pill(s, nm, 8.06, hy + 0.05, 0.95, 0.24, col, C.white, 9);
    t(s, [{ text: "1순위 ", options: { color: C.orange, bold: true } }, { text: a, options: { breakLine: true } }, { text: "2순위 ", options: { color: "9AA3B2", bold: true } }, { text: b }], 8.08, hy + 0.3, 1.6, 0.3, { fontSize: 7.5, color: C.white, valign: "middle" });
  });
  t(s, "가까운 지역은 상시 관리, 먼 지역은 담당 본부 인력 파견", 6.1, 4.6, 3.6, 0.38, { fontSize: 9, color: "AEB7C4", valign: "middle" });
  const chk = ["점검 일정 통합 관리", "점검 이력 · 자료 저장", "보고서 자동 생성", "안내 · 협의 창구 일원화", "계약 · 청구 관리 연계"];
  for (let i = 0; i < 5; i++) {
    const y = 1.25 + i * 0.7;
    rect(s, 10.0, y, 2.93, 0.55, "F7F3EE", { round: 0.12 });
    s.addShape(pres.shapes.OVAL, { x: 10.12, y: y + 0.12, w: 0.31, h: 0.31, fill: { color: C.orange }, line: { type: "none" } });
    t(s, "✓", 10.12, y + 0.12, 0.31, 0.31, { fontSize: 11, bold: true, color: C.white, align: "center", valign: "middle" });
    t(s, chk[i], 10.55, y, 2.35, 0.55, { fontSize: 12.5, bold: true, valign: "middle" });
  }
  rect(s, 0.4, 5.6, 12.53, 1.45, C.cream, { round: 0.12, shadow: 1 });
  tagPent(s, "운영\n프로세스", 0.4, 5.6, 1.9, 1.45, C.orange, 16);
if (dg("13")) {
    const op = [["LuCalendarDays", "일정 계획"], ["LuHardHat", "현장 점검"], ["LuLaptop", "기록 · 등록"], ["LuFileText", "보고서 제공"], ["LuRefreshCw", "지속 운영"]];
    const cf = [ACC[3], ACC[2], ACC[1], C.orange, C.navy2], bw = 2.2;
    for (let i = 0; i < 5; i++) s.addShape(pres.shapes.CHEVRON, { x: 2.45 + i * (bw - 0.15), y: 5.82, w: bw, h: 1.0, fill: { color: cf[i] }, line: { type: "none" } });
    for (let i = 0; i < 5; i++) {
      const x = 2.45 + i * (bw - 0.15), dk = i >= 3;
      await ic(s, op[i][0], x + bw / 2 - 0.18, 5.9, 0.36, dk ? C.white : C.ink);
      t(s, op[i][1], x + 0.45, 6.3, bw - 0.9, 0.4, { fontSize: 12.5, bold: true, color: dk ? C.white : C.ink, align: "center", valign: "middle" });
    }
  } else {
  const op = [["LuCalendarDays", "일정 계획"], ["LuHardHat", "현장 점검"], ["LuLaptop", "기록 · 등록"], ["LuFileText", "보고서 제공"], ["LuRefreshCw", "지속 운영"]];
  for (let i = 0; i < 5; i++) {
    const x = 2.6 + i * 2.05;
    await ic(s, op[i][0], x + 0.55, 5.75, 0.55, C.ink);
    t(s, op[i][1], x, 6.38, 1.65, 0.45, { fontSize: 14, bold: true, align: "center", valign: "middle" });
    if (i < 4) chev(s, x + 1.72, 6.0, C.orange, 22);
  }
  }
    note(s, "수행 사업장 50곳(서울 12, 경기 16, 인천 6, 충청 6, 경상 6, 강원 2, 전라 2)을 4개 본부(강북·강남·서부·강원)가 지역별로 대응.");

  // ---------- 14 REFERENCES
  s = pres.addSlide(); s.background = { path: BG("s14") };
  header(s, "14", "주요 수행 레퍼런스", true, false);
  headline(s, [["다양한 분야의 고객이 선택한\n신뢰할 수 있는\n"], ["유지관리 파트너", 1], ["입니다."]], 0.6, 1.0, 6.5, 2.0, 30, true);
  t(s, "의료시설부터 교육기관, 공공기관, 민간기업까지\n전국 50곳에서 안정적인 유지관리 서비스를 수행하고 있습니다.", 0.6, 3.15, 6, 0.9, { fontSize: 13.5, color: "D3D7DD", lineSpacingMultiple: 1.25 });
  rect(s, 7.25, 0.95, 5.68, 3.25, C.white, { round: 0.08, shadow: 1 });
  t(s, [{ text: "전국 50곳 수행 분포  ", options: { bold: true } }, { text: "공공 18 · KT 14 · 민간 8 · 병원 7 · 학교 3", options: { fontSize: 9, color: C.gray } }], 7.42, 1.02, 5.4, 0.36, { fontSize: 12, valign: "middle" });
  s.addImage({ path: __dirname + "/img/map50.png", x: 7.4, y: 1.42, w: 2.0, h: 2.69 });
  const rg = [["경기", 16], ["서울", 12], ["인천", 6], ["충청", 6], ["경상", 6], ["강원", 2], ["전라", 2]];
  rg.forEach(([nm, n], k) => {
    const ry = 1.5 + k * 0.37;
    t(s, nm, 9.6, ry, 0.55, 0.3, { fontSize: 10, bold: true, valign: "middle" });
    rect(s, 10.15, ry + 0.07, 2.0, 0.16, "EEF1F4");
    rect(s, 10.15, ry + 0.07, 2.0 * n / 16, 0.16, k < 2 ? C.orange : C.navy2);
    t(s, n + "곳", 12.2, ry, 0.6, 0.3, { fontSize: 10, bold: true, color: k < 2 ? C.orange : C.ink, valign: "middle" });
  });
  rect(s, 0.4, 4.4, 12.53, 2.7, C.cream, { round: 0.12, shadow: 1 });
  s.addShape(pres.shapes.PENTAGON, { x: 0.4, y: 4.4, w: 2.15, h: 2.7, fill: { color: C.orange }, line: { type: "none" } });
  t(s, [{ text: "주요", options: { breakLine: true } }, { text: "고객사", options: { breakLine: true } }, { text: "(전국 50곳)", options: { fontSize: 12, bold: false } }], 0.4, 4.4, 1.95, 2.7, { fontSize: 20, bold: true, color: C.white, align: "center", valign: "middle" });
  const rf = [["LuHospital", "의료기관", "7곳", "분당서울대학교병원\n인하대학교병원\n건양대학교병원 외"], ["LuGraduationCap", "교육기관", "3곳", "연세대학교\n인천가톨릭대학교\n대전가톨릭대학교"], ["LuLandmark", "공공기관", "18곳", "경찰청 · 국립암센터\n연수구청 · 광명시청\n한국교직원공제회 외"], ["LuBuilding2", "민간기업", "8곳", "셀트리온 · 킨텍스\n세방 · 아성다이소\n서초타워 외"], ["LuBuilding", "KT 그룹", "14곳", "KT 분당본사\nKT 판교빌딩\nKT 우면연구센터 외"]];
  for (let i = 0; i < 5; i++) {
    const x = 2.7 + i * 2.04;
    await ic(s, rf[i][0], x + 0.7, 4.58, 0.5, C.ink);
    t(s, [{ text: rf[i][1] + " ", options: { bold: true, fontSize: 15 } }, { text: rf[i][2], options: { bold: true, fontSize: 12, color: C.orange } }], x, 5.15, 1.9, 0.4, { align: "center", valign: "middle" });
    t(s, rf[i][3], x, 5.6, 1.9, 1.2, { fontSize: 10.5, color: C.gray, align: "center", lineSpacingMultiple: 1.2 });
    if (i < 4) vline(s, x + 1.97, 4.65, 2.2, "DDD5CB");
  }
  note(s, "수행 사업장 50곳 기준(같은 고객 반복 계약은 1곳, 인하대병원은 2곳으로 계산). 유형: 공공 18, KT 14, 민간 8, 병원 7, 학교 3. 발표 전 최신 목록과 대조.");

  // ---------- 15 SERVICE TIERS
  s = pres.addSlide(); s.background = { path: BG("light") };
  header(s, "15", "서비스 구성과 선택 기준", false);
  headline(s, [["건축물의 규모와 운영 목적에 맞춰\n"], ["최적의 유지관리 서비스", 1], ["를 제공합니다."]], 0.6, 0.95, 10, 1.25, 28, false);
if (dg("15")) {
    const cols = [["LuShield", "Essential", "기본관리", C.navy, "법정 점검 중심\n안정적 운영 지원"], ["LuChartColumn", "Standard", "표준관리", C.orange, "점검 + 데이터 관리로\n효율 · 신뢰성 강화"], ["LuLayers", "Premium", "통합관리", C.navy, "생애주기까지 고려한\n맞춤형 종합 서비스"]];
    const rows = [["유지보수 · 관리점검 (연 2회)", 1, 1, 1], ["점검 결과 리포트", 1, 1, 1], ["성능점검 (연 1회)", 0, 1, 1], ["측정 · 기록 데이터 관리", 0, 1, 1], ["종합평가보고서", 0, 1, 1], ["정기점검 데이터 분석", 0, 0, 1], ["개선 · 보수 컨설팅", 0, 0, 1], ["관리자 선임 대행 (해당 시)", 0, 0, 1], ["2D 도면 · 3D 트윈", 0, 0, 2]];
    const X0 = 0.75, FW = 4.15, CW = 2.6, Y0 = 2.4, HH = 0.95, DH = 0.62, RH = 0.33;
    rect(s, X0, Y0, FW + CW * 3, HH + DH + RH * rows.length, C.white, { shadow: 1 });
    rect(s, X0 + FW + CW, Y0, CW, HH + DH + RH * rows.length, ACC[3]);
    t(s, "제공 항목", X0 + 0.25, Y0, FW, HH, { fontSize: 15, bold: true, valign: "middle" });
    for (let c = 0; c < 3; c++) {
      const cx = X0 + FW + c * CW;
      rect(s, cx + 0.06, Y0 + 0.08, CW - 0.12, HH - 0.12, cols[c][3]);
      await ic(s, cols[c][0], cx + 0.2, Y0 + 0.27, 0.42, C.white);
      t(s, [{ text: cols[c][1], options: { fontSize: 14, breakLine: true } }, { text: cols[c][2], options: { fontSize: 14 } }], cx + 0.75, Y0 + 0.08, CW - 0.85, HH - 0.12, { bold: true, color: C.white, valign: "middle" });
      if (c === 1) pill(s, "추천", cx + CW - 0.8, Y0 - 0.12, 0.66, 0.3, C.navy, C.white, 10);
      t(s, cols[c][4], cx, Y0 + HH, CW, DH, { fontSize: 10, color: C.gray, align: "center", valign: "middle", lineSpacingMultiple: 1.1 });
    }
    hline(s, X0, Y0 + HH + DH, FW + CW * 3, C.line);
    rows.forEach((r, i) => {
      const y = Y0 + HH + DH + i * RH;
      if (i) hline(s, X0 + 0.2, y, FW + CW * 3 - 0.4, "EEF1F4", 0.5);
      t(s, r[0], X0 + 0.25, y, FW - 0.3, RH, { fontSize: 12, bold: true, valign: "middle" });
      for (let c = 0; c < 3; c++) {
        const v = r[c + 1], cx = X0 + FW + c * CW;
        if (v === 1) s.addShape(pres.shapes.OVAL, { x: cx + CW / 2 - 0.09, y: y + RH / 2 - 0.09, w: 0.18, h: 0.18, fill: { color: C.orange }, line: { type: "none" } });
        else if (v === 2) t(s, "선택", cx, y, CW, RH, { fontSize: 10.5, bold: true, color: C.orange, align: "center", valign: "middle" });
        else t(s, "–", cx, y, CW, RH, { fontSize: 11, color: "B8C0CC", align: "center", valign: "middle" });
      }
    });
  } else {
  const tiers = [
    ["LuShield", "Essential", "기본관리", C.navy, "법정 점검을 중심으로\n안정적인 운영을 지원", ["유지보수 · 관리점검 (연 2회)", "점검 결과 리포트 제공"]],
    ["LuChartColumn", "Standard", "표준관리", C.orange, "점검과 데이터 관리로\n운영 효율과 신뢰성 강화", ["유지보수 + 성능점검", "측정 · 기록 데이터 관리", "종합평가보고서 제공"]],
    ["LuLayers", "Premium", "통합관리", C.navy, "설비의 생애주기까지 고려한\n고객 맞춤형 종합 서비스", ["관리자 선임 대행 (해당 시)", "정기점검 + 데이터 분석", "개선 · 보수 컨설팅", "2D 도면 · 3D 트윈 (선택)"]],
  ];
  for (let i = 0; i < 3; i++) {
    const x = 0.75 + i * 4.0, y = 2.5, w = 3.75;
    rect(s, x, y, w, 4.35, C.white, { round: 0.1, shadow: 1 });
    rect(s, x, y, w, 1.05, tiers[i][3], { round: 0.1 });
    rect(s, x, y + 0.7, w, 0.35, tiers[i][3]);
    await ic(s, tiers[i][0], x + 0.35, y + 0.22, 0.6, C.white);
    t(s, [{ text: tiers[i][1], options: { fontSize: 17, breakLine: true } }, { text: tiers[i][2], options: { fontSize: 17 } }], x + 1.15, y + 0.1, 2.5, 0.85, { bold: true, color: C.white, valign: "middle" });
    if (i === 1) pill(s, "추천", x + w - 0.85, y - 0.18, 0.7, 0.34, C.navy, C.white, 10.5);
    t(s, tiers[i][4], x + 0.2, y + 1.25, w - 0.4, 0.75, { fontSize: 12.5, align: "center", valign: "middle", lineSpacingMultiple: 1.15 });
    hline(s, x + 0.35, y + 2.1, w - 0.7, C.line);
    t(s, tiers[i][5].map((v, k) => [{ text: "✓  ", options: { color: C.orange, bold: true } }, { text: v, options: { breakLine: k < tiers[i][5].length - 1 } }]).flat(), x + 0.4, y + 2.25, w - 0.6, 1.9, { fontSize: 12.5, bold: true, lineSpacingMultiple: 1.55 });
  }
  }
    foot(s, "※ 서비스별 세부 범위 · 조건은 현장 확인 후 협의하며, 성능점검만 별도 계약도 가능합니다.", false);
  note(s, "고객 규모·목적별 3단계 구성. Standard(유지보수+성능점검+종합평가보고서)를 기본 추천. 가격·범위는 현장조사 후 확정.");

  // ---------- 17 EFFECT
  s = pres.addSlide(); s.background = { path: BG("s17") };
  header(s, "17", "도입 효과", true, false);
  s.addImage({ path: LOGO_N, x: 11.55, y: 0.3, w: 1.3, h: 0.29 });
  headline(s, [["안정적인 운영과\n지속 가능한 가치를\n"], ["함께 만듭니다.", 1]], 0.6, 1.0, 4.8, 2.1, 30, true);
  t(s, "정기적인 점검과 체계적인 관리로\n설비의 신뢰성을 높이고,\n건물 운영의 효율성과 안전성을\n강화합니다.", 0.6, 3.3, 4.3, 1.5, { fontSize: 13.5, color: "E1E5EB", lineSpacingMultiple: 1.25 });
  const ef = [["LuShieldCheck", "안전한 시설 운영", C.navy, "card_cctv", ["설비 이상 조기 발견", "사고 위험 최소화"]], ["LuChartColumn", "운영 효율성 향상", C.orange, "card_lap", ["체계적인 점검 · 관리", "운영 리스크 감소"]], ["LuLayers", "자산 가치 유지", C.navy, "card_bld", ["설비 성능 유지 · 개선", "장기적 자산관리 지원"]], ["LuLeaf", "지속 가능한 관리", C.navy, "card_leaf", ["예방 중심의 유지관리", "설비 수명 연장 기여"]]];
  for (let i = 0; i < 4; i++) {
    const x = 5.35 + i * 1.97, y = 1.0, w = 1.87;
    rect(s, x, y, w, 4.55, C.white, { round: 0.08, shadow: 1 });
    rect(s, x, y, w, 1.25, ef[i][2], { round: 0.08 });
    rect(s, x, y + 0.9, w, 0.35, ef[i][2]);
    await ic(s, ef[i][0], x + w / 2 - 0.27, y + 0.15, 0.54, C.white);
    t(s, ef[i][1], x, y + 0.75, w, 0.42, { fontSize: 13, bold: true, color: C.white, align: "center", valign: "middle" });
    photo(s, ef[i][3], x, y + 1.25, w, 1.55);
    t(s, ef[i][4].map((v, k) => [{ text: "✓ ", options: { color: C.orange, bold: true } }, { text: v, options: { breakLine: k < 1 } }]).flat(), x + 0.1, y + 2.95, w - 0.15, 1.4, { fontSize: 10, bold: true, lineSpacingMultiple: 1.5 });
  }
  rect(s, 5.35, 5.8, 7.78, 1.25, C.white, { round: 0.1, shadow: 1 });
  const kpi = [["98.3%", "점검 항목 기준 통과", "658개 중 647개"], ["11건", "숨은 보완 사항 발견", "원인별 정리 · 우선 조치"], ["50곳", "전국 수행 사업장", "4개 본부 대응"]];
  for (let i = 0; i < 3; i++) {
    const x = 5.5 + i * 2.58;
    t(s, kpi[i][0], x, 5.9, 1.05, 1.05, { fontSize: 20, bold: true, color: C.orange, valign: "middle" });
    t(s, [{ text: kpi[i][1], options: { bold: true, breakLine: true } }, { text: kpi[i][2], options: { color: C.gray, fontSize: 9.5 } }], x + 1.05, 5.95, 1.42, 0.95, { fontSize: 10, valign: "middle" });
    if (i < 2) vline(s, x + 2.5, 6.0, 0.85, C.line);
  }
  foot(s, "출처: 종합평가보고서(건물 1개 동) · kt MOS북부 수행 사업장 목록", true, 0.6, 4.6);
  note(s, "도입 효과 4가지와 근거 수치. 98.3% = 647/658, 보완 11건, 수행 사업장 50곳.");

  // ---------- 16 PROCESS
  s = pres.addSlide(); s.background = { path: BG("light") };
  header(s, "16", "서비스 도입 절차", false);
  headline(s, [["간단하고 체계적인 절차로\n"], ["신속하게 서비스", 1], ["를 시작합니다."]], 0.6, 0.95, 9, 1.25, 28, false);
  const ps = [["LuMessagesSquare", "상담 및 요구 파악", "건물 현황과\n요구사항을 확인하여\n최적의 방안 검토", "st1"], ["LuSearch", "현장조사 및 범위 확정", "설비 현황을 조사하고\n점검 범위와 일정을\n협의 · 확정", "st2"], ["LuFileText", "제안 및 견적", "점검 기준과\n운영 방안을 반영한\n맞춤형 제안 제공", "st3"], ["LuHandshake", "계약 체결", "서비스 범위 · 일정 ·\n운영 조건을 합의하고\n계약 체결", "st4"], ["LuSettings", "서비스 수행", "정기 점검, 결과 보고,\n개선 관리까지\n지속 운영", "st5"]];
  for (let i = 0; i < 5; i++) {
    const x = 0.4 + i * 2.53, y = 2.45, w = 2.4;
    rect(s, x, y, w, 4.3, C.white, { round: 0.1, shadow: 1 });
    photo(s, ps[i][3], x, y, w, 1.45);
    await ic(s, ps[i][0], x + 0.95, y + 1.6, 0.5, C.ink);
    s.addShape(pres.shapes.OVAL, { x: x + 0.15, y: y + 2.25, w: 0.36, h: 0.36, fill: { color: C.orange }, line: { type: "none" } });
    t(s, "0" + (i + 1), x + 0.15, y + 2.25, 0.36, 0.36, { fontSize: 10, bold: true, color: C.white, align: "center", valign: "middle" });
    t(s, ps[i][1], x + 0.55, y + 2.2, w - 0.6, 0.46, { fontSize: 12.5, bold: true, valign: "middle" });
    t(s, ps[i][2], x + 0.1, y + 2.85, w - 0.2, 1.2, { fontSize: 11, color: C.gray, align: "center", lineSpacingMultiple: 1.25 });
    if (i < 4) chev(s, x + 2.33, y + 2.22, C.orange, 22);
  }
  foot(s, "운영 기간: 계약일로부터 1년  ·  유지보수 · 관리점검 연 2회, 성능점검 연 1회 (성능점검만 별도 계약 가능)  ·  일정 · 조건은 고객별 협의", false);
  note(s, "도입 절차 5단계. 현장조사 시 함께 정할 것: 방문 날짜(목록·도면 사전 공유), 점검 범위, 담당 본부.");

  // ---------- 18 CLOSING
  s = pres.addSlide(); s.background = { path: BG("s18") };
  header(s, "18", "함께하는 파트너", true);
  headline(s, [["건축물 정보통신설비 유지관리,\n"], ["kt MOS북부", 1], ["와 함께 하십시오."]], 0.6, 1.05, 10, 1.45, 34, true);
  t(s, "풍부한 현장 경험과 전문 기술력으로\n고객의 건물 운영을 더욱 안전하고, 효율적이며, 지속 가능하게 지원합니다.", 0.6, 2.7, 9, 0.85, { fontSize: 14, color: "D3D7DD", lineSpacingMultiple: 1.25 });
  const cl = [["LuHandshake", "신뢰할 수 있는\n전문 파트너"], ["LuSettings", "현장 중심의\n실행력"], ["LuChartLine", "지속 가능한\n운영 가치"]];
  for (let i = 0; i < 3; i++) {
    const x = 0.6 + i * 1.6;
    await ic(s, cl[i][0], x, 4.0, 0.5, C.white);
    t(s, cl[i][1], x, 4.6, 1.5, 0.65, { fontSize: 12, bold: true, color: C.white, lineSpacingMultiple: 1.15 });
  }
  rect(s, 4.95, 5.55, 8.1, 1.7, "0F1A2C", { round: 0.1, line: "3A4A66" });
  tagPent(s, "문의 및\n상담", 5.15, 5.85, 1.5, 1.1, C.orange, 15);
  vline(s, 6.9, 5.8, 1.2, "3A4A66");
  const ct = [["LuPhone", "대표번호", "[대표번호]"], ["LuMail", "이메일", "[이메일]"], ["LuUser", "담당자", "[담당자 / 연락처]"], ["LuFileText", "제안 대상", "[고객사명]"]];
  for (let i = 0; i < 4; i++) {
    const x = 7.1 + (i % 2) * 2.95, y = 5.85 + Math.floor(i / 2) * 0.6;
    await ic(s, ct[i][0], x, y + 0.08, 0.3, C.white);
    t(s, ct[i][1], x + 0.4, y, 0.85, 0.46, { fontSize: 11, color: "B8C0CC", valign: "middle" });
    t(s, ct[i][2], x + 1.25, y, 1.65, 0.46, { fontSize: 12, bold: true, color: C.white, valign: "middle" });
  }
  note(s, "마무리. 대표번호·이메일·담당자·고객사명을 발표 전 입력하세요.");

  await pres.writeFile({ fileName: process.argv[2] || "deck.pptx" });
  console.log("done");
})().catch((e) => { console.error(e); process.exit(1); });
