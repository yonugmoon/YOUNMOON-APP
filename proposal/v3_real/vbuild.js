// 세로형(9:16) 기술제안서 — 22쪽, 엘리베이터 광고 형식과 같은 디자인 언어
const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const lu = require("react-icons/lu");
const fs = require("fs");

const W = 5.625, H = 10, M = 0.35, CW = W - 2 * M;
const pres = new pptxgen();
pres.defineLayout({ name: "V916", width: W, height: H });
pres.layout = "V916";
pres.title = "건축물 정보통신설비 유지관리 기술제안서 (세로형)";
const F = "맑은 고딕";
const C = { dark: "1B1E23", navy: "1B2B45", navy2: "22324E", panel: "16233A", orange: "F26B1F", cream: "F7F3EE", light: "F4F6F9", white: "FFFFFF", ink: "1E2633", gray: "5E6673", lgray: "8C939E", line: "DCE1E7", green: "1E9E5A", red: "D7263D", amber: "E0A100", peach: "FFF4EA", sub: "C9D2E0" };
const D = __dirname;
const SZ = { ...JSON.parse(fs.readFileSync(D + "/img/sizes.json")), ...JSON.parse(fs.readFileSync(D + "/vimg/sizes.json")) };
const PATH = (k) => (k.startsWith("hv_") ? D + "/vimg/" : D + "/img/") + k + ".jpg";
const LOGO_W = D + "/img/logo_w.png", LOGO_N = D + "/img/logo_n.png";
const LU = (n, f = "LuCircleCheck") => (lu[n] ? n : f);
const TOTAL = 22;
let PAGE = 0;

const cache = {};
async function icon(name, color) {
  const k = name + color; if (cache[k]) return cache[k];
  const svg = RDS.renderToStaticMarkup(React.createElement(lu[LU(name)], { color: "#" + color, size: 256, strokeWidth: 1.7 }));
  const buf = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
  return (cache[k] = "image/png;base64," + buf.toString("base64"));
}
async function ic(s, n, x, y, d, c) { s.addImage({ data: await icon(n, c), x, y, w: d, h: d }); }
function t(s, text, x, y, w, h, o = {}) { s.addText(text, { x, y, w, h, fontFace: F, fontSize: 11, color: C.ink, margin: 0, valign: "top", ...o }); }
function rect(s, x, y, w, h, fill, o = {}) {
  s.addShape(o.round ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE, { x, y, w, h, rectRadius: o.round || 0, fill: { color: fill, transparency: o.tr || 0 }, line: o.line ? { color: o.line, width: o.lw || 0.75, dashType: o.dash || "solid" } : { type: "none" }, shadow: o.shadow ? { type: "outer", color: "000000", opacity: 0.13, blur: 7, offset: 2, angle: 90 } : undefined });
}
const oval = (s, x, y, d, fill, line) => s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: line ? { color: line, width: 1.25 } : { type: "none" } });
const hline = (s, x, y, w, c, wt = 0.75) => s.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color: c, width: wt } });
const vline = (s, x, y, h, c, wt = 0.75) => s.addShape(pres.shapes.LINE, { x, y, w: 0, h, line: { color: c, width: wt } });
function pill(s, text, x, y, w, h, fill, color = C.white, size = 10) { rect(s, x, y, w, h, fill, { round: h / 2 }); t(s, text, x, y, w, h, { fontSize: size, bold: true, color, align: "center", valign: "middle" }); }
// cover-crop photo into box
function photo(s, key, x, y, w, h) { const [iw, ih] = SZ[key]; s.addImage({ path: PATH(key), x, y, w: iw / 300, h: ih / 300, sizing: { type: "cover", w, h } }); }
// full-bleed hero (already faded) at top
function hero(s, key, h) { s.addImage({ path: PATH(key), x: 0, y: 0, w: W, h }); }
// fit image inside box (no crop), returns placed box
function fit(s, path, iw, ih, x, y, w, h, align = "c") {
  const r = Math.min(w / iw, h / ih), pw = iw * r, ph = ih * r;
  const px = align === "l" ? x : x + (w - pw) / 2;
  s.addImage({ path, x: px, y: y + (h - ph) / 2, w: pw, h: ph });
  return [px, y + (h - ph) / 2, pw, ph];
}
// parts: [[text, orange?], ...]; "\n" splits lines
function headline(s, parts, x, y, w, h, size, dark) {
  const runs = [];
  parts.forEach(([tx, o]) => {
    const seg = tx.split("\n");
    seg.forEach((sg, i) => runs.push({ text: sg, options: { color: o ? C.orange : dark ? C.white : C.ink, breakLine: i < seg.length - 1 } }));
  });
  t(s, runs, x, y, w, h, { fontSize: size, bold: true, lineSpacingMultiple: 1.08 });
}
function header(s, title, dark, onPhoto) {
  PAGE++;
  const num = String(PAGE).padStart(2, "0");
  if (onPhoto) rect(s, M - 0.12, 0.22, CW + 0.24, 0.42, C.navy, { round: 0.08, tr: 30 });
  const light = dark || onPhoto;
  t(s, [{ text: num + "  ", options: { bold: true, color: C.orange } }, { text: title, options: { bold: true, color: light ? C.white : C.ink } }], M, 0.27, 3.6, 0.32, { fontSize: 10.5, valign: "middle" });
  s.addImage({ path: light ? LOGO_W : LOGO_N, x: W - M - 0.95, y: 0.32, w: 0.95, h: 0.215 });
  if (!onPhoto) rect(s, M, 0.66, 0.45, 0.04, C.orange);
}
function foot(s, text, dark) {
  if (text) t(s, text, M, 9.5, CW - 0.55, 0.36, { fontSize: 7, color: dark ? "8E99AA" : C.lgray, valign: "middle", lineSpacingMultiple: 1.05 });
  t(s, String(PAGE).padStart(2, "0") + " / " + TOTAL, W - M - 0.55, 9.58, 0.55, 0.22, { fontSize: 7.5, bold: true, color: dark ? "8E99AA" : C.lgray, align: "right", valign: "middle" });
}
const note = (s, x) => s.addNotes(x);
const checks = (arr, color = C.orange) => arr.map((v, k) => [{ text: "✓  ", options: { color, bold: true } }, { text: v, options: { breakLine: k < arr.length - 1 } }]).flat();

