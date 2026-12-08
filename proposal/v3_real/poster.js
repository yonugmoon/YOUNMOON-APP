// 포스터형 기술제안서 — A2 세로 1장 (A 계열 비율이라 A1/A3/A4 인쇄 가능)
const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const lu = require("react-icons/lu");
const fs = require("fs");

const W = 16.535, H = 23.386, M = 0.7, CW = W - 2 * M;
const pres = new pptxgen();
pres.defineLayout({ name: "A2", width: W, height: H });
pres.layout = "A2";
pres.title = "건축물 정보통신설비 유지관리 기술제안서 (포스터)";
const F = "맑은 고딕";
const C = { dark: "1B1E23", navy: "1B2B45", navy2: "22324E", panel: "16233A", orange: "F26B1F", cream: "F7F3EE", light: "F4F6F9", white: "FFFFFF", ink: "1E2633", gray: "5E6673", lgray: "8C939E", line: "DCE1E7", green: "1E9E5A", red: "D7263D", amber: "E0A100", peach: "FFF4EA", sub: "C9D2E0", light2: "FFC48A" };
const D = __dirname;
const SZ = { ...JSON.parse(fs.readFileSync(D + "/img/sizes.json")), ...JSON.parse(fs.readFileSync(D + "/vimg/sizes.json")) };
const PATH = (k) => (k.startsWith("hv_") || k.startsWith("hp_") ? D + "/vimg/" : D + "/img/") + k + ".jpg";
const LOGO_W = D + "/img/logo_w.png", LOGO_N = D + "/img/logo_n.png";
const LU = (n, f = "LuCircleCheck") => (lu[n] ? n : f);

const cache = {};
async function icon(name, color) {
  const k = name + color; if (cache[k]) return cache[k];
  const svg = RDS.renderToStaticMarkup(React.createElement(lu[LU(name)], { color: "#" + color, size: 256, strokeWidth: 1.7 }));
  const buf = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
  return (cache[k] = "image/png;base64," + buf.toString("base64"));
}
async function ic(s, n, x, y, d, c) { s.addImage({ data: await icon(n, c), x, y, w: d, h: d }); }
function t(s, text, x, y, w, h, o = {}) { s.addText(text, { x, y, w, h, fontFace: F, fontSize: 14, color: C.ink, margin: 0, valign: "top", ...o }); }
function rect(s, x, y, w, h, fill, o = {}) {
  s.addShape(o.round ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE, { x, y, w, h, rectRadius: o.round || 0, fill: { color: fill, transparency: o.tr || 0 }, line: o.line ? { color: o.line, width: o.lw || 1, dashType: o.dash || "solid" } : { type: "none" }, shadow: o.shadow ? { type: "outer", color: "000000", opacity: 0.12, blur: 10, offset: 3, angle: 90 } : undefined });
}
const oval = (s, x, y, d, fill, line) => s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: line ? { color: line, width: 1.5 } : { type: "none" } });
const hline = (s, x, y, w, c, wt = 1) => s.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color: c, width: wt } });
const vline = (s, x, y, h, c, wt = 1) => s.addShape(pres.shapes.LINE, { x, y, w: 0, h, line: { color: c, width: wt } });
function pill(s, text, x, y, w, h, fill, color = C.white, size = 13) { rect(s, x, y, w, h, fill, { round: h / 2 }); t(s, text, x, y, w, h, { fontSize: size, bold: true, color, align: "center", valign: "middle" }); }
function photo(s, key, x, y, w, h) { const [iw, ih] = SZ[key]; s.addImage({ path: PATH(key), x, y, w: iw / 300, h: ih / 300, sizing: { type: "cover", w, h } }); }
const checks = (arr, color = C.orange) => arr.map((v, k) => [{ text: "✓  ", options: { color, bold: true } }, { text: v, options: { breakLine: k < arr.length - 1 } }]).flat();
// section title: number badge + title + subtitle + rule
function sec(s, num, title, sub, x, y, w, dark) {
  rect(s, x, y + 0.04, 0.62, 0.48, C.orange, { round: 0.08 });
  t(s, num, x, y + 0.04, 0.62, 0.48, { fontSize: 18, bold: true, color: C.white, align: "center", valign: "middle" });
  t(s, [{ text: title + "  ", options: { bold: true, fontSize: 24, color: dark ? C.white : C.ink } }, { text: sub || "", options: { fontSize: 13, color: dark ? C.sub : C.gray } }], x + 0.8, y, w - 0.8, 0.56, { valign: "middle" });
  hline(s, x, y + 0.72, w, dark ? "3A4A66" : "D3D8DF", 1);
}

(async () => {
  const s = pres.addSlide(); s.background = { color: C.light };

  // ================= HERO
  rect(s, 0, 0, W, 5.0, C.navy);
  photo(s, "hp_hero", W - W * 0.62, 0, W * 0.62, 5.0);
  s.addImage({ path: LOGO_W, x: M, y: 0.5, w: 2.1, h: 0.475 });
  t(s, "건축물 정보통신설비 유지관리 기술제안서", M, 1.25, 9, 0.5, { fontSize: 22, color: "E6E8EC" });
  t(s, [{ text: "BEYOND", options: { breakLine: true } }, { text: "INSPECTION" }, { text: ".", options: { color: C.orange } }], M, 1.7, 9, 2.1, { fontSize: 62, bold: true, italic: true, color: "EDEEF0", fontFace: "Arial Black", lineSpacingMultiple: 0.9 });
  t(s, [{ text: "점검을 넘어, 건물의 가치를 " }, { text: "관리하다.", options: { color: C.orange, bold: true } }], M, 3.75, 9.5, 0.6, { fontSize: 30, color: "F0F1F3" });
  t(s, "제안 대상 : [고객사명]     |     제출일 : 2026. 00. 00", M, 4.4, 9, 0.4, { fontSize: 13, color: "9AA3B2" });
  const hk = [["1,383", "연간 점검 항목"], ["98.3%", "점검 항목 기준 통과"], ["50곳", "전국 수행 사업장"]];
  for (let i = 0; i < 3; i++) {
    const x = W - M - 3 * 2.05 + i * 2.05;
    rect(s, x, 3.45, 1.9, 1.3, C.navy, { round: 0.1, tr: 18, line: "4A5A75" });
    t(s, hk[i][0], x, 3.5, 1.9, 0.7, { fontSize: 28, bold: true, color: C.orange, align: "center", valign: "middle" });
    t(s, hk[i][1], x, 4.2, 1.9, 0.4, { fontSize: 11.5, bold: true, color: C.white, align: "center", valign: "middle" });
  }

  // ================= 01 WHY  +  02 LEGAL
  const LW = 7.3, RX = M + LW + 0.55, RW = CW - LW - 0.55;
  let y = 5.3;
  sec(s, "01", "왜 관리해야 할까요?", "보이지 않는 인프라", M, y, LW);
  t(s, "CCTV, 네트워크, 방송설비 등 정보통신설비는 건물의 안전, 소통, 운영 효율을 책임지는 핵심 기반 시설입니다.", M, y + 0.9, LW, 0.75, { fontSize: 14, color: C.gray, lineSpacingMultiple: 1.25 });
  const vals = [["LuShieldCheck", "안전", "재난 대응 및\n보안 강화"], ["LuWaypoints", "연결", "사람과 공간을\n잇는 네트워크"], ["LuSettings", "운영", "시설 운영의\n안정성 확보"], ["LuChartColumn", "가치", "자산 가치\n유지 · 향상"]];
  for (let i = 0; i < 4; i++) {
    const x = M + i * 1.86, w = 1.74;
    rect(s, x, y + 1.75, w, 1.95, C.white, { round: 0.1, shadow: 1 });
    rect(s, x, y + 1.75, w, 0.08, C.orange);
    await ic(s, vals[i][0], x + 0.62, y + 1.98, 0.5, C.navy);
    t(s, vals[i][1], x, y + 2.55, w, 0.4, { fontSize: 18, bold: true, align: "center", valign: "middle" });
    t(s, vals[i][2], x, y + 2.98, w, 0.62, { fontSize: 11.5, color: C.gray, align: "center", lineSpacingMultiple: 1.1 });
  }
  sec(s, "02", "법정 기준에 따른 유지관리", "유지보수 · 관리 기준", RX, y, RW);
  rect(s, RX, y + 0.95, RW, 1.55, C.navy2, { round: 0.1, shadow: 1 });
  const eq = [["508", "유지보수 · 관리 항목", "× 연 2회 (반기 1회)"], ["367", "성능점검 항목", "× 연 1회"], ["1,383", "연간 점검 항목", "1회 기준 875개"]];
  const bw = (RW - 0.3 - 2 * 0.45) / 3;
  for (let k = 0; k < 3; k++) {
    const ex = RX + 0.15 + k * (bw + 0.45);
    rect(s, ex, y + 1.1, bw, 1.25, k === 2 ? C.orange : "2C3F60", { round: 0.08 });
    t(s, eq[k][0], ex + 0.15, y + 1.12, bw - 0.2, 0.62, { fontSize: 32, bold: true, color: k === 2 ? C.white : C.orange, valign: "middle" });
    t(s, eq[k][1], ex + 0.15, y + 1.72, bw - 0.2, 0.3, { fontSize: 12.5, bold: true, color: C.white, valign: "middle" });
    t(s, eq[k][2], ex + 0.15, y + 2.0, bw - 0.2, 0.28, { fontSize: 10.5, color: k === 2 ? "FFE9DA" : "B8C0CC", valign: "middle" });
    if (k < 2) t(s, k === 0 ? "+" : "=", ex + bw, y + 1.1, 0.45, 1.25, { fontSize: 26, bold: true, color: C.white, align: "center", valign: "middle" });
  }
  const legal = [["LuClipboardList", "유지보수 · 관리점검", "연 2회 · 508항목"], ["LuActivity", "성능점검", "연 1회 · 367항목"], ["LuDatabase", "기록관리", "결과 · 이력 보관"], ["LuUsers", "관리자 선임 · 신고", "선임 및 관할청 신고"]];
  const lw2 = (RW - 3 * 0.15) / 4;
  for (let i = 0; i < 4; i++) {
    const x = RX + i * (lw2 + 0.15);
    rect(s, x, y + 2.65, lw2, 1.05, C.white, { round: 0.08, shadow: 1 });
    await ic(s, legal[i][0], x + 0.15, y + 2.78, 0.36, C.orange);
    t(s, legal[i][1], x + 0.15, y + 3.15, lw2 - 0.2, 0.3, { fontSize: 11.5, bold: true, valign: "middle" });
    t(s, legal[i][2], x + 0.15, y + 3.42, lw2 - 0.2, 0.25, { fontSize: 10, color: C.gray, valign: "middle" });
    t(s, "STEP " + (i + 1), x + lw2 - 0.9, y + 2.8, 0.78, 0.3, { fontSize: 9.5, bold: true, color: C.lgray, align: "right", valign: "middle" });
  }

  // ================= 03 SERVICE FLOW
  y = 9.2;
  sec(s, "03", "한눈에 보는 서비스", "점검부터 기록 · 결과서 · 도면 · 이력까지, 건물 하나를 끝까지 관리합니다", M, y, CW);
  const ov = [["현장 점검", "도면과 현장을 대조해\n34종 설비를 직접 확인", "ov6", "LuClipboardList"], ["측정 · 판정", "전문 계측장비로\n기준값과 비교해 판정", "equip_c", "LuGauge"], ["현장 기록", "측정값 · 판정 · 사진을\n점검앱에 실시간 기록", "r_app", "LuSmartphone"], ["결과 리뷰", "점검 결과를 화면으로\n담당자와 함께 확인", "r_dash", "LuMonitor"], ["결과서", "개선 사항까지 정리한\n점검 · 종합평가보고서", "ov5", "LuFileText"], ["도면 · 이력 관리", "2D 도면 · 설비대장\n점검 이력 지속 관리", "r_plan", "LuLayers"]];
  const cw6 = (CW - 5 * 0.22) / 6;
  for (let i = 0; i < 6; i++) {
    const x = M + i * (cw6 + 0.22), yy = y + 0.95;
    rect(s, x, yy, cw6, 2.3, C.white, { round: 0.1, shadow: 1 });
    photo(s, ov[i][2], x + 0.08, yy + 0.08, cw6 - 0.16, 1.15);
    pill(s, String(i + 1).padStart(2, "0") + "  " + ov[i][0], x + 0.15, yy + 1.32, cw6 - 0.3, 0.38, C.orange, C.white, 12.5);
    await ic(s, ov[i][3], x + 0.15, yy + 1.85, 0.36, C.navy);
    t(s, ov[i][1], x + 0.6, yy + 1.76, cw6 - 0.68, 0.52, { fontSize: 10.5, valign: "middle", lineSpacingMultiple: 1.1 });
    if (i < 5) t(s, "›", x + cw6, yy + 0.85, 0.22, 0.6, { fontSize: 22, bold: true, color: C.orange, align: "center", valign: "middle" });
  }

  // ================= 04 MEASURE + 05 CAPABILITY
  y = 12.65;
  const MW = 9.75, CX = M + MW + 0.5, CWr = CW - MW - 0.5;
  sec(s, "04", "측정값으로 판정합니다", "전문 계측장비 실측 · 기준값 비교", M, y, MW);
  const jd = [["LuZap", "접지저항 측정", "j1", "≤ 10 Ω", "2.7 Ω"], ["LuShare2", "광 수신 레벨 측정", "j2", "-10 ~ -3 dBm", "-6.8 dBm"], ["LuRadioTower", "방송 공동수신 측정", "j3", "57 ~ 80 dBμV", "72.5 dBμV"]];
  const jw = (MW - 2 * 0.22) / 3;
  for (let i = 0; i < 3; i++) {
    const x = M + i * (jw + 0.22), yy = y + 0.95;
    rect(s, x, yy, jw, 2.5, C.white, { round: 0.1, shadow: 1 });
    photo(s, jd[i][2], x, yy, jw, 1.25);
    rect(s, x, yy + 1.25, jw, 0.48, C.navy2);
    await ic(s, jd[i][0], x + 0.12, yy + 1.33, 0.32, C.white);
    t(s, jd[i][1], x + 0.52, yy + 1.25, jw - 0.6, 0.48, { fontSize: 13, bold: true, color: C.white, valign: "middle" });
    t(s, [{ text: "판정 기준", options: { fontSize: 9.5, color: C.gray, breakLine: true } }, { text: jd[i][3], options: { fontSize: 14, bold: true, color: C.orange } }], x + 0.15, yy + 1.8, 1.55, 0.65, { valign: "middle" });
    t(s, [{ text: "측정값(예시)", options: { fontSize: 9.5, color: C.gray, breakLine: true } }, { text: jd[i][4], options: { fontSize: 14, bold: true } }], x + 1.65, yy + 1.8, jw - 1.75, 0.65, { valign: "middle" });
    pill(s, "✓ 적합", x + jw - 0.9, yy + 0.12, 0.78, 0.36, C.green, C.white, 10.5);
  }
  sec(s, "05", "점검 역량", "", CX, y, CWr);
  const sc = [["34", "종", "정보통신설비", "통신 8 · 방송 1 · 정보 23 · 기타 2", "servers"], ["58", "항목", "자체 예방점검", "발열 · 소음 · 환경 · 조명", "thermo_s"], ["12", "종", "계측장비 직접 보유", "연 1회 교정 · 예비품 보유", "meter_pro"]];
  for (let i = 0; i < 3; i++) {
    const yy = y + 0.95 + i * 0.86;
    rect(s, CX, yy, CWr, 0.78, C.white, { round: 0.08, shadow: 1 });
    rect(s, CX, yy, 0.09, 0.78, C.orange);
    t(s, [{ text: sc[i][0], options: { fontSize: 26, bold: true, color: C.orange } }, { text: sc[i][1], options: { fontSize: 13, bold: true, color: C.orange } }], CX + 0.25, yy, 1.4, 0.78, { valign: "middle" });
    t(s, [{ text: sc[i][2], options: { fontSize: 14, bold: true, breakLine: true } }, { text: sc[i][3], options: { fontSize: 8.5, color: C.gray } }], CX + 1.45, yy, CWr - 2.55, 0.78, { valign: "middle" });
    photo(s, sc[i][4], CX + CWr - 1.05, yy + 0.07, 0.97, 0.64);
  }

  // ================= 06 DIGITAL + 07 RESULTS (dark band)
  y = 16.55;
  rect(s, 0, y - 0.3, W, 4.0, C.navy);
  const DW = 7.4, RX2 = M + DW + 0.5, RW2 = CW - DW - 0.5;
  sec(s, "06", "디지털 기록 · 2D 도면", "현장 기록 → 도면 관리", M, y, DW, true);
  const iw = (DW - 0.2) / 2;
  const ah = iw / (1800 / 1070), ph = iw / (2295 / 1500);
  const ih2 = 1.85;
  photo(s, "r_app", M, y + 0.95, iw, ih2);
  photo(s, "r_plan", M + iw + 0.2, y + 0.95, iw, ih2);
  t(s, "점검앱 · 실시간 기록 (실제 시스템)", M, y + 2.83, iw, 0.3, { fontSize: 10.5, color: C.sub, valign: "middle" });
  t(s, "정보통신설비 2D 평면도 (예시)", M + iw + 0.2, y + 2.83, iw, 0.3, { fontSize: 10.5, color: C.sub, valign: "middle" });
  t(s, [{ text: "✓ ", options: { color: C.orange } }, { text: "즉시 입력    " }, { text: "✓ ", options: { color: C.orange } }, { text: "도면 위치 관리    " }, { text: "✓ ", options: { color: C.orange } }, { text: "이력 자동 누적" }], M, y + 3.18, DW, 0.32, { fontSize: 12, bold: true, color: C.white, valign: "middle" });
  sec(s, "07", "점검 결과 분석", "종합평가보고서 실측 (건물 1개 동)", RX2, y, RW2, true);
  rect(s, RX2, y + 0.95, 3.2, 2.55, C.white, { round: 0.1 });
  const dn = [["98.3%", "점검 항목 통과", "647 / 658", 647, 11, C.orange], ["97.1%", "장비 측정 통과", "306 / 315", 306, 9, C.navy2]];
  for (let i = 0; i < 2; i++) {
    const yy = y + 1.0 + i * 1.25;
    s.addChart(pres.charts.DOUGHNUT, [{ name: "r", labels: ["통과", "보완"], values: [dn[i][3], dn[i][4]] }], { x: RX2 + 0.15, y: yy, w: 1.2, h: 1.2, holeSize: 66, chartColors: [dn[i][5], "E6E9EE"], showLegend: false, showValue: false, showLabel: false, dataBorder: { pt: 0.5, color: "FFFFFF" } });
    t(s, "통과", RX2 + 0.15, yy, 1.2, 1.2, { fontSize: 11, bold: true, color: C.gray, align: "center", valign: "middle" });
    t(s, [{ text: dn[i][0], options: { fontSize: 22, bold: true, color: dn[i][5], breakLine: true } }, { text: dn[i][1], options: { fontSize: 11, bold: true, breakLine: true } }, { text: dn[i][2], options: { fontSize: 10, color: C.gray } }], RX2 + 1.5, yy, 1.65, 1.2, { valign: "middle" });
  }
  const px = RX2 + 3.4, pw = RW2 - 3.4;
  rect(s, px, y + 0.95, pw, 2.55, C.white, { round: 0.1 });
  t(s, [{ text: "보완 11건 우선순위  ", options: { bold: true } }, { text: "", options: {} }], px + 0.2, y + 1.0, pw - 0.4, 0.38, { fontSize: 13.5, valign: "middle" });
  const ur = [["접지 불량 (전기 안전)", 3, "긴급", C.red], ["설비실 조명 어두움", 3, "중요", C.amber], ["단자함 고정 불량", 3, "중요", C.amber], ["케이블 넣을 공간 부족", 1, "일반", C.green], ["저장공간 관리 필요", 1, "일반", C.green]];
  ur.forEach(([nm, n, lv, col], r) => {
    const yy = y + 1.4 + r * 0.35;
    if (r % 2 === 0) rect(s, px + 0.12, yy, pw - 0.24, 0.32, C.light);
    t(s, (r + 1) + ".  " + nm, px + 0.22, yy, 1.95, 0.32, { fontSize: 11, bold: true, valign: "middle" });
    for (let q = 0; q < 3; q++) rect(s, px + 2.3 + q * 0.24, yy + 0.06, 0.21, 0.2, q < n ? col : "FFFFFF", { line: q < n ? undefined : "CFD6DE", lw: 0.5 });
  pill(s, lv, px + pw - 0.8, yy + 0.03, 0.66, 0.26, col, C.white, 10);
  });
  rect(s, px + 0.12, y + 3.16, pw - 0.24, 0.3, C.peach, { round: 0.05 });
  t(s, [{ text: "실측 사례  ", options: { bold: true, color: C.orange } }, { text: "통신실 접지 11.4 Ω → 정비 후 재측정 완료" }], px + 0.22, y + 3.16, pw - 0.4, 0.3, { fontSize: 10, valign: "middle" });

  // ================= 08 TRUST / 09 TIERS / 10 PROCESS
  y = 20.5;
  const c3 = (CW - 2 * 0.45) / 3;
  const X1 = M, X2 = M + c3 + 0.45, X3 = M + 2 * (c3 + 0.45);
  sec(s, "08", "신뢰할 수 있는 파트너", "", X1, y, c3);
  const st = [["995", "명", "임직원"], ["796", "명", "기술인력"], ["195", "명", "특급기술자"], ["BBB+", "", "신용등급(NICE)"]];
  const sw = (c3 - 3 * 0.1) / 4;
  for (let i = 0; i < 4; i++) {
    const x = X1 + i * (sw + 0.1);
    rect(s, x, y + 0.9, sw, 1.0, C.white, { round: 0.08, shadow: 1 });
    t(s, [{ text: st[i][0], options: { fontSize: i === 3 ? 17 : 19, bold: true, color: i === 3 ? C.orange : C.ink } }, { text: st[i][1], options: { fontSize: 10, bold: true } }], x, y + 0.95, sw, 0.55, { align: "center", valign: "middle" });
    t(s, st[i][2], x, y + 1.48, sw, 0.3, { fontSize: 8.5, color: C.gray, align: "center", valign: "middle" });
  }
  t(s, "전국 50곳 수행 · KT 통신망 · 재난안전통신망 수행 경험", X1, y + 1.95, c3, 0.3, { fontSize: 9, bold: true, color: C.navy, valign: "middle" });
  sec(s, "09", "서비스 구성", "", X2, y, c3);
  const tiers = [["Essential", "기본관리", "유지보수 · 관리점검 + 결과 리포트", C.navy], ["Standard", "추천", "+ 성능점검 · 데이터 관리 · 종합평가보고서", C.orange], ["Premium", "통합관리", "+ 데이터 분석 · 개선 컨설팅 · 2D/3D (선택)", C.navy]];
  for (let i = 0; i < 3; i++) {
    const yy = y + 0.9 + i * 0.47;
    rect(s, X2, yy, c3, 0.4, i === 1 ? C.peach : C.white, { round: 0.06, line: i === 1 ? C.orange : C.line });
    rect(s, X2, yy, 1.35, 0.4, tiers[i][3], { round: 0.06 });
    t(s, [{ text: tiers[i][0] + " ", options: { bold: true, fontSize: 10.5 } }, { text: tiers[i][1], options: { fontSize: 7.5 } }], X2 + 0.08, yy, 1.3, 0.4, { color: C.white, valign: "middle" });
    t(s, tiers[i][2], X2 + 1.45, yy, c3 - 1.5, 0.4, { fontSize: 9, bold: true, valign: "middle" });
  }
  sec(s, "10", "도입 절차", "", X3, y, c3);
  const ps = [["LuMessagesSquare", "상담"], ["LuSearch", "현장조사"], ["LuFileText", "제안 · 견적"], ["LuHandshake", "계약"], ["LuSettings", "서비스 수행"]];
  const pw5 = c3 / 5;
  for (let i = 0; i < 5; i++) {
    const x = X3 + i * pw5;
    oval(s, x + pw5 / 2 - 0.33, y + 0.95, 0.66, i === 4 ? C.orange : C.navy);
    await ic(s, ps[i][0], x + pw5 / 2 - 0.17, y + 1.11, 0.34, C.white);
    t(s, ps[i][1], x, y + 1.66, pw5, 0.3, { fontSize: 9.5, bold: true, align: "center", valign: "middle" });
    if (i < 4) t(s, "›", x + pw5 - 0.12, y + 1.05, 0.24, 0.45, { fontSize: 16, bold: true, color: C.orange, align: "center", valign: "middle" });
  }
  t(s, "운영 기간 1년 · 유지보수 · 관리점검 연 2회 · 성능점검 연 1회", X3, y + 1.95, c3, 0.3, { fontSize: 9, color: C.gray, align: "center", valign: "middle" });

  // ================= FOOTER CTA
  const BY = 22.8;
  rect(s, 0, BY, W, H - BY, C.orange);
  t(s, [{ text: "문의 및 상담   ", options: { fontSize: 13, bold: true } }, { text: "[대표번호]", options: { fontSize: 20, bold: true } }, { text: "    [이메일]    [담당자 / 연락처]", options: { fontSize: 12 } }], M, BY, 9.5, H - BY, { color: C.white, valign: "middle" });
  t(s, "※ 측정값 · 분석 사례는 예시이며 수치는 종합평가보고서(건물 1개 동) 기준 · 인원 · 신용등급 · 수행 실적은 제출 시점 기준으로 확인", W - M - 2.1 - 4.9, BY, 4.8, H - BY, { fontSize: 7.5, color: "FFE9DA", align: "right", valign: "middle" });
  s.addImage({ path: LOGO_W, x: W - M - 1.8, y: BY + (H - BY - 0.41) / 2, w: 1.8, h: 0.41 });

  await pres.writeFile({ fileName: process.argv[2] });
  console.log("done");
})();