(async () => {
  let s;
  // ===================== 01 COVER
  s = pres.addSlide(); s.background = { color: C.dark };
  hero(s, "hv_cover", 6.2); PAGE++;
  rect(s, M - 0.12, 0.22, CW + 0.24, 0.42, C.dark, { round: 0.08, tr: 35 });
  t(s, [{ text: "01  ", options: { bold: true, color: C.orange } }, { text: "Proposal", options: { color: "E6E8EC" } }], M, 0.27, 3, 0.32, { fontSize: 10.5, valign: "middle" });
  s.addImage({ path: LOGO_W, x: W - M - 0.95, y: 0.32, w: 0.95, h: 0.215 });
  t(s, "건축물 정보통신설비 유지관리 기술제안서", M, 5.05, CW, 0.35, { fontSize: 13, color: "E6E8EC" });
  t(s, [{ text: "BEYOND", options: { breakLine: true } }, { text: "INSPECTION" }, { text: ".", options: { color: C.orange } }], M, 5.45, CW, 1.6, { fontSize: 40, bold: true, italic: true, color: "EDEEF0", fontFace: "Arial Black", lineSpacingMultiple: 0.92 });
  hline(s, M + 0.03, 7.2, 0.5, "D8DCE2", 1);
  t(s, [{ text: "점검을 넘어,", options: { breakLine: true } }, { text: "건물의 가치를 " }, { text: "관리하다.", options: { color: C.orange, bold: true } }], M, 7.38, CW, 0.95, { fontSize: 20, color: "F0F1F3", lineSpacingMultiple: 1.1 });
  s.addImage({ path: LOGO_W, x: M, y: 8.6, w: 1.5, h: 0.34 });
  t(s, "제안 대상 : [고객사명]   |   제출일 : 2026. 00. 00", M, 9.3, CW, 0.3, { fontSize: 9.5, color: "9AA3B2" });
  note(s, "표지. [고객사명]과 제출일은 발표 전 입력하세요.");

  // ===================== 02 VALUE
  s = pres.addSlide(); s.background = { color: C.navy };
  hero(s, "hv_rack", 4.4); header(s, "사업의 가치", true, true);
  rect(s, M, 3.3, 0.45, 0.05, C.orange);
  headline(s, [["보이지 않는\n정보통신 인프라가\n"], ["건물의 운영", 1], ["을 지탱합니다."]], M, 3.45, CW, 1.75, 26, true);
  t(s, "CCTV, 네트워크, 방송설비 등 정보통신설비는 건물의 안전, 소통, 운영 효율을 책임지는 핵심 기반 시설입니다.", M, 5.25, CW, 0.8, { fontSize: 11.5, color: "D3D7DD", lineSpacingMultiple: 1.25 });
  const vals = [["LuShieldCheck", "안전", "재난 대응 및\n보안 강화"], ["LuWaypoints", "연결", "사람과 공간을 잇는\n네트워크"], ["LuSettings", "운영", "시설 운영의\n안정성 확보"], ["LuChartColumn", "가치", "건물의 자산 가치\n유지 · 향상"]];
  for (let i = 0; i < 4; i++) {
    const x = M + (i % 2) * 2.5, y = 6.25 + Math.floor(i / 2) * 1.6;
    rect(s, x, y, 2.425, 1.45, C.cream, { round: 0.1 });
    await ic(s, vals[i][0], x + 0.2, y + 0.2, 0.45, C.navy);
    t(s, vals[i][1], x + 0.8, y + 0.2, 1.5, 0.45, { fontSize: 16, bold: true, valign: "middle" });
    t(s, vals[i][2], x + 0.2, y + 0.78, 2.1, 0.55, { fontSize: 10, color: C.gray, lineSpacingMultiple: 1.15 });
  }
  foot(s, "", true);
  note(s, "정보통신설비가 건물 운영의 기반이라는 문제 제기. 안전·연결·운영·가치 4가지 관점.");

  // ===================== 03 LEGAL
  s = pres.addSlide(); s.background = { color: C.navy };
  hero(s, "hv_cctv", 3.8); header(s, "관리 체계 및 법적 기준", true, true);
  headline(s, [["법정 기준에 따른\n체계적인 "], ["유지관리.", 1]], M, 3.0, CW, 1.2, 28, true);
  t(s, "정보통신설비의 안정적 운영과 성능 유지를 위해, 법령에 따른 점검 · 관리 체계를 제공합니다.", M, 4.25, CW, 0.7, { fontSize: 11.5, color: "D3D7DD", lineSpacingMultiple: 1.25 });
  const legal = [["LuClipboardList", "유지보수 · 관리점검", "설비 상태 점검 · 연 2회 · 508항목"], ["LuActivity", "성능점검", "법정 기준 정기 측정 · 연 1회 · 367항목"], ["LuDatabase", "기록관리", "점검 결과 · 이력 체계적 보관"], ["LuUsers", "관리자 선임 · 신고", "정보통신설비 관리자 선임 및 관할청 신고"]];
  vline(s, M + 0.4, 5.6, 3.0, C.orange, 1.5);
  for (let i = 0; i < 4; i++) {
    const y = 5.15 + i * 1.02;
    rect(s, M + 0.75, y, CW - 0.75, 0.88, C.cream, { round: 0.1 });
    oval(s, M + 0.15, y + 0.19, 0.5, C.orange);
    t(s, String(i + 1), M + 0.15, y + 0.19, 0.5, 0.5, { fontSize: 15, bold: true, color: C.white, align: "center", valign: "middle" });
    await ic(s, legal[i][0], M + 0.95, y + 0.24, 0.4, C.ink);
    t(s, legal[i][1], M + 1.5, y + 0.1, 2.9, 0.38, { fontSize: 13.5, bold: true, valign: "middle" });
    t(s, legal[i][2], M + 1.5, y + 0.47, 3.0, 0.32, { fontSize: 9.5, color: C.gray, valign: "middle" });
  }
  foot(s, "근거: 과학기술정보통신부 「정보통신설비의 유지보수 · 관리 기준」 · 연간 1,383항목 = 508항목 × 연 2회 + 367항목 × 연 1회", true);
  note(s, "법정 관리 체계 4요소. 유지보수·관리점검(반기 1회, 연 2회, 508항목), 성능점검(연 1회, 367항목), 기록 보관, 관리자 선임·신고.");

  // ===================== 04 OVERVIEW
  s = pres.addSlide(); s.background = { color: C.navy };
  header(s, "한눈에 보는 서비스", true);
  headline(s, [["건물 하나를\n"], ["끝까지 관리", 1], ["해 드립니다."]], M, 0.85, CW, 1.15, 26, true);
  t(s, "점검부터 기록 · 결과서 · 도면 · 이력까지", M, 2.02, CW, 0.32, { fontSize: 12, color: "D3D7DD" });
  const ov = [["01", "현장 점검", "도면과 현장을 대조해\n34종 설비를 직접 확인", "ov6", "LuClipboardList"], ["02", "측정 · 판정", "전문 계측장비로\n기준값과 비교해 판정", "equip_c", "LuGauge"], ["03", "현장 기록", "측정값 · 판정 · 사진을\n점검앱에 실시간 기록", "r_app", "LuSmartphone"], ["04", "결과 리뷰", "점검 결과를 화면으로\n담당자와 함께 확인", "r_dash", "LuMonitor"], ["05", "결과서", "개선 사항까지 정리한\n점검 · 종합평가보고서", "ov5", "LuFileText"], ["06", "도면 · 이력 관리", "2D 도면 · 설비대장 구축,\n점검 이력 지속 관리", "r_plan", "LuLayers"]];
  for (let i = 0; i < 6; i++) {
    const x = M + (i % 2) * 2.5, y = 2.55 + Math.floor(i / 2) * 2.03, w = 2.425, h = 1.9;
    rect(s, x, y, w, h, "F6F3EF", { round: 0.08 });
    photo(s, ov[i][3], x + 0.07, y + 0.07, w - 0.14, 0.92);
    pill(s, ov[i][0] + "  " + ov[i][1], x + 0.12, y + 1.08, 1.75, 0.3, C.orange, C.white, 10);
    await ic(s, ov[i][4], x + 0.12, y + 1.47, 0.3, C.ink);
    t(s, ov[i][2], x + 0.5, y + 1.43, w - 0.58, 0.42, { fontSize: 8.8, valign: "middle", lineSpacingMultiple: 1.05 });
  }
  rect(s, M, 8.72, 0.95, 0.68, C.orange, { round: 0.08 });
  t(s, "제공\n가치", M, 8.72, 0.95, 0.68, { fontSize: 12, bold: true, color: C.white, align: "center", valign: "middle" });
  const pv = [["LuShieldCheck", "안전한 시설 운영"], ["LuChartColumn", "운영 효율 향상"], ["LuLayers", "자산 가치 유지"], ["LuLeaf", "지속 가능한 관리"]];
  for (let i = 0; i < 4; i++) {
    const x = M + 1.1 + (i % 2) * 1.92, y = 8.72 + Math.floor(i / 2) * 0.36;
    await ic(s, pv[i][0], x, y + 0.04, 0.26, C.white);
    t(s, pv[i][1], x + 0.33, y, 1.55, 0.34, { fontSize: 10, bold: true, color: C.white, valign: "middle" });
  }
  note(s, "서비스 전체 흐름 6단계와 제공 가치 4가지.");

  // ===================== 05 SCOPE
  s = pres.addSlide(); s.background = { color: C.light };
  hero(s, "hv_r_rack", 3.9); header(s, "점검 범위와 기술 역량", false, true);
  headline(s, [["경험을 기준으로 만들고,\n"], ["기준을 데이터로 증명", 1], ["합니다."]], M, 3.15, CW, 1.15, 24, false);
  t(s, "34종 정보통신설비를 표준화된 점검항목과 전문 계측장비로 빠짐없이, 정확하게 점검합니다.", M, 4.32, CW, 0.6, { fontSize: 11, color: C.gray, lineSpacingMultiple: 1.2 });
  rect(s, M, 5.05, CW, 1.5, C.navy2, { round: 0.1, shadow: 1 });
  const eq = [["508", "유지보수 · 관리", "× 연 2회"], ["367", "성능점검", "× 연 1회"], ["1,383", "연간 점검 항목", "1회 기준 875개"]];
  for (let k = 0; k < 3; k++) {
    const ex = M + 0.12 + k * 1.68;
    rect(s, ex, 5.17, 1.38, 1.26, k === 2 ? C.orange : "2C3F60", { round: 0.08 });
    t(s, eq[k][0], ex + 0.1, 5.2, 1.25, 0.55, { fontSize: k === 2 ? 22 : 24, bold: true, color: k === 2 ? C.white : C.orange, valign: "middle" });
    t(s, eq[k][1], ex + 0.1, 5.75, 1.25, 0.3, { fontSize: 9.5, bold: true, color: C.white, valign: "middle" });
    t(s, eq[k][2], ex + 0.1, 6.03, 1.25, 0.28, { fontSize: 8, color: k === 2 ? "FFE9DA" : "B8C0CC", valign: "middle" });
    if (k < 2) t(s, k === 0 ? "+" : "=", ex + 1.38, 5.17, 0.3, 1.26, { fontSize: 18, bold: true, color: C.white, align: "center", valign: "middle" });
  }
  const sc = [["LuServer", "34", "종", "정보통신설비", "통신 8 · 방송 1 · 정보 23 · 기타 2", "servers"], ["LuShieldCheck", "58", "항목", "자체 예방점검", "발열 26 · 소음 26 · 환경 3 · 조명 3\n(성능점검 367항목에 포함)", "thermo_s"], ["LuSettings", "12", "종", "계측장비 직접 보유", "전원 4 · 광 4 · 전파 2 · 통신방송 2\n(연 1회 교정 · 예비품 보유)", "meter_pro"]];
  for (let i = 0; i < 3; i++) {
    const y = 6.72 + i * 0.93, h = 0.83;
    rect(s, M, y, CW, h, C.white, { round: 0.08, shadow: 1 });
    rect(s, M, y, 0.07, h, C.orange);
    t(s, [{ text: sc[i][1], options: { fontSize: 22, bold: true, color: C.orange } }, { text: sc[i][2], options: { fontSize: 11, bold: true, color: C.orange } }], M + 0.2, y, 1.2, h, { valign: "middle" });
    t(s, sc[i][3], M + 1.35, y + 0.08, 2.4, 0.3, { fontSize: 11.5, bold: true, valign: "middle" });
    t(s, sc[i][4], M + 1.35, y + 0.38, 2.4, 0.4, { fontSize: 8, color: C.gray, lineSpacingMultiple: 1.05 });
    photo(s, sc[i][5], W - M - 1.0, y + 0.06, 0.92, h - 0.12);
  }
  foot(s, "※ 연간 1,383 = 508 × 연 2회 + 367 × 연 1회 · 출처: kt MOS북부 점검앱 표준 항목, 계측장비 보유 현황", false);
  note(s, "875 = 508 + 367 (각 1회 기준). 연간 1,383항목. 58항목은 성능점검 367항목에 포함.");

  // ===================== 06 PLAN
  s = pres.addSlide(); s.background = { color: C.light };
  header(s, "현장 진단 및 점검계획 수립", false);
  headline(s, [["현장을 정확히 이해하고,\n체계적인 "], ["점검 계획", 1], ["을 세웁니다."]], M, 0.85, CW, 1.1, 22, false);
  t(s, "도면과 현장을 대조하여 설비의 종류 · 수량 · 위치를 확인하고, 점검 범위와 일정을 수립합니다.", M, 1.98, CW, 0.58, { fontSize: 11, color: C.gray, lineSpacingMultiple: 1.2 });
  photo(s, "r_panel", M, 2.65, CW, 2.9);
  rect(s, M, 5.7, CW, 2.0, C.white, { round: 0.1, shadow: 1 });
  photo(s, "r_plan", M + 0.12, 5.82, 2.5, 1.76);
  t(s, "현장 확인 항목", M + 2.77, 5.85, 2.05, 0.32, { fontSize: 11.5, bold: true, valign: "middle" });
  t(s, checks(["설비 종류 (34종 기준)", "설비 수량 · 설치 위치", "배선 · 연결 관계", "설치 환경 · 접근성"]), M + 2.77, 6.2, 2.1, 1.35, { fontSize: 9.8, lineSpacingMultiple: 1.45 });
  const pl = [["LuMap", "도면 검토", "기존 도면 · 자료 확인"], ["LuScanSearch", "현장 확인", "도면과 현장 대조"], ["LuClipboardList", "설비 현황 정리", "종류 · 수량 · 위치"], ["LuCalendarDays", "점검계획 수립", "범위 · 일정 · 인력"]];
  t(s, "주요 수행 과정", M, 7.82, 2, 0.3, { fontSize: 11, bold: true, color: C.orange, valign: "middle" });
  for (let i = 0; i < 4; i++) {
    const x = M + (i % 2) * 2.5, y = 8.17 + Math.floor(i / 2) * 0.66;
    rect(s, x, y, 2.425, 0.58, C.white, { round: 0.08, shadow: 1 });
    oval(s, x + 0.1, y + 0.12, 0.34, C.orange);
    t(s, String(i + 1), x + 0.1, y + 0.12, 0.34, 0.34, { fontSize: 10, bold: true, color: C.white, align: "center", valign: "middle" });
    t(s, [{ text: pl[i][1], options: { bold: true, fontSize: 10.5, breakLine: true } }, { text: pl[i][2], options: { fontSize: 8.5, color: C.gray } }], x + 0.55, y, 1.85, 0.58, { valign: "middle" });
  }
  note(s, "현장 진단: 도면 검토 → 현장 확인 → 설비 현황 정리 → 점검계획 수립.");

  // ===================== 07 2D
  s = pres.addSlide(); s.background = { color: C.navy };
  header(s, "현장조사 및 설비 도면 구축 (2D)", true);
  headline(s, [["관리의 기준이 되는\n"], ["2D 도면", 1], ["을 구축합니다."]], M, 0.85, CW, 1.1, 24, true);
  t(s, "현장조사로 설비 현황을 정확히 파악해 평면도와 설비대장을 만듭니다.", M, 1.98, CW, 0.5, { fontSize: 11, color: "D3D7DD" });
  const ph7 = CW / (2295 / 1500);
  photo(s, "r_plan", M, 2.55, CW, ph7);
  rect(s, M, 2.55, CW, ph7, "000000", { tr: 100, line: "3A4A66" });
  pill(s, "정보통신설비 2D 평면도 (예시)", M + 0.1, 2.65, 2.3, 0.3, C.orange, C.white, 9.5);
  const ty = 2.55 + ph7 + 0.18;
  rect(s, M, ty, CW, 2.55, C.panel, { round: 0.08, line: "3A4A66" });
  await ic(s, "LuClipboardList", M + 0.15, ty + 0.12, 0.3, C.orange);
  t(s, [{ text: "설비대장 ", options: { bold: true, fontSize: 12 } }, { text: "(예시)", options: { fontSize: 9 } }], M + 0.52, ty + 0.1, 3, 0.34, { color: C.white, valign: "middle" });
  const hO = { bold: true, color: C.white, fill: { color: "2A3B58" }, align: "center" };
  const rows7 = [["1", "통신랙 (MDF)", "3F MDF실", "1"], ["2", "서버랙", "3F 서버실", "4"], ["3", "CCTV", "3F 복도 / 공용부", "12"], ["4", "방송 (스피커)", "각 층 공용부", "8"], ["5", "무선 AP", "사무공간", "6"]];
  s.addTable([[{ text: "No", options: hO }, { text: "설비명", options: hO }, { text: "위치", options: hO }, { text: "수량", options: hO }], ...rows7.map((r) => r.map((v) => ({ text: v, options: { color: "E6EAF0", align: "center" } })))],
    { x: M + 0.12, y: ty + 0.52, w: CW - 0.24, colW: [0.45, 1.55, 1.95, 0.73], rowH: 0.31, fontFace: F, fontSize: 9.5, valign: "middle", border: { type: "solid", pt: 0.5, color: "3A4A66" }, fill: { color: C.panel } });
  const b7 = [["LuMapPin", "설비 위치 파악"], ["LuWaypoints", "연결 관계 확인"], ["LuLayers", "관리자료 확보"]];
  const by7 = ty + 2.7;
  for (let i = 0; i < 3; i++) {
    const x = M + i * 1.65;
    await ic(s, b7[i][0], x + 0.05, by7 + 0.05, 0.3, C.orange);
    t(s, b7[i][1], x + 0.42, by7, 1.2, 0.4, { fontSize: 9.8, bold: true, color: C.white, valign: "middle" });
  }
  foot(s, "※ 도면 · 대장은 예시 화면이며 실제 건물 기준으로 작성합니다.", true);
  note(s, "현장조사 후 2D 평면도와 설비대장을 구축해 관리의 기준 자료로 제공.");

  // ===================== 08 JUDGE
  s = pres.addSlide(); s.background = { color: C.light };
  header(s, "현장 점검과 판정", false);
  headline(s, [["설비마다 다른 기준,\n"], ["측정값으로 판단", 1], ["합니다."]], M, 0.85, CW, 1.1, 24, false);
  t(s, "주요 설비를 전문 계측장비로 측정하고, 기준값과 비교해 적합 여부를 판정합니다.", M, 1.98, CW, 0.55, { fontSize: 11, color: C.gray, lineSpacingMultiple: 1.2 });
  const jd = [["LuZap", "접지저항 측정", "접지설비의 유효성 및 안전성 확인", "j1", "≤ 10 Ω", "2.7 Ω"], ["LuShare2", "광 수신 레벨 측정", "광통신 신호의 세기 및 품질 확인", "j2", "-10 ~ -3 dBm", "-6.8 dBm"], ["LuRadioTower", "방송 공동수신 측정", "TV 방송 신호의 수신 레벨 확인", "j3", "57 ~ 80 dBμV", "72.5 dBμV"]];
  for (let i = 0; i < 3; i++) {
    const y = 2.62 + i * 1.92, h = 1.8, x = M + 2.05;
    rect(s, M, y, CW, h, C.white, { round: 0.08, shadow: 1 });
    photo(s, jd[i][3], M, y, 1.95, h);
    await ic(s, jd[i][0], x, y + 0.13, 0.32, C.orange);
    t(s, jd[i][1], x + 0.4, y + 0.1, 2.4, 0.38, { fontSize: 12.5, bold: true, valign: "middle" });
    t(s, jd[i][2], x, y + 0.5, 2.8, 0.3, { fontSize: 8.8, color: C.gray, valign: "middle" });
    t(s, "판정 기준", x, y + 0.88, 1.3, 0.22, { fontSize: 8.5, color: C.gray });
    t(s, jd[i][4], x, y + 1.08, 1.4, 0.36, { fontSize: 12, bold: true, color: C.orange, valign: "middle" });
    t(s, "측정값(예시)", x + 1.45, y + 0.88, 1.3, 0.22, { fontSize: 8.5, color: C.gray });
    t(s, jd[i][5], x + 1.45, y + 1.08, 1.4, 0.36, { fontSize: 12, bold: true, valign: "middle" });
    pill(s, "✓ 적합", x, y + 1.46, 0.85, 0.27, C.green, C.white, 9.5);
  }
  const pr7 = [["LuFileSearch", "기준값 확인"], ["LuGauge", "현장 계측"], ["LuShieldCheck", "적합 판정"], ["LuSmartphone", "앱 기록"]];
  rect(s, M, 8.45, CW, 0.88, C.white, { round: 0.08, shadow: 1 });
  for (let i = 0; i < 4; i++) {
    const x = M + 0.1 + i * 1.2;
    await ic(s, pr7[i][0], x + 0.38, 8.53, 0.32, C.navy);
    t(s, pr7[i][1], x, 8.88, 1.08, 0.36, { fontSize: 9.5, bold: true, align: "center", valign: "middle" });
    if (i < 3) t(s, "›", x + 1.05, 8.53, 0.2, 0.7, { fontSize: 16, bold: true, color: C.orange, align: "center", valign: "middle" });
  }
  foot(s, "※ 판정 기준은 설비 · 규격별 적용 기준에 따르며, 측정값은 예시입니다.", false);
  note(s, "측정 사례 3종(접지저항, 광 수신 레벨, 방송 공동수신). 측정값은 예시.");

  // ===================== 09 PRECISE (HIOKI)
  s = pres.addSlide(); s.background = { color: C.navy };
  header(s, "정밀 계측 및 상태 판정", true);
  headline(s, [["측정값으로\n설비의 상태를\n"], ["객관적으로 판단", 1], ["합니다."]], M, 0.85, CW, 1.6, 24, true);
  t(s, "전기설비의 안전성을 확인하기 위해 정해진 기준에 따라 정밀 계측을 수행하고, 측정값을 근거로 적합 여부를 판정합니다.", M, 2.5, CW, 0.75, { fontSize: 10.5, color: "D3D7DD", lineSpacingMultiple: 1.25 });
  photo(s, "meter", M, 3.35, 2.4, 2.2); photo(s, "ground", M + 2.525, 3.35, 2.4, 2.2);
  t(s, "접지저항계 정밀 계측", M, 5.6, 2.4, 0.25, { fontSize: 8.5, color: "AEB7C4" });
  t(s, "현장 접지저항 측정", M + 2.525, 5.6, 2.4, 0.25, { fontSize: 8.5, color: "AEB7C4" });
  t(s, "접지저항 측정 사례", M, 5.98, CW, 0.32, { fontSize: 12, bold: true, color: C.orange, valign: "middle" });
  const mc = [["LuClipboardList", "판정 기준", "10 Ω 이하", C.orange], ["LuGauge", "실측 결과", "2.7 Ω", C.orange], ["LuShieldCheck", "판정", "적합", C.green]];
  for (let i = 0; i < 3; i++) {
    const x = M + i * 1.68;
    rect(s, x, 6.35, 1.56, 1.25, C.white, { round: 0.08 });
    await ic(s, mc[i][0], x + 0.12, 6.47, 0.28, C.navy);
    t(s, mc[i][1], x + 0.45, 6.45, 1.05, 0.32, { fontSize: 9.5, bold: true, color: C.gray, valign: "middle" });
    t(s, mc[i][2], x + 0.1, 6.85, 1.4, 0.6, { fontSize: 19, bold: true, color: mc[i][3], valign: "middle" });
  }
  rect(s, M, 7.75, CW, 1.55, C.white, { round: 0.08 });
  await ic(s, "LuSettings", M + 0.15, 7.88, 0.3, C.ink);
  t(s, "측정 개요", M + 0.52, 7.86, 2, 0.34, { fontSize: 12, bold: true, valign: "middle" });
  t(s, [["측정 장비", "HIOKI FT6031-50"], ["측정 위치", "본관 접지단자 (PE)"], ["측정 방법", "3극법 (보조접지봉 사용)"]].map(([a, b], k) => [{ text: "·  " + a + "   ", options: { bold: true, color: C.gray } }, { text: b, options: { bold: true, breakLine: k < 2 } }]).flat(), M + 0.2, 8.25, CW - 0.4, 0.95, { fontSize: 10.5, lineSpacingMultiple: 1.45 });
  foot(s, "※ 판정 기준은 설비 · 규격별 적용 기준에 따르며, 측정 사례의 수치는 예시입니다.", true);
  note(s, "접지저항 정밀 계측 사례. 기준 10Ω 이하, 실측 2.7Ω → 적합. 수치는 예시.");

  // ===================== 10 PREVENT
  s = pres.addSlide(); s.background = { color: C.light };
  header(s, "자체 예방점검", false);
  headline(s, [["법정 점검을 넘어,\n"], ["이상 징후를 미리 발견", 1], ["합니다."]], M, 0.85, CW, 1.1, 24, false);
  t(s, "자체 예방점검(58항목)으로 잠재적인 이상을 조기에 확인해 장애와 운영 중단을 예방합니다.", M, 1.98, CW, 0.55, { fontSize: 11, color: C.gray, lineSpacingMultiple: 1.2 });
  photo(s, "thermo_eng", M, 2.62, CW, 2.0);
  pill(s, "열화상 카메라 예방점검", M + 0.12, 2.74, 2.0, 0.3, C.navy, C.white, 9.5);
  rect(s, M, 4.77, CW, 2.45, C.white, { round: 0.08, shadow: 1 });
  pill(s, "점검 사례 (예시)", M + 0.12, 4.88, 1.4, 0.3, C.orange, C.white, 9.5);
  t(s, "분전반 접속부 온도 점검", M + 1.62, 4.88, 3.2, 0.3, { fontSize: 12, bold: true, valign: "middle" });
  photo(s, "th_ok", M + 0.12, 5.3, 2.3, 1.1); photo(s, "th_ng", M + 2.505, 5.3, 2.3, 1.1);
  const tv = [["기준 (ΔT)", "≤ 40 ℃", "부하 상태 고려"], ["측정값 (ΔT)", "44.8 ℃", "78.4 − 33.6 ℃"]];
  for (let i = 0; i < 2; i++) t(s, [{ text: tv[i][0], options: { fontSize: 8.5, color: C.gray, breakLine: true } }, { text: tv[i][1], options: { fontSize: 15, bold: true, color: C.orange, breakLine: true } }, { text: tv[i][2], options: { fontSize: 7.5, color: C.gray } }], M + 0.15 + i * 1.5, 6.47, 1.45, 0.72, { valign: "middle" });
  rect(s, M + 3.1, 6.5, 1.7, 0.65, C.orange, { round: 0.08 });
  t(s, [{ text: "조치 권고", options: { bold: true, fontSize: 10.5, breakLine: true } }, { text: "접속부 체결 확인 · 보수", options: { fontSize: 8 } }], M + 3.18, 6.5, 1.6, 0.65, { color: C.white, valign: "middle" });
  rect(s, M, 7.37, CW, 1.05, C.white, { round: 0.08, shadow: 1 });
  t(s, [{ text: "58", options: { fontSize: 26, bold: true, color: C.orange } }, { text: "항목", options: { fontSize: 12, bold: true, color: C.orange, breakLine: true } }, { text: "성능점검 367항목에 포함", options: { fontSize: 7.5, color: C.gray } }], M + 0.15, 7.4, 1.4, 1.0, { valign: "middle" });
  const pv8 = [["LuThermometer", "이상 발열", "26"], ["LuActivity", "이상 소음", "26"], ["LuSettings", "설치 환경", "3"], ["LuLightbulb", "조명", "3"]];
  for (let i = 0; i < 4; i++) {
    const x = M + 1.6 + i * 0.83;
    await ic(s, pv8[i][0], x + 0.24, 7.5, 0.32, C.navy);
    t(s, [{ text: pv8[i][1], options: { bold: true, breakLine: true } }, { text: pv8[i][2] + "항목", options: { color: C.gray, fontSize: 7.5 } }], x, 7.86, 0.8, 0.5, { fontSize: 8.5, align: "center" });
  }
  rect(s, M, 8.55, CW, 0.88, C.peach, { round: 0.08 });
  t(s, "기대 효과", M + 0.15, 8.55, 1, 0.88, { fontSize: 11.5, bold: true, color: C.orange, valign: "middle" });
  t(s, checks(["설비 이상 조기 발견 및 선제 조치", "장애 · 서비스 중단 리스크 감소", "설비 수명 연장 및 유지비 절감"]), M + 1.2, 8.58, 3.6, 0.82, { fontSize: 9, bold: true, valign: "middle", lineSpacingMultiple: 1.2 });
  note(s, "자체 예방점검 58항목(발열 26, 소음 26, 환경 3, 조명 3). 열화상 사례와 기준은 예시.");

  // ===================== 11 DIGITAL RECORD
  s = pres.addSlide(); s.background = { color: C.light };
  header(s, "디지털 현장기록", false);
  headline(s, [["점검의 모든 과정을\n현장에서 "], ["디지털로 기록", 1], ["합니다."]], M, 0.85, CW, 1.1, 24, false);
  t(s, "점검 결과를 모바일로 실시간 기록하여 측정값, 판정, 사진 등 객관적인 증거를 남깁니다.", M, 1.98, CW, 0.55, { fontSize: 11, color: C.gray, lineSpacingMultiple: 1.2 });
  const ah = CW / (1800 / 1070);
  rect(s, M, 2.6, CW, ah + 0.42, C.navy, { round: 0.08 });
  t(s, "kt MOS북부 정보통신설비 점검 시스템 화면", M + 0.15, 2.6, CW - 0.3, 0.38, { fontSize: 10, bold: true, color: C.white, valign: "middle" });
  photo(s, "r_app", M + 0.06, 2.98, CW - 0.12, ah - 0.07);
  const ry = 2.6 + ah + 0.55;
  photo(s, "lt_result", M, ry, 2.6, 1.52);
  pill(s, "점검 결과 화면 (시연)", M + 0.08, ry + 0.08, 1.55, 0.26, C.navy, C.white, 8);
  t(s, checks(["현장 즉시 입력", "위치 · 사진 저장", "기록 자동 누적", "휴대폰 · 태블릿 · PC"]), M + 2.75, ry, 2.15, 1.52, { fontSize: 10.5, bold: true, valign: "middle", lineSpacingMultiple: 1.55 });
  const rc = [["LuGauge", "측정값", "예: 2.7 Ω"], ["LuShieldCheck", "판정 결과", "적합 / 부적합"], ["LuImage", "현장 사진", "설비 · 측정 위치"], ["LuFileText", "점검 이력", "일시 · 담당자"]];
  const gy = ry + 1.67;
  t(s, "기록 항목", M, gy, 2, 0.28, { fontSize: 11, bold: true, color: C.orange, valign: "middle" });
  for (let i = 0; i < 4; i++) {
    const x = M + (i % 2) * 2.5, y = gy + 0.35 + Math.floor(i / 2) * 0.68;
    rect(s, x, y, 2.425, 0.6, C.white, { round: 0.08, shadow: 1 });
    await ic(s, rc[i][0], x + 0.15, y + 0.15, 0.3, C.orange);
    t(s, [{ text: rc[i][1], options: { bold: true, fontSize: 10.5, breakLine: true } }, { text: rc[i][2], options: { fontSize: 8.5, color: C.gray } }], x + 0.58, y, 1.8, 0.6, { valign: "middle" });
  }
  note(s, "현장 기록 4요소: 측정값, 판정 결과, 현장 사진, 점검 이력. 화면은 실제 점검 시스템.");

  // ===================== 12 REVIEW
  s = pres.addSlide(); s.background = { color: C.light };
  header(s, "결과 리뷰", false);
  headline(s, [["전달에 그치지 않고,\n"], ["고객과 함께 검토", 1], ["합니다."]], M, 0.85, CW, 1.1, 24, false);
  t(s, "측정 결과를 한눈에 확인하고, 보완 필요 여부와 관리 방향을 고객과 함께 검토합니다.", M, 1.98, CW, 0.55, { fontSize: 11, color: C.gray, lineSpacingMultiple: 1.2 });
  const dh = CW / 1.6;
  photo(s, "r_dash", M, 2.6, CW, dh);
  rect(s, M, 2.6, CW, dh, "000000", { tr: 100, line: C.line });
  pill(s, "실제 점검 시스템 결과 화면", M + 0.1, 2.7, 2.0, 0.28, C.orange, C.white, 8.5);
  const kp = [["LuChartColumn", "측정 건수", "315", "건"], ["LuCircleCheck", "통과율", "98.3", "%"], ["LuTriangleAlert", "보완 필요", "11", "건"], ["LuLayers", "점검 설비", "34", "종"]];
  const ky = 2.6 + dh + 0.15;
  for (let i = 0; i < 4; i++) {
    const x = M + i * 1.25;
    rect(s, x, ky, 1.175, 0.95, C.white, { round: 0.08, shadow: 1 });
    await ic(s, kp[i][0], x + 0.1, ky + 0.1, 0.24, i === 2 ? C.orange : C.navy);
    t(s, kp[i][1], x + 0.38, ky + 0.08, 0.8, 0.28, { fontSize: 8.5, bold: true, color: C.gray, valign: "middle" });
    t(s, [{ text: kp[i][2], options: { fontSize: 18, bold: true } }, { text: " " + kp[i][3], options: { fontSize: 9, bold: true } }], x + 0.1, ky + 0.4, 1.05, 0.48, { color: i === 2 ? C.orange : C.ink, valign: "middle" });
  }
  const cy = ky + 1.1;
  rect(s, M, cy, CW, 1.65, C.white, { round: 0.08, shadow: 1 });
  t(s, [{ text: "보완 필요 11건 ", options: { bold: true } }, { text: "분야별 건수", options: { fontSize: 8.5, color: C.gray } }], M + 0.15, cy + 0.06, 3, 0.3, { fontSize: 10.5, valign: "middle" });
  s.addChart(pres.charts.BAR, [{ name: "건", labels: ["접지저항 초과", "조도 미달", "단자함 고정 불량", "케이블 수용공간", "저장공간 관리"], values: [3, 3, 3, 1, 1] }],
    { x: M + 0.05, y: cy + 0.33, w: CW - 0.15, h: 1.3, barDir: "bar", chartColors: [C.orange], catAxisLabelFontSize: 8, catAxisLabelFontFace: F, valAxisHidden: true, valGridLine: { style: "none" }, showValue: true, dataLabelFontSize: 8, catAxisOrientation: "maxMin", barGapWidthPct: 45, catAxisLineShow: false });
  const py = cy + 1.8;
  const pr9 = ["기준 밖 항목 확인", "원인 분석", "위치 확인", "다음 조치 (보완)"];
  for (let i = 0; i < 4; i++) {
    const x = M + i * 1.25;
    rect(s, x, py, 1.12, 0.42, i === 3 ? C.orange : C.navy, { round: 0.21 });
    t(s, pr9[i], x, py, 1.12, 0.42, { fontSize: 8.3, bold: true, color: C.white, align: "center", valign: "middle" });
    if (i < 3) t(s, "›", x + 1.12, py, 0.13, 0.42, { fontSize: 13, bold: true, color: C.orange, align: "center", valign: "middle" });
  }
  foot(s, "※ 화면 구성은 소개용 예시이며, 수치는 실제 점검 결과(건물 1개 동) 기준", false);
  note(s, "측정 315건, 658개 중 647개 통과(98.3%), 보완 11건.");

  // ===================== 13 ANALYSIS
  s = pres.addSlide(); s.background = { color: C.light };
  header(s, "점검 결과 분석", false);
  headline(s, [["데이터로 원인을 찾고,\n"], ["관리 방안을 제시", 1], ["합니다."]], M, 0.85, CW, 1.1, 24, false);
  t(s, "측정 데이터로 이상 원인과 개선 우선순위를 분석해 유지관리 의사결정을 지원합니다.", M, 1.98, CW, 0.55, { fontSize: 11, color: C.gray, lineSpacingMultiple: 1.2 });
  const pr10 = [["LuClipboardCheck", "상태 평가", "정상·주의·불량"], ["LuListOrdered", "개선 우선순위", "긴급·단기·중장기"], ["LuWrench", "개선 권고안", "보수·교체·보강"], ["LuCalendarClock", "후속 관리", "일정·비용·효과"]];
  rect(s, M, 2.6, CW, 0.95, C.white, { round: 0.08, shadow: 1 });
  for (let i = 0; i < 4; i++) {
    const x = M + 0.05 + i * 1.22;
    await ic(s, pr10[i][0], x + 0.43, 2.66, 0.3, C.navy);
    t(s, pr10[i][1], x, 2.98, 1.18, 0.26, { fontSize: 9, bold: true, align: "center", valign: "middle" });
    t(s, pr10[i][2], x, 3.22, 1.18, 0.24, { fontSize: 7.5, color: C.gray, align: "center", valign: "middle" });
    if (i < 3) vline(s, x + 1.2, 2.72, 0.7, C.line);
  }
  rect(s, M, 3.7, 2.38, 2.75, C.white, { round: 0.08, shadow: 1 });
  t(s, [{ text: "점검 결과  ", options: { bold: true } }, { text: "통과율 98.3%", options: { fontSize: 8.5, bold: true, color: C.orange } }], M + 0.12, 3.76, 2.2, 0.28, { fontSize: 10 });
  const fn13 = [["점검 항목", "658", "FFF4EA", C.ink], ["기준 통과", "647", "FFC48A", C.ink], ["보완 필요", "11", C.orange, C.white], ["보완 분야", "5", C.navy2, C.white]];
  for (let i = 0; i < 4; i++) {
    const fw = 2.15 - i * 0.3, fx = M + 0.12 + i * 0.15, fy = 4.12 + i * 0.57;
    s.addShape(pres.shapes.TRAPEZOID, { x: fx, y: fy, w: fw, h: 0.52, fill: { color: fn13[i][2] }, line: { type: "none" }, rotate: 180 });
    t(s, [{ text: fn13[i][0] + "  ", options: { fontSize: 8, bold: true } }, { text: fn13[i][1], options: { fontSize: 14, bold: true } }], fx, fy, fw, 0.52, { color: fn13[i][3], align: "center", valign: "middle" });
  }
  const ux = M + 2.53, uw = 2.395;
  rect(s, ux, 3.7, uw, 2.75, C.white, { round: 0.08, shadow: 1 });
  t(s, [{ text: "보완 11건 ", options: { bold: true } }, { text: "급한 정도", options: { fontSize: 8, color: C.gray } }], ux + 0.12, 3.76, 2.2, 0.28, { fontSize: 10 });
  const ur = [["접지 불량 (안전)", 3, "긴급", C.red], ["설비실 조명 어두움", 3, "중요", C.amber], ["단자함 고정 불량", 3, "중요", C.amber], ["케이블 공간 부족", 1, "일반", C.green], ["저장공간 관리", 1, "일반", C.green]];
  ur.forEach(([nm, n, lv, col], r) => {
    const yy = 4.12 + r * 0.45;
    if (r % 2 === 0) rect(s, ux + 0.06, yy, uw - 0.12, 0.4, C.light);
    t(s, nm, ux + 0.12, yy, 1.3, 0.4, { fontSize: 8.3, bold: true, valign: "middle" });
    t(s, n + "건", ux + 1.4, yy, 0.38, 0.4, { fontSize: 8.5, bold: true, color: col, valign: "middle" });
    pill(s, lv, ux + 1.8, yy + 0.08, 0.5, 0.24, col, C.white, 8);
  });
  rect(s, M, 6.6, CW, 2.8, C.white, { round: 0.08, shadow: 1 });
  rect(s, M, 6.6, CW, 0.42, C.navy, { round: 0.08 }); rect(s, M, 6.8, CW, 0.22, C.navy);
  t(s, "분석 사례   |   접지설비 보완 (예시)", M + 0.15, 6.6, CW - 0.3, 0.42, { fontSize: 11, bold: true, color: C.white, valign: "middle" });
  photo(s, "ov3", M + 0.12, 7.13, 1.75, 1.22);
  const cs = [["위치", "지하 1층 통신실"], ["설비", "접지설비"], ["측정값", "11.4 Ω"], ["기준값", "≤ 10 Ω"], ["판정", "보완 필요"]];
  cs.forEach(([a, b], i) => {
    const yy = 7.12 + i * 0.245, red = i === 4;
    t(s, a, M + 2.02, yy, 0.75, 0.24, { fontSize: 9, bold: true, color: red ? C.red : C.gray, valign: "middle" });
    t(s, b, M + 2.8, yy, 2.0, 0.24, { fontSize: 9.5, bold: true, color: red ? C.red : C.ink, valign: "middle" });
  });
  const rcx = [["LuSearch", "원인 분석", ["기준 초과 (11.4 Ω)", "접지 연결부 접촉 불량"]], ["LuWrench", "개선 방안", ["접지 연결부 정비", "정비 후 같은 자리 재측정"]]];
  for (let k = 0; k < 2; k++) {
    const x = M + 0.15 + k * 2.4;
    await ic(s, rcx[k][0], x, 8.5, 0.26, C.orange);
    t(s, rcx[k][1], x + 0.33, 8.47, 1.8, 0.32, { fontSize: 10.5, bold: true, valign: "middle" });
    t(s, checks(rcx[k][2]), x, 8.82, 2.3, 0.52, { fontSize: 8.5, lineSpacingMultiple: 1.2 });
  }
  if (true) vline(s, M + 2.46, 8.5, 0.82, C.line);
  foot(s, "출처: 종합평가보고서(건물 1개 동) 보완 필요 11건 · 분석 사례의 위치 · 수치는 예시", false);
  note(s, "점검 658항목 중 647 통과(98.3%), 보완 11건. 분석 사례는 예시.");

  // ===================== 14 RESULT (종합평가보고서 실측 분석)
  s = pres.addSlide(); s.background = { color: C.light };
  header(s, "점검 결과 분석 및 개선 제안", false);
  headline(s, [["실측 데이터로 확인한\n"], ["종합 결과와 개선 우선순위", 1]], M, 0.85, CW, 1.1, 22, false);
  t(s, "종합평가보고서 실측 분석 예시 · 건물 1개 동 · 점검 658항목 · 장비 측정 315건 · 보완 11건", M, 2.0, 3.4, 0.75, { fontSize: 9.5, color: C.gray, lineSpacingMultiple: 1.2 });
  rect(s, W - M - 1.4, 1.98, 1.4, 0.85, C.navy, { round: 0.08, shadow: 1 });
  t(s, "S", W - M - 1.35, 1.98, 0.6, 0.85, { fontSize: 32, bold: true, color: C.orange, align: "center", valign: "middle" });
  t(s, [{ text: "종합 등급", options: { bold: true, breakLine: true } }, { text: "(예시)", options: { fontSize: 7.5, color: C.sub } }], W - M - 0.75, 1.98, 0.7, 0.85, { fontSize: 9, color: C.white, valign: "middle" });
  rect(s, M, 2.98, CW, 1.75, C.white, { round: 0.08, shadow: 1 });
  const dn = [["98.3%", "점검 항목 통과", "647 / 658 항목", 647, 11, C.orange], ["97.1%", "장비 측정 통과", "306 / 315 건", 306, 9, C.navy2]];
  for (let i = 0; i < 2; i++) {
    const x = M + 0.1 + i * 2.45;
    s.addChart(pres.charts.DOUGHNUT, [{ name: "r", labels: ["통과", "보완"], values: [dn[i][3], dn[i][4]] }], { x, y: 3.1, w: 1.25, h: 1.25, holeSize: 66, chartColors: [dn[i][5], "E6E9EE"], showLegend: false, showValue: false, showLabel: false, dataBorder: { pt: 0.5, color: "FFFFFF" } });
    t(s, "통과", x, 3.1, 1.25, 1.25, { fontSize: 9, bold: true, color: C.gray, align: "center", valign: "middle" });
    t(s, [{ text: dn[i][0], options: { fontSize: 16, bold: true, color: dn[i][5], breakLine: true } }, { text: dn[i][1], options: { fontSize: 9, bold: true, breakLine: true } }, { text: dn[i][2], options: { fontSize: 8, color: C.gray } }], x + 1.28, 3.2, 1.15, 1.05, { valign: "middle" });
  }
  vline(s, M + 2.46, 3.15, 1.4, C.line);
  const kp14 = [["점검 항목", "658", "개", C.ink], ["통과", "647", "개", C.green], ["보완 필요", "11", "건", C.orange], ["장비 측정", "315", "건", C.navy2]];
  for (let i = 0; i < 4; i++) {
    const x = M + i * 1.25;
    rect(s, x, 4.88, 1.175, 0.95, C.white, { round: 0.08, shadow: 1 });
    t(s, kp14[i][0], x + 0.1, 4.92, 1.0, 0.28, { fontSize: 8.5, bold: true, color: C.gray, valign: "middle" });
    t(s, [{ text: kp14[i][1], options: { fontSize: 19, bold: true } }, { text: " " + kp14[i][2], options: { fontSize: 9, bold: true } }], x + 0.1, 5.2, 1.05, 0.55, { color: kp14[i][3], valign: "middle" });
  }
  rect(s, M, 5.98, CW, 1.82, C.white, { round: 0.08, shadow: 1 });
  t(s, [{ text: "보완 11건 우선순위  ", options: { bold: true } }, { text: "위험한 것부터 정비", options: { fontSize: 8.5, color: C.gray } }], M + 0.15, 6.03, 4, 0.3, { fontSize: 10.5, valign: "middle" });
  ur.forEach(([nm, n, lv, col], r) => {
    const yy = 6.38 + r * 0.275;
    if (r % 2 === 0) rect(s, M + 0.1, yy, CW - 0.2, 0.26, C.light);
    t(s, (r + 1) + ".  " + nm, M + 0.18, yy, 2.3, 0.26, { fontSize: 9, bold: true, valign: "middle" });
    for (let q = 0; q < 3; q++) rect(s, M + 2.55 + q * 0.22, yy + 0.05, 0.18, 0.16, q < n ? col : "FFFFFF", { line: q < n ? undefined : "CFD6DE", lw: 0.5 });
    t(s, n + "건", M + 3.3, yy, 0.5, 0.26, { fontSize: 9, bold: true, color: col, valign: "middle" });
    pill(s, lv, M + 4.05, yy + 0.03, 0.68, 0.2, col, C.white, 8);
  });
  rect(s, M, 7.95, CW, 1.45, C.white, { round: 0.08, shadow: 1 });
  t(s, [{ text: "실측 보완 사례  ", options: { bold: true } }, { text: "지하 1층 통신실 · 접지저항", options: { fontSize: 8.5, color: C.gray } }], M + 0.15, 8.0, 4.6, 0.3, { fontSize: 10.5, valign: "middle" });
  const bx = M + 0.2, bw = CW - 0.4, bmax = 14, by = 8.62;
  rect(s, bx, by, bw, 0.32, "EEF1F5", { round: 0.05 });
  rect(s, bx, by, bw * 11.4 / bmax, 0.32, C.orange, { round: 0.05 });
  t(s, "실측 11.4 Ω", bx + 0.1, by, 1.6, 0.32, { fontSize: 10, bold: true, color: C.white, valign: "middle" });
  const tx = bx + bw * 10 / bmax;
  vline(s, tx, by - 0.1, 0.52, C.navy, 1.75);
  t(s, "기준 ≤ 10 Ω", tx - 1.2, by - 0.32, 1.15, 0.22, { fontSize: 8.5, bold: true, color: C.navy, align: "right", valign: "middle" });
  await ic(s, "LuCircleCheck", bx, 9.05, 0.24, C.green);
  t(s, [{ text: "접지 연결부 정비 → ", options: { bold: true } }, { text: "같은 자리 재측정 완료", options: { bold: true, color: C.green } }], bx + 0.3, 9.02, 4, 0.3, { fontSize: 9.5, valign: "middle" });
  foot(s, "출처: 종합평가보고서(건물 1개 동) 실측 분석 · 종합 등급 및 사례 수치는 예시", false);
  note(s, "종합평가보고서 실측 분석 예시. 98.3%(647/658), 97.1%(306/315), 보완 11건. S 등급은 예시.");

  // ===================== 15 TWIN
  s = pres.addSlide(); s.background = { color: C.navy };
  header(s, "3D 디지털 트윈 (선택 서비스)", true);
  headline(s, [["설비를 입체적으로 확인하는\n"], ["3D 디지털 트윈", 1], ["을 제공합니다."]], M, 0.85, CW, 1.1, 22, true);
  t(s, "구축된 2D 도면과 설비대장을 연계해, 정보통신설비의 위치와 정보를 3D 공간에서 직관적으로 확인합니다.", M, 1.98, CW, 0.58, { fontSize: 10.5, color: "D3D7DD", lineSpacingMultiple: 1.2 });
  const th = CW / (1800 / 1098);
  photo(s, "twin", M, 2.65, CW, th);
  const vw = ["전체보기", "층별보기", "설비보기", "점검이력"], vi = ["LuHouse", "LuLayers", "LuServer", "LuCalendarDays"];
  const vy = 2.65 + th + 0.15;
  for (let i = 0; i < 4; i++) {
    const x = M + i * 1.25;
    rect(s, x, vy, 1.175, 0.45, i === 0 ? C.orange : C.navy2, { round: 0.08, line: i === 0 ? undefined : "3A4A66" });
    await ic(s, vi[i], x + 0.1, vy + 0.1, 0.25, C.white);
    t(s, vw[i], x + 0.38, vy, 0.8, 0.45, { fontSize: 9, bold: true, color: C.white, valign: "middle" });
  }
  const fn15 = [["LuBox", "설비 위치 시각화", "CCTV, 통신랙, 방송설비 등 위치를 3D 공간에서 확인"], ["LuFileSearch", "설비 정보 통합 조회", "상세정보 · 점검결과 · 설치현황을 한 화면에서 확인"], ["LuCalendarDays", "점검 이력 관리", "점검 일정과 이력, 개선 조치 현황을 시각적으로 관리"], ["LuTriangleAlert", "이상 징후 확인", "설비 이상 및 관리 필요 구간을 빠르게 파악"]];
  for (let i = 0; i < 4; i++) {
    const y = vy + 0.6 + i * 0.7;
    rect(s, M, y, CW, 0.62, C.white, { round: 0.08 });
    rect(s, M + 0.1, y + 0.09, 0.44, 0.44, "EEF1F5", { round: 0.06 });
    await ic(s, fn15[i][0], M + 0.19, y + 0.18, 0.26, C.ink);
    t(s, [{ text: fn15[i][1], options: { bold: true, fontSize: 10.5, breakLine: true } }, { text: fn15[i][2], options: { fontSize: 8.2, color: C.gray } }], M + 0.68, y, CW - 0.8, 0.62, { valign: "middle" });
  }
  foot(s, "※ 선택 서비스이며 범위 · 비용은 별도 협의합니다.", true);
  note(s, "선택 서비스. 2D 도면·설비대장 기반 3D 트윈.");

  // ===================== 16 CAPABILITY
  s = pres.addSlide(); s.background = { color: C.light };
  hero(s, "hv_r_roof", 3.6); header(s, "기술 운영 역량", false, true);
  headline(s, [["통신 인프라 운영 경험과\n전문 기술인력으로\n"], ["신뢰할 수 있는", 1], [" 운영을 제공합니다."]], M, 2.95, CW, 1.6, 21, false);
  const hs = [["2003", "회사\n설립"], ["2018", "kt MOS북부\n출범 · 평창5G"], ["2019", "재난안전\n통신망"], ["2021", "전자파\n측정 사업"], ["2023", "노사문화\n우수기업"], ["2025", "설비 관리\n대행 시작"], ["2026", "전국 50곳\n수행"]];
  const step = CW / 7;
  hline(s, M + step / 2, 5.08, CW - step, "C5CCD6", 1.25);
  hs.forEach(([yr, tx], i) => {
    const cx = M + step * i + step / 2, last = i === 6;
    t(s, yr, cx - 0.4, 4.7, 0.8, 0.26, { fontSize: 9.5, bold: true, color: last ? C.orange : C.ink, align: "center" });
    oval(s, cx - 0.07, 5.01, 0.14, last ? C.orange : C.white, last ? undefined : C.navy2);
    t(s, tx, cx - 0.4, 5.2, 0.8, 0.45, { fontSize: 7, color: C.gray, align: "center", lineSpacingMultiple: 1.05 });
  });
  const st16 = [["LuUsers", "995", "명", "임직원"], ["LuHardHat", "796", "명", "기술인력"], ["LuSettings", "195", "명", "특급기술자"]];
  for (let i = 0; i < 3; i++) {
    const x = M + i * 1.68;
    rect(s, x, 5.95, 1.56, 1.3, C.white, { round: 0.08, shadow: 1 });
    await ic(s, st16[i][0], x + 0.6, 6.05, 0.36, C.navy);
    t(s, [{ text: st16[i][1], options: { fontSize: 22, bold: true } }, { text: " " + st16[i][2], options: { fontSize: 10, bold: true } }], x, 6.42, 1.56, 0.5, { align: "center", valign: "middle" });
    t(s, st16[i][3], x, 6.9, 1.56, 0.28, { fontSize: 9.5, color: C.gray, align: "center", valign: "middle" });
  }
  rect(s, M, 7.42, 1.9, 1.65, C.white, { round: 0.08, shadow: 1 });
  await ic(s, "LuShieldCheck", M + 0.77, 7.52, 0.36, C.orange);
  t(s, "BBB+", M, 7.92, 1.9, 0.55, { fontSize: 24, bold: true, color: C.orange, align: "center", valign: "middle" });
  t(s, "신용등급 (NICE디앤비)", M, 8.5, 1.9, 0.3, { fontSize: 8.5, color: C.gray, align: "center", valign: "middle" });
  rect(s, M + 2.05, 7.42, CW - 2.05, 1.65, C.navy, { round: 0.08, shadow: 1 });
  await ic(s, "LuRadioTower", M + 2.22, 7.6, 0.4, C.orange);
  t(s, "KT 통신망\n국가 재난안전통신망\n5G 특화망 수행 경험", M + 2.75, 7.42, 2.1, 1.65, { fontSize: 11, bold: true, color: C.white, valign: "middle", lineSpacingMultiple: 1.3 });
  foot(s, "출처: kt MOS북부 회사 소개 · 주요 연혁 · 인원 및 신용등급은 제출 시점 기준으로 확인", false);
  note(s, "인원 수(995/796/195)와 신용등급(BBB+)은 제출 전 최신 자료로 확인.");

  // ===================== 17 MULTI-SITE
  s = pres.addSlide(); s.background = { color: C.navy };
  header(s, "다수 사업장 통합 운영", true);
  headline(s, [["여러 사업장도\n하나의 체계로\n"], ["효율적으로", 1], [" 운영합니다."]], M, 0.85, CW, 1.6, 24, true);
  t(s, "점검일정, 이력, 보고, 협의까지 통합 관리하여 고객의 운영 부담을 줄이고, 일관된 품질을 제공합니다.", M, 2.5, CW, 0.62, { fontSize: 10.5, color: "D3D7DD", lineSpacingMultiple: 1.2 });
  pill(s, "전국 50곳 수행  ·  4개 본부 대응", M, 3.2, 2.8, 0.34, C.orange, C.white, 10.5);
  rect(s, M, 3.7, CW, 3.0, "121C2E", { round: 0.08, line: "2E3E5A" });
  t(s, "전국 4개 본부 권역별 통합 운영 체계", M + 0.12, 3.76, 4, 0.3, { fontSize: 9.5, bold: true, color: C.white, valign: "middle" });
  s.addImage({ path: D + "/img/map4.png", x: M + 0.1, y: 4.1, w: 1.75, h: 1.75 * 1211 / 900 });
  const hq = [["강북본부", "1D2F5E", "서울 · 경기북부", "충청권"], ["강남본부", "4FA3DB", "서울 · 경기남부", "충청권"], ["서부본부", "17A2A6", "인천 · 경기남부", "전라 · 제주"], ["강원본부", "7B3FA0", "강원권", "경상권"]];
  hq.forEach(([nm, col, a, b], k) => {
    const hy = 4.12 + k * 0.6, hx = M + 2.0;
    rect(s, hx, hy, 2.8, 0.54, col, { round: 0.06 });
    t(s, nm, hx + 0.1, hy, 0.85, 0.54, { fontSize: 10, bold: true, color: C.white, valign: "middle" });
    t(s, [{ text: "1순위 ", options: { color: "FFC48A", bold: true } }, { text: a, options: { breakLine: true } }, { text: "2순위 ", options: { color: "D9DEE6", bold: true } }, { text: b }], hx + 0.95, hy, 1.8, 0.54, { fontSize: 8, color: C.white, valign: "middle" });
  });
  t(s, "가까운 지역은 상시 관리, 먼 지역은 담당 본부 인력 파견", M + 2.0, 6.55 - 0.15, 2.85, 0.25, { fontSize: 7.5, color: "AEB7C4", valign: "middle" });
  const chk17 = ["점검 일정 통합 관리", "점검 이력 · 자료 저장", "보고서 자동 생성", "안내 · 협의 창구 일원화", "계약 · 청구 관리 연계"];
  chk17.forEach((v, i) => {
    const x = M + (i % 2) * 2.5, y = 6.85 + Math.floor(i / 2) * 0.38;
    oval(s, x, y + 0.04, 0.26, C.orange);
    t(s, "✓", x, y + 0.04, 0.26, 0.26, { fontSize: 9, bold: true, color: C.white, align: "center", valign: "middle" });
    t(s, v, x + 0.35, y, 2.1, 0.34, { fontSize: 9.8, bold: true, color: C.white, valign: "middle" });
  });
  const op = [["LuCalendarDays", "일정 계획"], ["LuHardHat", "현장 점검"], ["LuLaptop", "기록 · 등록"], ["LuFileText", "보고서 제공"], ["LuRefreshCw", "지속 운영"]];
  rect(s, M, 8.1, CW, 1.25, C.white, { round: 0.08 });
  t(s, "운영 프로세스", M + 0.12, 8.13, 2, 0.28, { fontSize: 9.5, bold: true, color: C.orange, valign: "middle" });
  for (let i = 0; i < 5; i++) {
    const x = M + 0.05 + i * 0.97;
    await ic(s, op[i][0], x + 0.32, 8.45, 0.32, C.navy);
    t(s, op[i][1], x, 8.82, 0.95, 0.4, { fontSize: 8.5, bold: true, align: "center", valign: "middle" });
    if (i < 4) t(s, "›", x + 0.88, 8.45, 0.18, 0.35, { fontSize: 13, bold: true, color: C.orange, align: "center", valign: "middle" });
  }
  foot(s, "", true);
  note(s, "수행 사업장 50곳을 4개 본부가 지역별로 대응.");

  // ===================== 18 REFERENCES
  s = pres.addSlide(); s.background = { color: C.navy };
  hero(s, "hv_hospital", 3.2); header(s, "주요 수행 레퍼런스", true, true);
  headline(s, [["다양한 분야의 고객이 선택한\n신뢰할 수 있는\n"], ["유지관리 파트너", 1], ["입니다."]], M, 2.5, CW, 1.6, 22, true);
  t(s, "의료시설부터 교육기관, 공공기관, 민간기업까지 전국 50곳에서 유지관리 서비스를 수행하고 있습니다.", M, 4.12, CW, 0.58, { fontSize: 10.5, color: "D3D7DD", lineSpacingMultiple: 1.2 });
  rect(s, M, 4.8, CW, 2.05, C.white, { round: 0.08 });
  t(s, [{ text: "전국 50곳 수행 분포  ", options: { bold: true } }, { text: "공공 18 · KT 14 · 민간 8 · 병원 7 · 학교 3", options: { fontSize: 7.5, color: C.gray } }], M + 0.12, 4.85, 4.7, 0.3, { fontSize: 10, valign: "middle" });
  s.addImage({ path: D + "/img/map50.png", x: M + 0.12, y: 5.18, w: 1.2, h: 1.2 * 1211 / 900 });
  const rg = [["경기", 16], ["서울", 12], ["인천", 6], ["충청", 6], ["경상", 6], ["강원", 2], ["전라", 2]];
  rg.forEach(([nm, n], k) => {
    const ry2 = 5.2 + k * 0.225, bx2 = M + 1.95, bmw = 2.3;
    t(s, nm, M + 1.45, ry2, 0.45, 0.2, { fontSize: 8.5, bold: true, valign: "middle" });
    rect(s, bx2, ry2 + 0.03, bmw * n / 16, 0.15, k < 2 ? C.orange : "FFC48A");
    t(s, n + "곳", bx2 + bmw * n / 16 + 0.05, ry2, 0.5, 0.2, { fontSize: 8, bold: true, color: k < 2 ? C.orange : C.ink, valign: "middle" });
  });
  const rf = [["LuHospital", "의료기관", "7곳", "분당서울대학교병원 · 인하대학교병원 · 건양대학교병원 외"], ["LuGraduationCap", "교육기관", "3곳", "연세대학교 · 인천가톨릭대학교 · 대전가톨릭대학교"], ["LuLandmark", "공공기관", "18곳", "경찰청 · 국립암센터 · 연수구청 · 광명시청 외"], ["LuBuilding2", "민간기업", "8곳", "셀트리온 · 킨텍스 · 세방 · 아성다이소 · 서초타워 외"], ["LuBuilding", "KT 그룹", "14곳", "KT 분당본사 · KT 판교빌딩 · KT 우면연구센터 외"]];
  for (let i = 0; i < 5; i++) {
    const y = 7.0 + i * 0.49;
    rect(s, M, y, CW, 0.43, C.navy2, { round: 0.06, line: "3A4A66" });
    await ic(s, LU(rf[i][0], "LuBuilding"), M + 0.1, y + 0.08, 0.27, C.orange);
    t(s, [{ text: rf[i][1] + " ", options: { bold: true, color: C.white } }, { text: rf[i][2], options: { bold: true, color: C.orange } }], M + 0.45, y, 1.25, 0.43, { fontSize: 9.5, valign: "middle" });
    t(s, rf[i][3], M + 1.65, y, CW - 1.72, 0.43, { fontSize: 7.5, color: "D3D7DD", valign: "middle" });
  }
  foot(s, "※ 수행 사업장 50곳 기준(같은 고객 반복 계약은 1곳) · 발표 전 최신 목록과 대조", true);
  note(s, "수행 사업장 50곳. 유형: 공공 18, KT 14, 민간 8, 병원 7, 학교 3.");

  // ===================== 19 TIERS
  s = pres.addSlide(); s.background = { color: C.light };
  header(s, "서비스 구성과 선택 기준", false);
  headline(s, [["규모와 운영 목적에 맞춘\n"], ["최적의 유지관리 서비스", 1]], M, 0.85, CW, 1.1, 22, false);
  const cols = [["LuShield", "Essential", "기본관리", C.navy], ["LuChartColumn", "Standard", "표준관리", C.orange], ["LuLayers", "Premium", "통합관리", C.navy]];
  const rows = [["유지보수 · 관리 (연 2회)", 1, 1, 1], ["점검 결과 리포트", 1, 1, 1], ["성능점검 (연 1회)", 0, 1, 1], ["측정 · 기록 데이터 관리", 0, 1, 1], ["종합평가보고서", 0, 1, 1], ["정기점검 데이터 분석", 0, 0, 1], ["개선 · 보수 컨설팅", 0, 0, 1], ["관리자 선임 대행 (해당 시)", 0, 0, 1], ["2D 도면 · 3D 트윈", 0, 0, 2]];
  const FW = 1.88, CWd = 1.0, Y0 = 2.25, HH = 0.95, RH = 0.43;
  rect(s, M, Y0, CW, HH + RH * rows.length + 0.08, C.white, { round: 0.08, shadow: 1 });
  t(s, "제공 항목", M + 0.15, Y0, FW, HH, { fontSize: 12, bold: true, valign: "middle" });
  for (let c = 0; c < 3; c++) {
    const cx = M + FW + c * (CWd + 0.02);
    rect(s, cx, Y0 + 0.08, CWd, HH - 0.12, cols[c][3], { round: 0.06 });
    await ic(s, cols[c][0], cx + 0.36, Y0 + 0.15, 0.28, C.white);
    t(s, [{ text: cols[c][1], options: { bold: true, fontSize: 9.5, breakLine: true } }, { text: cols[c][2], options: { fontSize: 8.5 } }], cx, Y0 + 0.45, CWd, 0.45, { color: C.white, align: "center", valign: "middle" });
    if (c === 1) pill(s, "추천", cx + CWd - 0.5, Y0 - 0.06, 0.48, 0.24, C.navy, C.white, 8);
    if (c === 1) rect(s, cx, Y0 + HH, CWd, RH * rows.length, C.peach);
  }
  rows.forEach((r, i) => {
    const y = Y0 + HH + i * RH;
    if (i > 0) hline(s, M + 0.1, y, CW - 0.2, "E8EBEF");
    t(s, r[0], M + 0.15, y, FW - 0.15, RH, { fontSize: 9, bold: true, valign: "middle" });
    for (let c = 0; c < 3; c++) {
      const cx = M + FW + c * (CWd + 0.02), v = r[c + 1];
      if (v === 1) oval(s, cx + CWd / 2 - 0.08, y + RH / 2 - 0.08, 0.16, c === 1 ? C.orange : C.navy);
      else if (v === 2) t(s, "선택", cx, y, CWd, RH, { fontSize: 9, bold: true, color: C.orange, align: "center", valign: "middle" });
      else t(s, "–", cx, y, CWd, RH, { fontSize: 10, color: "B8C0CC", align: "center", valign: "middle" });
    }
  });
  const ds = ["법정 점검 중심\n안정적 운영 지원", "점검 + 데이터 관리로\n효율 · 신뢰성 강화", "생애주기까지 고려한\n맞춤형 종합 서비스"];
  const dy = Y0 + HH + RH * rows.length + 0.25;
  for (let c = 0; c < 3; c++) {
    const x = M + c * 1.68;
    rect(s, x, dy, 1.56, 1.1, c === 1 ? C.orange : C.white, { round: 0.08, shadow: 1 });
    t(s, [{ text: cols[c][1], options: { bold: true, fontSize: 10.5, breakLine: true } }, { text: ds[c], options: { fontSize: 8 } }], x + 0.1, dy, 1.4, 1.1, { color: c === 1 ? C.white : C.ink, valign: "middle", lineSpacingMultiple: 1.15 });
  }
  foot(s, "※ 세부 범위 · 조건은 현장 확인 후 협의하며, 성능점검만 별도 계약도 가능합니다.", false);
  note(s, "고객 규모·목적별 3단계. Standard 추천.");

  // ===================== 20 EFFECT
  s = pres.addSlide(); s.background = { color: C.navy };
  header(s, "도입 효과", true);
  headline(s, [["안정적인 운영과\n지속 가능한 가치를\n"], ["함께 만듭니다.", 1]], M, 0.85, CW, 1.6, 24, true);
  t(s, "정기적인 점검과 체계적인 관리로 설비의 신뢰성을 높이고, 건물 운영의 효율성과 안전성을 강화합니다.", M, 2.5, CW, 0.62, { fontSize: 10.5, color: "E1E5EB", lineSpacingMultiple: 1.2 });
  const ef = [["LuShieldCheck", "안전한 시설 운영", "card_cctv", ["설비 이상 조기 발견", "사고 위험 최소화"]], ["LuChartColumn", "운영 효율성 향상", "card_lap", ["체계적인 점검 · 관리", "운영 리스크 감소"]], ["LuLayers", "자산 가치 유지", "card_bld", ["설비 성능 유지 · 개선", "장기적 자산관리 지원"]], ["LuLeaf", "지속 가능한 관리", "card_leaf", ["예방 중심의 유지관리", "설비 수명 연장 기여"]]];
  for (let i = 0; i < 4; i++) {
    const x = M + (i % 2) * 2.5, y = 3.3 + Math.floor(i / 2) * 2.3, w = 2.425, h = 2.15;
    rect(s, x, y, w, h, C.white, { round: 0.08 });
    photo(s, ef[i][2], x + 0.07, y + 0.07, w - 0.14, 0.95);
    oval(s, x + 0.12, y + 1.1, 0.4, i === 1 ? C.orange : C.navy);
    await ic(s, ef[i][0], x + 0.2, y + 1.18, 0.24, C.white);
    t(s, ef[i][1], x + 0.6, y + 1.1, 1.8, 0.4, { fontSize: 11, bold: true, valign: "middle" });
    t(s, checks(ef[i][3]), x + 0.15, y + 1.55, w - 0.25, 0.55, { fontSize: 9, bold: true, lineSpacingMultiple: 1.35 });
  }
  const kpi = [["98.3%", "점검 항목 기준 통과", "658개 중 647개"], ["11건", "숨은 보완 사항 발견", "원인별 정리 · 우선 조치"], ["50곳", "전국 수행 사업장", "4개 본부 대응"]];
  for (let i = 0; i < 3; i++) {
    const x = M + i * 1.68;
    rect(s, x, 7.98, 1.56, 1.35, C.navy2, { round: 0.08, line: "3A4A66" });
    t(s, kpi[i][0], x, 8.05, 1.56, 0.5, { fontSize: 20, bold: true, color: C.orange, align: "center", valign: "middle" });
    t(s, kpi[i][1], x, 8.55, 1.56, 0.32, { fontSize: 8.8, bold: true, color: C.white, align: "center", valign: "middle" });
    t(s, kpi[i][2], x, 8.86, 1.56, 0.3, { fontSize: 7.5, color: "AEB7C4", align: "center", valign: "middle" });
  }
  foot(s, "출처: 종합평가보고서(건물 1개 동) · kt MOS북부 수행 사업장 목록", true);
  note(s, "도입 효과 4가지와 근거 수치. 98.3% = 647/658, 보완 11건, 50곳.");

  // ===================== 21 PROCESS
  s = pres.addSlide(); s.background = { color: C.light };
  header(s, "서비스 도입 절차", false);
  headline(s, [["간단하고 체계적인 절차로\n"], ["신속하게 서비스", 1], ["를 시작합니다."]], M, 0.85, CW, 1.1, 22, false);
  const ps = [["LuMessagesSquare", "상담 및 요구 파악", "건물 현황과 요구사항을 확인하여\n최적의 방안 검토", "st1"], ["LuSearch", "현장조사 및 범위 확정", "설비 현황을 조사하고\n점검 범위와 일정을 협의 · 확정", "st2"], ["LuFileText", "제안 및 견적", "점검 기준과 운영 방안을 반영한\n맞춤형 제안 제공", "st3"], ["LuHandshake", "계약 체결", "서비스 범위 · 일정 · 운영 조건을\n합의하고 계약 체결", "st4"], ["LuSettings", "서비스 수행", "정기 점검, 결과 보고,\n개선 관리까지 지속 운영", "st5"]];
  vline(s, M + 0.27, 2.55, 6.2, "FFC48A", 2);
  for (let i = 0; i < 5; i++) {
    const y = 2.2 + i * 1.4, h = 1.25;
    oval(s, M + 0.05, y + h / 2 - 0.22, 0.44, i === 4 ? C.orange : C.navy);
    t(s, String(i + 1).padStart(2, "0"), M + 0.05, y + h / 2 - 0.22, 0.44, 0.44, { fontSize: 10, bold: true, color: C.white, align: "center", valign: "middle" });
    rect(s, M + 0.65, y, CW - 0.65, h, C.white, { round: 0.08, shadow: 1 });
    photo(s, ps[i][3], M + 0.72, y + 0.07, 1.35, h - 0.14);
    await ic(s, ps[i][0], M + 2.22, y + 0.15, 0.3, C.orange);
    t(s, ps[i][1], M + 2.58, y + 0.1, 2.0, 0.38, { fontSize: 11, bold: true, valign: "middle" });
    t(s, ps[i][2], M + 2.22, y + 0.55, 2.6, 0.6, { fontSize: 8.8, color: C.gray, lineSpacingMultiple: 1.15 });
  }
  foot(s, "운영 기간: 계약일로부터 1년 · 유지보수 · 관리점검 연 2회, 성능점검 연 1회 (성능점검만 별도 계약 가능) · 일정 · 조건은 고객별 협의", false);
  note(s, "도입 절차 5단계.");

  // ===================== 22 CLOSING
  s = pres.addSlide(); s.background = { color: C.navy };
  hero(s, "hv_sunset", 4.2); header(s, "함께하는 파트너", true, true);
  headline(s, [["건축물 정보통신설비 유지관리,\n"], ["kt MOS북부", 1], ["와\n함께 하십시오."]], M, 3.4, CW, 1.6, 22, true);
  t(s, "풍부한 현장 경험과 전문 기술력으로 고객의 건물 운영을 더욱 안전하고, 효율적이며, 지속 가능하게 지원합니다.", M, 5.05, CW, 0.75, { fontSize: 10.5, color: "D3D7DD", lineSpacingMultiple: 1.25 });
  const cl = [["LuHandshake", "신뢰할 수 있는\n전문 파트너"], ["LuSettings", "현장 중심의\n실행력"], ["LuChartLine", "지속 가능한\n운영 가치"]];
  for (let i = 0; i < 3; i++) {
    const x = M + i * 1.68;
    await ic(s, cl[i][0], x + 0.58, 5.95, 0.4, C.orange);
    t(s, cl[i][1], x, 6.4, 1.56, 0.5, { fontSize: 9.5, bold: true, color: C.white, align: "center", lineSpacingMultiple: 1.1 });
    if (i < 2) vline(s, x + 1.62, 6.0, 0.85, "3A4A66");
  }
  rect(s, M, 7.2, CW, 2.15, C.white, { round: 0.1, shadow: 1 });
  rect(s, M, 7.2, CW, 0.45, C.orange, { round: 0.1 }); rect(s, M, 7.45, CW, 0.2, C.orange);
  t(s, "문의 및 상담", M + 0.15, 7.2, 3, 0.45, { fontSize: 12, bold: true, color: C.white, valign: "middle" });
  const ct = [["LuPhone", "대표번호", "[대표번호]"], ["LuMail", "이메일", "[이메일]"], ["LuUser", "담당자", "[담당자 / 연락처]"], ["LuFileText", "제안 대상", "[고객사명]"]];
  for (let i = 0; i < 4; i++) {
    const y = 7.78 + i * 0.37;
    await ic(s, ct[i][0], M + 0.2, y + 0.05, 0.24, C.navy);
    t(s, ct[i][1], M + 0.55, y, 1.0, 0.34, { fontSize: 9.5, color: C.gray, valign: "middle" });
    t(s, ct[i][2], M + 1.6, y, 3.2, 0.34, { fontSize: 11, bold: true, valign: "middle" });
  }
  foot(s, "", true);
  note(s, "마무리. 대표번호·이메일·담당자·고객사명을 발표 전 입력하세요.");

  await pres.writeFile({ fileName: process.argv[2] });
  console.log("done", PAGE);
})();
