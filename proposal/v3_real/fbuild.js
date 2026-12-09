// 16:9 시네마틱 형식 기술제안서 20p (업로드 '최종개선본' 디자인을 편집 가능한 슬라이드로 재구성)
const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const lu = require("react-icons/lu");
const fs = require("fs");

const W = 13.333, H = 7.5, M = 0.6;
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.title = "건축물 정보통신설비 유지관리 기술제안서";
const F = "맑은 고딕";
const C = { navy: "1B2B45", navy2: "22324E", deep: "16233A", dark: "15181D", orange: "F26B1F", cream: "F5F1EB", light: "F4F6F9", white: "FFFFFF", ink: "1E2633", gray: "5E6673", lgray: "8C939E", line: "DCE1E7", green: "1E9E5A", red: "D7263D", amber: "E0A100", peach: "FFF4EA", sub: "C9D2E0" };
const D = __dirname;
const SZ = JSON.parse(fs.readFileSync(D + "/img/sizes.json"));
const IMG = (k) => D + "/img/" + k + ".jpg";
const BG = (k) => D + "/fimg/" + k + ".jpg";
const LOGO_W = D + "/img/logo_w.png", LOGO_N = D + "/img/logo_n.png";
const TOTAL = 20;

const cache = {};
async function icon(name, color) {
  const k = name + color; if (cache[k]) return cache[k];
  const svg = RDS.renderToStaticMarkup(React.createElement(lu[lu[name] ? name : "LuCircleCheck"], { color: "#" + color, size: 256, strokeWidth: 1.6 }));
  const buf = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
  return (cache[k] = "image/png;base64," + buf.toString("base64"));
}
async function ic(s, n, x, y, d, c) { s.addImage({ data: await icon(n, c), x, y, w: d, h: d }); }
function t(s, text, x, y, w, h, o = {}) { s.addText(text, { x, y, w, h, fontFace: F, fontSize: 14, color: C.ink, margin: 0, valign: "top", ...o }); }
const SH = { type: "outer", color: "000000", opacity: 0.18, blur: 12, offset: 3, angle: 90 };
function rect(s, x, y, w, h, fill, o = {}) {
  s.addShape(o.round ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE, { x, y, w, h, rectRadius: o.round || 0, fill: { color: fill, transparency: o.tr || 0 }, line: o.line ? { color: o.line, width: o.lw || 1 } : { type: "none" }, shadow: o.shadow ? SH : undefined });
}
function photo(s, key, x, y, w, h) { const [iw, ih] = SZ[key]; s.addImage({ path: IMG(key), x, y, w: iw / 300, h: ih / 300, sizing: { type: "cover", w, h } }); }
function pill(s, text, x, y, w, h, fill, color = C.white, size = 11) { rect(s, x, y, w, h, fill, { round: h / 2 }); t(s, text, x, y, w, h, { fontSize: size, bold: true, color, align: "center", valign: "middle" }); }

let PN = 0;
// frame: bg image or color, section label, logo
function frame(sec, dark, bg) {
  const s = pres.addSlide(); PN++;
  s.background = { color: dark ? C.deep : C.light };
  if (bg) s.addImage({ path: BG(bg), x: 0, y: 0, w: W, h: H });
  const n = String(PN).padStart(2, "0");
  t(s, [{ text: n + "   ", options: { color: C.orange, bold: true } }, { text: sec, options: { bold: true, color: dark ? C.white : C.ink } }], M, 0.32, 7, 0.32, { fontSize: 12, valign: "middle" });
  hline(s, M, 0.7, 0.35, C.orange, 2);
  if (bg) rect(s, W - M - 1.62, 0.22, 1.8, 0.5, dark ? C.deep : C.white, { round: 0.25, tr: 25 });
  s.addImage({ path: dark ? LOGO_W : LOGO_N, x: W - M - 1.45, y: 0.3, w: 1.45, h: 0.33 });
  return s;
}
const hline = (s, x, y, w, c, wt = 1) => s.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color: c, width: wt } });
// headline: array of [text, highlight?]; lines separated by \n inside text
function head(s, parts, dark, o = {}) {
  const runs = [];
  parts.forEach(([tx, hl]) => { const seg = tx.split("\n"); seg.forEach((sg, k) => { if (sg === "" && k < seg.length - 1) { if (runs.length) runs[runs.length - 1].options.breakLine = true; return; } runs.push({ text: sg, options: { color: hl ? C.orange : (dark ? C.white : C.ink), breakLine: k < seg.length - 1 } }); }); });
  const fs = o.fs || 30, lines = parts.map((p) => p[0]).join("").split("\n").length;
  const hh = lines * fs / 72 * 1.3;
  t(s, runs, o.x || M, o.y || 1.0, o.w || 6.6, hh, { fontSize: fs, bold: true, lineSpacingMultiple: 1.08, valign: "top" });
  HB = (o.y || 1.0) + hh;
}
let HB = 2.8;
function sub(s, text, dark, o = {}) { t(s, text, o.x || M, HB + 0.2, o.w || 5.6, o.h || 0.9, { fontSize: o.fs || 13, color: dark ? C.sub : C.gray, lineSpacingMultiple: 1.35 }); }
// bottom bar: items [icon, title, desc]; label optional (orange block)
async function bar(s, items, o = {}) {
  const y = o.y || 5.75, h = o.h || 1.25, x0 = o.x || M, w0 = o.w || W - 2 * M;
  rect(s, x0, y, w0, h, C.white, { round: 0.12, shadow: 1, tr: o.tr || 0 });
  let x = x0, w = w0;
  if (o.label) {
    rect(s, x0, y, 1.55, h, C.orange, { round: 0.12 });
    rect(s, x0 + 1.3, y, 0.25, h, C.orange);
    t(s, o.label, x0, y, 1.55, h, { fontSize: 14, bold: true, color: C.white, align: "center", valign: "middle", lineSpacingMultiple: 1.1 });
    x += 1.55; w -= 1.55;
  }
  const n = items.length, cw = w / n;
  for (let i = 0; i < n; i++) {
    const cx = x + i * cw, [ico, ti, de] = items[i];
    if (o.row) { // icon left, text right
      await ic(s, ico, cx + 0.25, y + h / 2 - 0.22, 0.44, C.navy);
      t(s, ti, cx + 0.8, y + 0.2, cw - 0.9, h / 2 - 0.15, { fontSize: 13, bold: true, valign: "bottom" });
      if (de) t(s, de, cx + 0.8, y + h / 2 + 0.03, cw - 0.9, h / 2 - 0.15, { fontSize: 10, color: C.gray, valign: "top" });
    } else {
      await ic(s, ico, cx + cw / 2 - 0.2, y + 0.14, 0.4, C.navy);
      t(s, ti, cx + 0.05, y + 0.58, cw - 0.1, 0.3, { fontSize: 13, bold: true, align: "center", valign: "middle" });
      if (de) t(s, de, cx + 0.08, y + 0.86, cw - 0.16, h - 0.92, { fontSize: 9.5, color: C.gray, align: "center", valign: "top" });
    }
    if (i < n - 1) {
      if (o.chev) t(s, "›", cx + cw - 0.13, y + 0.2, 0.26, 0.5, { fontSize: 20, bold: true, color: C.orange, align: "center", valign: "middle" });
      else s.addShape(pres.shapes.LINE, { x: cx + cw, y: y + 0.25, w: 0, h: h - 0.5, line: { color: C.line, width: 1 } });
    }
  }
}
function note(s, text, dark, y = 7.12) { t(s, text, M, y, W - 2 * M, 0.25, { fontSize: 8.5, color: dark ? "8E9AAE" : C.lgray, valign: "middle" }); }
function card(s, x, y, w, h, dark) { rect(s, x, y, w, h, dark ? C.navy2 : C.white, { round: 0.1, shadow: 1, tr: dark ? 8 : 0 }); }

(async () => {
  // 01 COVER
  {
    const s = pres.addSlide(); PN++;
    s.addImage({ path: BG("f01"), x: 0, y: 0, w: W, h: H });
    t(s, [{ text: "01   ", options: { color: C.orange, bold: true } }, { text: "Proposal", options: { color: C.white } }], M, 0.32, 4, 0.32, { fontSize: 12, valign: "middle" });
    t(s, "건축물 정보통신설비 유지관리 기술제안서", M, 1.35, 7, 0.4, { fontSize: 16, color: "D5D9DF" });
    t(s, [{ text: "BEYOND", options: { breakLine: true } }, { text: "INSPECTION" }, { text: ".", options: { color: C.orange } }], M, 1.85, 7.5, 1.9, { fontSize: 54, bold: true, italic: true, color: "E9EBEE", fontFace: "Arial Black", lineSpacingMultiple: 0.92 });
    hline(s, M, 4.05, 0.6, "C9CDD3", 1.5);
    t(s, [{ text: "점검을 넘어,", options: { breakLine: true } }, { text: "건물의 가치를 " }, { text: "관리하다.", options: { color: C.orange, bold: true } }], M, 4.25, 7, 1.1, { fontSize: 24, color: "EEF0F2", lineSpacingMultiple: 1.2 });
    t(s, "제안 대상 : [고객사명]     |     제출일 : 2026. 00. 00", M, 5.6, 7, 0.3, { fontSize: 11, color: "9AA3B2", valign: "middle" });
    s.addImage({ path: LOGO_W, x: M, y: 6.45, w: 1.75, h: 0.4 });
  }

  // 02 사업의 가치 (light)
  {
    const s = frame("사업의 가치", false, "f02");
    hline(s, M, 1.4, 0.45, C.orange, 3);
    head(s, [["보이지 않는\n정보통신 인프라가\n", 0], ["건물의 운영", 1], ["을 지탱합니다.", 0]], false, { y: 1.65, w: 6.8, h: 1.9 });
    sub(s, "CCTV, 네트워크, 방송설비 등 정보통신설비는\n건물의 안전, 소통, 운영 효율을 책임지는\n핵심 기반 시설입니다.", false, { y: 3.85, h: 1.1 });
    rect(s, 9.15, 1.0, 3.6, 5.6, C.white, { round: 0.12, shadow: 1, tr: 8 });
    const v = [["LuShieldCheck", "안전", "재난 대응 및 보안 강화"], ["LuWaypoints", "연결", "사람과 공간을 잇는 네트워크"], ["LuSettings", "운영", "시설 운영의 안정성 확보"], ["LuChartColumn", "가치", "건물의 자산 가치 유지 · 향상"]];
    for (let i = 0; i < 4; i++) {
      const y = 1.25 + i * 1.33;
      await ic(s, v[i][0], 9.45, y + 0.2, 0.5, C.navy);
      t(s, v[i][1], 10.15, y + 0.12, 2.4, 0.35, { fontSize: 16, bold: true, valign: "middle" });
      t(s, v[i][2], 10.15, y + 0.5, 2.5, 0.3, { fontSize: 10.5, color: C.gray, valign: "middle" });
      if (i < 3) hline(s, 9.45, y + 1.12, 3.0, C.line);
    }
  }

  // 03 법적 기준 (light, CCTV)
  {
    const s = frame("관리 체계 및 법적 기준", false, "f03");
    head(s, [["법정 기준에 따른\n체계적인 ", 0], ["유지관리.", 1]], false, { y: 1.05, h: 1.3, fs: 32 });
    sub(s, "정보통신설비의 안정적 운영과 성능 유지를 위해,\n법령에 따른 점검 · 관리 체계를 제공합니다.", false, { y: 2.6 });
    t(s, [{ text: "연간 ", options: {} }, { text: "1,383", options: { color: C.orange, bold: true, fontSize: 26 } }, { text: " 항목  =  508 × 연 2회 + 367 × 연 1회", options: {} }], M, 3.65, 7.5, 0.5, { fontSize: 13, bold: true, color: C.navy, valign: "middle" });
    await bar(s, [["LuClipboardList", "유지보수 · 관리점검", "설비 상태 점검 · 연 2회 · 508항목"], ["LuActivity", "성능점검", "법정 기준 정기 측정 · 연 1회 · 367항목"], ["LuDatabase", "기록관리", "점검 결과 · 이력 체계적 보관"], ["LuUsers", "관리자 선임 · 신고", "관리자 선임 및 관할청 신고"]], { chev: 1, y: 4.75, h: 1.6 });
    note(s, "근거: 과학기술정보통신부 「정보통신설비의 유지보수 · 관리 기준」", false, 6.6);
  }

  // 04 한눈에 보는 서비스 (dark)
  {
    const s = frame("한눈에 보는 서비스", true);
    rect(s, 0, 0, W, H, C.deep);
    s.addImage({ path: LOGO_W, x: W - M - 1.45, y: 0.3, w: 1.45, h: 0.33 });
    t(s, [{ text: "04   ", options: { color: C.orange, bold: true } }, { text: "한눈에 보는 서비스", options: { bold: true, color: C.white } }], M, 0.32, 7, 0.32, { fontSize: 12, valign: "middle" });
    head(s, [["점검부터 기록 · 결과서 · 도면 · 이력까지,\n", 0], ["건물 하나를 끝까지 관리", 1], ["해 드립니다.", 0]], true, { y: 0.85, w: 11, h: 1.05, fs: 24 });
    // center building
    const cx = W / 2 - 1.55;
    rect(s, cx - 0.06, 2.24, 3.22, 3.22, C.orange, { round: 1.61 });
    s.addImage({ path: IMG("cover"), x: cx, y: 2.3, w: 3.1, h: 3.1 * 1800 / 1519, sizing: { type: "cover", w: 3.1, h: 3.1 }, rounding: true });
    s.addShape(pres.shapes.OVAL, { x: cx, y: 2.3, w: 3.1, h: 3.1, fill: { color: C.navy, transparency: 35 }, line: { type: "none" } });
    t(s, "건축물\n정보통신설비\n유지관리", cx, 3.2, 3.1, 1.3, { fontSize: 17, bold: true, color: C.white, align: "center", valign: "middle", lineSpacingMultiple: 1.1 });
    const ov = [["현장 점검", "도면과 현장을 대조해\n34종 설비를 직접 확인", "ov6", "LuClipboardList"], ["측정 · 판정", "전문 계측장비로\n기준값과 비교해 판정", "equip_c", "LuGauge"], ["현장 기록", "측정값 · 판정 · 사진을\n점검앱에 실시간 기록", "r_app", "LuSmartphone"], ["결과 리뷰", "점검 결과를 화면으로\n담당자와 함께 확인", "r_dash", "LuMonitor"], ["결과서", "개선 사항까지 정리한\n점검 · 종합평가보고서", "ov5", "LuFileText"], ["도면 · 이력 관리", "2D 도면 · 설비대장 구축\n점검 이력 지속 관리", "r_plan", "LuLayers"]];
    for (let i = 0; i < 6; i++) {
      const left = i < 3, r = i % 3;
      const x = left ? M : W - M - 4.15, y = 2.1 + r * 1.2;
      rect(s, x, y, 4.15, 1.08, C.white, { round: 0.1, shadow: 1 });
      pill(s, String(i + 1).padStart(2, "0") + "  " + ov[i][0], x + 0.15, y + 0.12, 1.75, 0.32, C.orange, C.white, 10.5);
      await ic(s, ov[i][3], x + 0.18, y + 0.55, 0.34, C.navy);
      t(s, ov[i][1], x + 0.6, y + 0.48, 1.55, 0.52, { fontSize: 9, color: C.gray, valign: "middle", lineSpacingMultiple: 1.1 });
      photo(s, ov[i][2], x + 2.2, y + 0.1, 1.85, 0.88);
    }
    rect(s, M, 6.0, W - 2 * M, 0.8, C.white, { round: 0.1, tr: 90, line: "3A4A66" });
    pill(s, "제공 가치", M + 0.15, 6.2, 1.3, 0.4, C.orange, C.white, 11);
    const vv = [["LuShieldCheck", "안전한 시설 운영"], ["LuChartColumn", "운영 효율 향상"], ["LuLayers", "자산 가치 유지"], ["LuLeaf", "지속 가능한 관리"]];
    for (let i = 0; i < 4; i++) {
      const x = M + 1.8 + i * 2.6;
      await ic(s, vv[i][0], x, 6.22, 0.36, C.white);
      t(s, vv[i][1], x + 0.48, 6.2, 2.0, 0.4, { fontSize: 12, bold: true, color: C.white, valign: "middle" });
    }
  }

  // 05 점검 범위와 기술 역량 (light)
  {
    const s = frame("점검 범위와 기술 역량", false, "f05");
    head(s, [["경험을 기준으로 만들고,\n", 0], ["기준을 데이터로 증명", 1], ["합니다.", 0]], false, { y: 0.95, h: 1.2, fs: 28 });
    sub(s, "34종 정보통신설비를 표준화된 점검항목과 전문 계측장비로\n빠짐없이, 정확하게 점검합니다.", false, { y: 2.3, h: 0.7, fs: 12 });
    rect(s, M, 3.2, 6.9, 1.2, C.navy, { round: 0.12, shadow: 1 });
    await ic(s, "LuClipboardCheck", M + 0.25, 3.5, 0.6, C.white);
    t(s, [{ text: "표준 점검항목", options: { bold: true, color: C.orange, fontSize: 15, breakLine: true } }, { text: "(점검앱 기준)", options: { color: C.sub, fontSize: 10 } }], M + 1.0, 3.2, 1.7, 1.2, { valign: "middle" });
    t(s, [{ text: "875", options: { fontSize: 44, bold: true, color: C.orange } }, { text: "개", options: { fontSize: 16, bold: true, color: C.white } }], M + 2.7, 3.2, 2.1, 1.2, { valign: "middle" });
    t(s, [{ text: "✓ 유지보수 · 관리 508개", options: { breakLine: true } }, { text: "✓ 성능점검 367개", options: { breakLine: true } }, { text: "연간 1,383항목", options: { color: C.orange, bold: true } }], M + 4.75, 3.2, 2.0, 1.2, { fontSize: 11, color: C.white, valign: "middle", lineSpacingMultiple: 1.2 });
    const sc = [["LuServer", "34종", "정보통신설비", "통신 8 · 방송 1 · 정보 23 · 기타 2", "servers"], ["LuThermometer", "58항목", "자체 예방점검", "발열 26 · 소음 26 · 환경 3 · 조명 3\n(성능점검 367항목에 포함)", "thermo_s"], ["LuGauge", "12종", "전문 계측장비 직접 보유", "전원 4 · 광 4 · 전파 2 · 통신방송 2\n(연 1회 교정 · 예비품 보유)", "meter_pro"]];
    const cw = (W - 2 * M - 0.4) / 3;
    for (let i = 0; i < 3; i++) {
      const x = M + i * (cw + 0.2), y = 4.7;
      card(s, x, y, cw, 2.15);
      photo(s, sc[i][4], x + cw - 1.65, y + 0.12, 1.53, 1.91);
      await ic(s, sc[i][0], x + 0.2, y + 0.25, 0.36, C.orange);
      t(s, sc[i][1], x + 0.62, y + 0.15, 2.3, 0.55, { fontSize: 26, bold: true, color: C.orange, valign: "middle" });
      t(s, sc[i][2], x + 0.2, y + 0.8, cw - 1.95, 0.35, { fontSize: 13, bold: true, valign: "middle" });
      t(s, sc[i][3], x + 0.2, y + 1.18, cw - 1.95, 0.8, { fontSize: 9, color: C.gray, lineSpacingMultiple: 1.2 });
    }
  }

  // 06 현장 진단 (dark photo)
  {
    const s = frame("현장 진단 및 점검계획 수립", true, "f06");
    head(s, [["현장을 정확히 이해하고,\n체계적인 ", 0], ["점검 계획", 1], ["을\n세웁니다.", 0]], true, { y: 1.05, h: 1.9, fs: 32 });
    sub(s, "도면과 현장을 대조하여 설비의 종류 · 수량 · 위치를\n확인하고, 점검 범위와 일정을 수립합니다.", true, { y: 3.15 });
    await bar(s, [["LuFileSearch", "도면 검토", "기존 도면 · 자료 확인"], ["LuMapPin", "현장 확인", "도면과 현장 대조"], ["LuListChecks", "설비 현황 정리", "종류 · 수량 · 위치"], ["LuCalendarCheck", "점검계획 수립", "범위 · 일정 · 인력"]], { label: "주요\n수행 과정", chev: 1 });
  }

  // 07 2D 도면 (dark)
  {
    const s = frame("현장조사 및 설비 도면 구축 (2D)", true);
    s.background = { color: C.deep };
    head(s, [["건물의 설비 현황을 정확히 파악하고,\n", 0], ["관리의 기준이 되는 2D 도면", 1], ["을 구축합니다.", 0]], true, { y: 0.85, w: 11, h: 1.05, fs: 24 });
    const pw = 7.6, ph = pw / (2295 / 1500) ;
    const ph2 = 3.65, pw2 = ph2 * 2295 / 1500;
    rect(s, M, 2.05, pw2 + 0.2, ph2 + 0.55, C.navy2, { round: 0.08 });
    t(s, "정보통신설비 2D 평면도 (예시)", M + 0.15, 2.1, 4, 0.35, { fontSize: 11, bold: true, color: C.white, valign: "middle" });
    photo(s, "r_plan", M + 0.1, 2.5, pw2, ph2);
    const tx = M + pw2 + 0.45, tw = W - M - tx;
    rect(s, tx, 2.05, tw, ph2 + 0.55, C.navy2, { round: 0.08 });
    t(s, "설비대장 (예시)", tx + 0.15, 2.1, 3, 0.35, { fontSize: 11, bold: true, color: C.white, valign: "middle" });
    const rows = [["설비명", "위치", "수량"], ["통신랙 (MDF)", "3F MDF실", "2"], ["서버랙", "3F 서버실", "4"], ["CCTV", "3F 복도", "12"], ["방송 (스피커)", "각 층 공용부", "18"], ["무선 AP", "사무공간", "9"]];
    const bd = { type: "solid", color: "3A4A66", pt: 0.75 };
    s.addTable(rows.map((r, ri) => r.map((c, ci) => ({ text: c, options: { fontFace: F, fontSize: 9.5, bold: ri === 0, color: ri === 0 ? C.white : "E6E9EE", fill: { color: ri === 0 ? C.orange : C.navy2 }, align: ci === 0 ? "left" : "center", valign: "middle", margin: [0.02, 0.08, 0.02, 0.08], border: [bd, bd, bd, bd] } }))), { x: tx + 0.15, y: 2.55, w: tw - 0.3, colW: [1.35, tw - 0.3 - 1.95, 0.6], rowH: 0.42 });
    t(s, "※ 도면 · 대장은 예시이며 실제 건물 기준으로 작성합니다.", tx + 0.15, 5.2, tw - 0.3, 0.6, { fontSize: 8.5, color: "8E9AAE" });
    await bar(s, [["LuMapPin", "설비 위치 파악", "도면에서 바로 확인"], ["LuWaypoints", "연결 관계 확인", "배선 · 연결 경로 표기"], ["LuLayers", "관리자료 확보", "설비대장 · 이력 연계"]], { y: 6.4, h: 0.8, row: 1 });
  }

  // 08 현장 점검과 판정 (light)
  {
    const s = frame("현장 점검과 판정", false);
    s.background = { color: C.light };
    head(s, [["설비마다 다른 기준, ", 0], ["측정값으로 판단", 1], ["하는 설비의 상태.", 0]], false, { y: 0.85, w: 12, h: 0.6, fs: 24 });
    sub(s, "주요 설비를 전문 계측장비로 측정하고, 기준값과 비교해 적합 여부를 판정합니다.", false, { y: 1.5, w: 12, h: 0.35, fs: 12 });
    const jd = [["LuZap", "접지저항 측정", "접지설비의 유효성 및 안전성 확인", "j1", "≤ 10 Ω", "2.7 Ω"], ["LuShare2", "광 수신 레벨 측정", "광통신 신호의 세기 및 품질 확인", "j2", "-10 ~ -3 dBm", "-6.8 dBm"], ["LuRadioTower", "방송 공동수신 측정", "TV 방송 신호의 수신 레벨 확인", "j3", "57 ~ 80 dBμV", "72.5 dBμV"]];
    const cw = (W - 2 * M - 0.4) / 3;
    for (let i = 0; i < 3; i++) {
      const x = M + i * (cw + 0.2), y = 2.05;
      card(s, x, y, cw, 3.6);
      rect(s, x, y, cw, 0.62, C.navy, { round: 0.1 });
      rect(s, x, y + 0.4, cw, 0.22, C.navy);
      await ic(s, jd[i][0], x + 0.15, y + 0.13, 0.36, C.white);
      t(s, [{ text: jd[i][1], options: { bold: true, fontSize: 13, breakLine: true } }, { text: jd[i][2], options: { fontSize: 8.5, color: C.sub } }], x + 0.6, y + 0.04, cw - 0.7, 0.56, { color: C.white, valign: "middle" });
      photo(s, jd[i][3], x, y + 0.62, cw, 2.15);
      pill(s, "✓ 적합", x + cw - 0.95, y + 0.75, 0.82, 0.34, C.green, C.white, 10.5);
      t(s, [{ text: "판정 기준", options: { fontSize: 9, color: C.gray, breakLine: true } }, { text: jd[i][4], options: { fontSize: 15, bold: true, color: C.orange } }], x + 0.2, y + 2.85, 1.9, 0.65, { valign: "middle" });
      t(s, [{ text: "측정값(예시)", options: { fontSize: 9, color: C.gray, breakLine: true } }, { text: jd[i][5], options: { fontSize: 15, bold: true } }], x + 2.1, y + 2.85, cw - 2.2, 0.65, { valign: "middle" });
    }
    await bar(s, [["LuClipboardCheck", "기준값 확인", ""], ["LuGauge", "현장 계측", ""], ["LuCircleCheck", "적합 여부 판정", ""], ["LuSmartphone", "앱 기록", ""]], { label: "점검 · 판정\n절차", chev: 1, row: 1, y: 5.9, h: 0.85 });
    note(s, "※ 판정 기준은 설비 · 규격별 적용 기준에 따르며, 측정값은 예시입니다.", false);
  }

  // 09 정밀 계측 (dark photo meter)
  {
    const s = frame("정밀 계측 및 상태 판정", true, "f09");
    head(s, [["측정값으로\n설비의 상태를\n", 0], ["객관적으로 판단", 1], ["합니다.", 0]], true, { y: 1.0, h: 2.0, fs: 32 });
    sub(s, "전기설비의 안전성을 확인하기 위해 정해진 기준에 따라\n정밀 계측을 수행하고, 측정값을 근거로 적합 여부를\n판정합니다.", true, { y: 3.2, h: 1.0 });
    await bar(s, [["LuClipboardList", "판정 기준", "10 Ω 이하"], ["LuGauge", "실측 결과", "2.7 Ω (예시)"], ["LuShieldCheck", "판정", "적합"]], { label: "접지저항\n측정 사례", w: 8.1 });
    rect(s, M + 8.25, 5.75, W - 2 * M - 8.25, 1.25, C.white, { round: 0.12, shadow: 1 });
    t(s, [{ text: "측정 개요", options: { bold: true, fontSize: 12, breakLine: true } }, { text: "· 측정 장비 : 접지저항계 (정밀 계측)", options: { breakLine: true } }, { text: "· 측정 위치 : 본관 접지단자 (PE)", options: { breakLine: true } }, { text: "· 측정 방법 : 3극법 (보조접지봉 사용)" }], M + 8.45, 5.8, W - 2 * M - 8.6, 1.15, { fontSize: 9.5, color: C.ink, valign: "middle", lineSpacingMultiple: 1.15 });
    note(s, "※ 판정 기준은 설비 · 규격별 적용 기준에 따르며, 측정 사례의 수치는 예시입니다.", true);
  }

  // 10 디지털 현장기록 (dark)
  {
    const s = frame("디지털 현장기록", true, "f10");
    head(s, [["점검의 모든 과정을\n현장에서 ", 0], ["디지털", 1], ["로\n", 0], ["기록", 1], ["합니다.", 0]], true, { y: 1.05, w: 5.2, h: 1.95, fs: 32 });
    sub(s, "점검 결과를 모바일로 실시간 기록하여\n측정값, 판정, 사진 등 객관적인 증거를\n남깁니다.", true, { y: 3.15, w: 4.8, h: 1.1 });
    const aw = 6.6, ah = aw / (1800 / 1070);
    rect(s, W - M - aw - 0.15, 1.0, aw + 0.3, ah + 0.3, "0E141F", { round: 0.15, shadow: 1 });
    photo(s, "r_app", W - M - aw, 1.15, aw, ah);
    t(s, "kt MOS북부 정보통신설비 점검 시스템 (실제 화면)", W - M - aw, 1.2 + ah + 0.15, aw, 0.3, { fontSize: 9.5, color: C.sub, align: "center", valign: "middle" });
    await bar(s, [["LuGauge", "측정값", "(예: 2.7 Ω)"], ["LuShieldCheck", "판정 결과", "(적합 / 부적합)"], ["LuImage", "현장 사진", "(설비 · 측정 위치)"], ["LuFileText", "점검 이력", "(일시 · 담당자)"]], { label: "기록 항목" });
  }

  // 11 자체 예방점검 (light)
  {
    const s = frame("자체 예방점검", false);
    s.background = { color: C.light };
    head(s, [["법정 점검을 넘어,\n", 0], ["이상 징후를 미리 발견", 1], ["합니다.", 0]], false, { y: 0.95, h: 1.2, fs: 28 });
    sub(s, "자체 예방점검(58항목)으로 잠재적인 이상을 조기에 확인해\n장애와 운영 중단을 예방합니다.", false, { y: 2.25, h: 0.7, fs: 12 });
    photo(s, "thermo_eng", M, 3.1, 5.6, 2.5);
    pill(s, "열화상 카메라 예방점검", M + 0.15, 3.25, 2.1, 0.34, C.orange, C.white, 10);
    const x2 = M + 5.85, w2 = W - M - x2;
    card(s, x2, 0.95, w2, 4.65);
    t(s, [{ text: "점검 사례 (예시)  ", options: { color: C.orange } }, { text: "분전반 접속부 온도 점검" }], x2 + 0.2, 1.05, w2 - 0.4, 0.4, { fontSize: 13, bold: true, valign: "middle" });
    const iw = (w2 - 0.55) / 2;
    photo(s, "th_ok", x2 + 0.2, 1.55, iw, 2.2); pill(s, "정상", x2 + 0.3, 1.65, 0.7, 0.3, C.green, C.white, 10);
    photo(s, "th_ng", x2 + 0.35 + iw, 1.55, iw, 2.2); pill(s, "이상(예방점검 발견)", x2 + 0.45 + iw, 1.65, 1.7, 0.3, C.red, C.white, 9.5);
    const kv = [["기준 (ΔT)", "부하 상태 고려", C.ink], ["측정값 (ΔT)", "기준 초과 (예시)", C.red], ["조치 권고", "접속부 체결 확인 · 보수", C.orange]];
    kv.forEach(([a, b, c], i) => {
      const x = x2 + 0.2 + i * ((w2 - 0.4) / 3);
      t(s, [{ text: a, options: { fontSize: 9, color: C.gray, breakLine: true } }, { text: b, options: { fontSize: 11.5, bold: true, color: c } }], x, 3.95, (w2 - 0.4) / 3 - 0.1, 0.65, { valign: "middle" });
    });
    t(s, "※ 열화상 사례와 기준은 예시입니다.", x2 + 0.2, 4.95, w2 - 0.4, 0.3, { fontSize: 8.5, color: C.lgray, valign: "middle" });
    rect(s, M, 5.85, W - 2 * M, 1.15, C.white, { round: 0.12, shadow: 1 });
    t(s, [{ text: "자체 예방점검", options: { fontSize: 11, bold: true, breakLine: true } }, { text: "58", options: { fontSize: 30, bold: true, color: C.orange } }, { text: "항목", options: { fontSize: 13, bold: true, color: C.orange } }], M + 0.25, 5.85, 2.0, 1.15, { valign: "middle" });
    const it = [["LuThermometer", "이상 발열", "26항목"], ["LuAudioLines", "이상 소음", "26항목"], ["LuHouse", "설치 환경", "3항목"], ["LuLightbulb", "조명", "3항목"]];
    for (let i = 0; i < 4; i++) {
      const x = M + 2.4 + i * 1.6;
      await ic(s, it[i][0], x + 0.55, 5.97, 0.38, C.navy);
      t(s, it[i][1], x, 6.38, 1.5, 0.28, { fontSize: 11, bold: true, align: "center", valign: "middle" });
      t(s, it[i][2], x, 6.64, 1.5, 0.24, { fontSize: 9, color: C.gray, align: "center", valign: "middle" });
    }
    t(s, [{ text: "기대 효과", options: { bold: true, color: C.orange, breakLine: true } }, { text: "✓ 설비 이상 조기 발견 및 선제 조치", options: { breakLine: true } }, { text: "✓ 장애 · 서비스 중단 리스크 감소", options: { breakLine: true } }, { text: "✓ 설비 수명 연장 및 유지비 절감" }], M + 9.0, 5.9, 3.0, 1.05, { fontSize: 10, valign: "middle", lineSpacingMultiple: 1.1 });
  }

  // 12 결과 리뷰 및 분석 (dark)
  {
    const s = frame("점검 결과 리뷰 및 분석", true, "f12");
    head(s, [["수집된 데이터를 분석해,\n개선이 필요한 ", 0], ["우선순위", 1], ["를\n제시합니다.", 0]], true, { y: 1.0, w: 5.6, h: 1.9, fs: 28 });
    sub(s, "측정 결과를 고객과 함께 화면으로 검토하고,\n위험도와 개선 필요성을 도출해 실행 가능한\n개선 방안을 제안합니다.", true, { y: 3.0, w: 5.4, h: 1.1, fs: 12 });
    const px = 6.35, pw = W - M - px;
    card(s, px, 1.0, pw, 4.45);
    t(s, "종합평가보고서 실측 분석 (건물 1개 동)", px + 0.2, 1.08, pw - 0.4, 0.35, { fontSize: 11.5, bold: true, valign: "middle" });
    const dn = [["98.3%", "점검 항목 통과", "647 / 658", 647, 11, C.orange], ["97.1%", "장비 측정 통과", "306 / 315", 306, 9, C.navy2]];
    for (let i = 0; i < 2; i++) {
      const y = 1.55 + i * 1.45;
      s.addChart(pres.charts.DOUGHNUT, [{ name: "r", labels: ["통과", "보완"], values: [dn[i][3], dn[i][4]] }], { x: px + 0.15, y, w: 1.3, h: 1.3, holeSize: 66, chartColors: [dn[i][5], "E6E9EE"], showLegend: false, showValue: false, showLabel: false, dataBorder: { pt: 0.5, color: "FFFFFF" } });
      t(s, "통과", px + 0.15, y, 1.3, 1.3, { fontSize: 10, bold: true, color: C.gray, align: "center", valign: "middle" });
      t(s, [{ text: dn[i][0], options: { fontSize: 20, bold: true, color: dn[i][5], breakLine: true } }, { text: dn[i][1], options: { fontSize: 10.5, bold: true, breakLine: true } }, { text: dn[i][2], options: { fontSize: 9, color: C.gray } }], px + 1.5, y + 0.1, 1.5, 1.1, { valign: "middle" });
    }
    const qx = px + 3.15, qw = pw - 3.35;
    t(s, "보완 11건 우선순위", qx, 1.55, qw, 0.3, { fontSize: 11, bold: true, valign: "middle" });
    const ur = [["접지 불량 (전기 안전)", 3, "긴급", C.red], ["설비실 조명 어두움", 3, "중요", C.amber], ["단자함 고정 불량", 3, "중요", C.amber], ["케이블 수용 공간 부족", 1, "일반", C.green], ["저장공간 관리 필요", 1, "일반", C.green]];
    ur.forEach(([nm, n, lv, col], r) => {
      const y = 1.95 + r * 0.42;
      if (r % 2 === 0) rect(s, qx - 0.05, y, qw + 0.05, 0.38, C.light);
      t(s, nm, qx + 0.05, y, qw - 1.55, 0.38, { fontSize: 9.5, bold: true, valign: "middle" });
      for (let q = 0; q < 3; q++) rect(s, qx + qw - 1.45 + q * 0.2, y + 0.11, 0.16, 0.16, q < n ? col : "FFFFFF", { line: q < n ? undefined : "CFD6DE", lw: 0.5 });
      pill(s, lv, qx + qw - 0.75, y + 0.06, 0.68, 0.26, col, C.white, 9);
    });
    rect(s, px + 0.15, 4.65, pw - 0.3, 0.6, C.peach, { round: 0.06 });
    t(s, [{ text: "실측 보완 사례  ", options: { bold: true, color: C.orange } }, { text: "지하 1층 통신실 접지저항 11.4 Ω (기준 ≤ 10 Ω) → 접지 연결부 정비 후 재측정 완료" }], px + 0.3, 4.65, pw - 0.6, 0.6, { fontSize: 10, valign: "middle" });
    await bar(s, [["LuClipboardList", "설비 상태 평가", "(정상 / 주의 / 불량)"], ["LuChartColumn", "개선 우선순위", "(긴급 / 단기 / 중장기)"], ["LuWrench", "개선 권고안", "(보수 · 교체 · 보강)"], ["LuLayers", "후속 관리 계획", "(일정 · 비용 · 효과)"]], { label: "분석 결과\n예시" });
  }

  // 13 디지털 트윈 (light)
  {
    const s = frame("디지털 트윈 기반 자산관리 (선택)", false, "f14");
    head(s, [["건물과 설비를\n하나의 공간에서 관리하는\n", 0], ["디지털 트윈.", 1]], false, { y: 1.0, w: 5.6, h: 1.9, fs: 30 });
    sub(s, "건축물의 공간 정보와 설비 현황을\n디지털로 연결하여, 설비 위치 · 상태 · 이력을\n직관적으로 관리합니다.", false, { y: 3.05, w: 5.2, h: 1.1, fs: 12 });
    const tw = 6.3, th = tw / (1800 / 1098);
    rect(s, W - M - tw - 0.1, 0.95, tw + 0.2, th + 0.2, C.white, { round: 0.12, shadow: 1 });
    photo(s, "twin", W - M - tw, 1.05, tw, th);
    await bar(s, [["LuBox", "설비 위치 시각화", "(2D / 3D)"], ["LuUser", "설비 연계 관리", "(도면 · 대장 · 이력)"], ["LuChartLine", "점검 이력 · 상태 분석", "(추이 · 비교)"], ["LuLayers", "통합 자산관리", "(다수 사업장)"]], { label: "주요\n기능", row: 1 });
    note(s, "※ 선택 서비스이며 범위 · 비용은 별도 협의합니다.", false);
  }

  // 14 기술 운영 역량 (light)
  {
    const s = frame("기술 운영 역량", false, "f15");
    head(s, [["통신 인프라 운영 경험과\n전문 기술인력으로\n", 0], ["신뢰할 수 있는", 1], [" 운영을 제공합니다.", 0]], false, { y: 1.0, w: 7.2, h: 1.95, fs: 28 });
    sub(s, "KT 통신망 · 국가 재난안전통신망 · 5G 특화망 운영 경험을\n건축물 정보통신설비 유지관리에 그대로 적용합니다.", false, { y: 3.1, w: 6.6, h: 0.75, fs: 12 });
    rect(s, M, 5.0, W - 2 * M, 1.75, C.white, { round: 0.12, shadow: 1 });
    const st = [["LuUsers", "995", "명", "임직원"], ["LuHardHat", "796", "명", "기술인력"], ["LuAward", "195", "명", "특급기술자"], ["LuShieldCheck", "BBB+", "", "신용등급 (NICE디앤비)"]];
    const sw = 2.3;
    for (let i = 0; i < 4; i++) {
      const x = M + 0.2 + i * sw;
      await ic(s, st[i][0], x + sw / 2 - 0.22, 5.15, 0.44, C.navy);
      t(s, [{ text: st[i][1], options: { fontSize: 28, bold: true, color: i === 3 ? C.orange : C.ink } }, { text: st[i][2], options: { fontSize: 13, bold: true } }], x, 5.62, sw, 0.6, { align: "center", valign: "middle" });
      t(s, st[i][3], x, 6.22, sw, 0.3, { fontSize: 10, color: C.gray, align: "center", valign: "middle" });
      s.addShape(pres.shapes.LINE, { x: x + sw, y: 5.3, w: 0, h: 1.15, line: { color: C.line, width: 1 } });
    }
    await ic(s, "LuRadioTower", M + 9.5, 5.4, 0.5, C.orange);
    t(s, [{ text: "KT 통신망", options: { bold: true, breakLine: true } }, { text: "국가 재난안전통신망", options: { bold: true, breakLine: true } }, { text: "5G 특화망 수행 경험", options: { bold: true } }], M + 10.1, 5.1, 2.0, 1.35, { fontSize: 11, valign: "middle", lineSpacingMultiple: 1.2 });
    note(s, "출처: kt MOS북부 회사 소개 · 인원 및 신용등급은 제출 시점 기준으로 확인", false);
  }

  // 15 다수 사업장 (dark)
  {
    const s = frame("다수 사업장 통합 운영", true, "f16");
    head(s, [["여러 사업장도\n하나의 체계로\n", 0], ["효율적으로", 1], [" 운영합니다.", 0]], true, { y: 1.0, w: 5.0, h: 1.95, fs: 28 });
    sub(s, "점검일정, 이력, 보고, 협의까지\n통합 관리하여 고객의 운영 부담을 줄이고,\n일관된 품질을 제공합니다.", true, { y: 3.05, w: 4.8, h: 1.1, fs: 12 });
    const px = 5.55, pw = 4.1;
    rect(s, px, 1.0, pw, 4.4, C.navy2, { round: 0.1, tr: 5, line: "3A4A66" });
    t(s, "전국 4개 본부 권역별 통합 운영", px + 0.15, 1.05, pw - 0.3, 0.35, { fontSize: 11, bold: true, color: C.white, valign: "middle" });
    s.addImage({ path: D + "/img/map4.png", x: px + 0.1, y: 1.45, w: 1.9, h: 2.4, sizing: { type: "contain", w: 1.9, h: 2.4 } });
    const hq = [["강북본부", "서울 · 경기북부", "1E7FC2"], ["강남본부", "서울 · 경기남부", "8E5BB5"], ["서부본부", "인천 · 경기남부", "1A9E8F"], ["강원본부", "강원 · 경상권", "5B4FB0"]];
    hq.forEach(([a, b, c], i) => {
      const y = 1.55 + i * 0.58;
      pill(s, a, px + 2.1, y, 0.85, 0.28, c, C.white, 9);
      t(s, b, px + 3.0, y, 1.05, 0.28, { fontSize: 8.5, color: C.white, valign: "middle" });
    });
    t(s, "가까운 지역은 상시 관리,\n먼 지역은 담당 본부 인력 파견", px + 0.15, 4.0, pw - 0.3, 0.6, { fontSize: 10, color: C.sub, lineSpacingMultiple: 1.2 });
    t(s, "전국 50곳 수행 · 4개 본부 대응", px + 0.15, 4.75, pw - 0.3, 0.4, { fontSize: 12, bold: true, color: C.orange, valign: "middle" });
    const ck = ["점검 일정 통합 관리", "점검 이력 · 자료 저장", "보고서 자동 생성", "안내 · 협의 창구 일원화", "계약 · 청구 관리 연계"];
    ck.forEach((v, i) => {
      const y = 1.0 + i * 0.88;
      rect(s, 9.85, y, W - M - 9.85, 0.74, C.white, { round: 0.1, shadow: 1 });
      s.addShape(pres.shapes.OVAL, { x: 10.0, y: y + 0.2, w: 0.34, h: 0.34, fill: { color: C.orange }, line: { type: "none" } });
      t(s, "✓", 10.0, y + 0.2, 0.34, 0.34, { fontSize: 11, bold: true, color: C.white, align: "center", valign: "middle" });
      t(s, v, 10.45, y, W - M - 10.55, 0.74, { fontSize: 11.5, bold: true, valign: "middle" });
    });
    await bar(s, [["LuCalendarDays", "일정 계획", ""], ["LuHardHat", "현장 점검", ""], ["LuMonitor", "기록 · 등록", ""], ["LuFileText", "보고서 제공", ""], ["LuRefreshCw", "지속 운영", ""]], { label: "운영\n프로세스", chev: 1 });
  }

  // 16 레퍼런스 (dark)
  {
    const s = frame("주요 수행 레퍼런스", true, "f17");
    head(s, [["다양한 분야의 고객이 선택한\n신뢰할 수 있는\n", 0], ["유지관리 파트너", 1], ["입니다.", 0]], true, { y: 1.0, w: 6.4, h: 1.95, fs: 28 });
    sub(s, "의료시설부터 교육기관, 공공기관, 민간기업까지\n전국 50곳에서 유지관리 서비스를 수행하고 있습니다.", true, { y: 3.05, w: 5.8, h: 0.8, fs: 12 });
    const px = 7.35, pw = W - M - px;
    card(s, px, 1.0, pw, 4.45);
    t(s, [{ text: "전국 50곳 수행 분포  ", options: { bold: true } }, { text: "공공 18 · KT 14 · 민간 8 · 병원 7 · 학교 3", options: { fontSize: 9, color: C.gray } }], px + 0.2, 1.08, pw - 0.4, 0.35, { fontSize: 11.5, valign: "middle" });
    s.addImage({ path: D + "/img/map50.png", x: px + 0.1, y: 1.5, w: 2.4, h: 3.8, sizing: { type: "contain", w: 2.4, h: 3.8 } });
    s.addChart(pres.charts.BAR, [{ name: "사업장", labels: ["공공", "KT", "민간", "병원", "학교"], values: [18, 14, 8, 7, 3] }], { x: px + 2.55, y: 1.55, w: pw - 2.7, h: 3.7, barDir: "bar", chartColors: [C.orange], catAxisLabelFontSize: 10, catAxisLabelFontFace: F, valAxisHidden: true, valGridLine: { style: "none" }, showValue: true, dataLabelFontSize: 10, catAxisOrientation: "maxMin", barGapWidthPct: 55 });
    await bar(s, [["LuHospital", "의료기관 (7)", "분당서울대학교병원\n인하대학교병원 외"], ["LuGraduationCap", "교육기관 (3)", "연세대학교\n인천가톨릭대학교 외"], ["LuLandmark", "공공기관 (18)", "경찰청 · 국립암센터\n연수구청 외"], ["LuBuilding2", "민간기업 (8)", "셀트리온 · 킨텍스\n세방 외"]], { label: "주요\n고객사\n(대표 사례)", h: 1.35, y: 5.65 });
  }

  // 17 서비스 구성 (light)
  {
    const s = frame("서비스 구성과 선택 기준", false, "f18");
    head(s, [["건축물의 규모와 운영 목적에 맞춰\n", 0], ["최적의 유지관리 서비스", 1], ["를 제공합니다.", 0]], false, { y: 0.95, w: 11, h: 1.1, fs: 26 });
    const tiers = [["LuShieldCheck", "Essential", "기본관리", "법정 점검을 중심으로\n안정적인 운영을 지원", ["유지보수 · 관리점검 (연 2회)", "점검 결과 리포트"], C.navy], ["LuChartColumn", "Standard", "표준관리 · 추천", "점검과 데이터 관리로\n운영 효율과 신뢰성 강화", ["유지점검 + 성능점검", "측정 · 기록 데이터 관리", "종합평가보고서"], C.orange], ["LuLayers", "Premium", "통합관리", "설비의 생애주기까지 고려한\n고객 맞춤형 종합 서비스", ["관리자 선임 대행 (해당 시)", "정기점검 + 데이터 분석", "개선 · 보수 컨설팅", "2D 도면 · 3D 트윈 (선택)"], C.navy]];
    const cw = 3.75;
    for (let i = 0; i < 3; i++) {
      const x = M + i * (cw + 0.25), y = 2.35, hl = i === 1;
      card(s, x, y, cw, 4.35);
      if (hl) rect(s, x, y, cw, 4.35, C.white, { round: 0.1, line: C.orange, lw: 2 });
      rect(s, x, y, cw, 1.0, tiers[i][5], { round: 0.1 }); rect(s, x, y + 0.75, cw, 0.25, tiers[i][5]);
      await ic(s, tiers[i][0], x + 0.3, y + 0.25, 0.5, C.white);
      t(s, [{ text: tiers[i][1], options: { fontSize: 17, bold: true, breakLine: true } }, { text: tiers[i][2], options: { fontSize: 11 } }], x + 1.0, y, cw - 1.1, 1.0, { color: C.white, valign: "middle" });
      t(s, tiers[i][3], x + 0.3, y + 1.15, cw - 0.6, 0.7, { fontSize: 11, bold: true, align: "center", valign: "middle", lineSpacingMultiple: 1.2 });
      hline(s, x + 0.3, y + 1.95, cw - 0.6, C.line);
      tiers[i][4].forEach((v, k) => t(s, [{ text: "✓  ", options: { color: C.orange, bold: true } }, { text: v }], x + 0.35, y + 2.1 + k * 0.45, cw - 0.6, 0.4, { fontSize: 11.5, bold: true, valign: "middle" }));
    }
    note(s, "※ 세부 범위 · 조건은 현장 확인 후 협의하며, 성능점검만 별도 계약도 가능합니다.", false);
  }

  // 18 도입 효과 (dark)
  {
    const s = frame("운영 효과 및 기대 가치", true, "f19");
    head(s, [["체계적인 관리로\n건물 운영의 ", 0], ["안정성", 1], ["과\n", 0], ["효율성", 1], ["을 높입니다.", 0]], true, { y: 1.0, w: 5.6, h: 1.95, fs: 30 });
    sub(s, "정기적인 점검과 데이터 기반 관리로\n설비의 안정적 운영과 지속 가능한\n자산 가치를 지원합니다.", true, { y: 3.1, w: 5.0, h: 1.1, fs: 12 });
    t(s, [{ text: "98.3%", options: { fontSize: 26, bold: true, color: C.orange } }, { text: "  점검 항목 기준 통과    ", options: { fontSize: 11, color: C.white } }, { text: "11건", options: { fontSize: 26, bold: true, color: C.orange } }, { text: "  숨은 보완 사항 발견", options: { fontSize: 11, color: C.white } }], M, 4.55, 6.2, 0.6, { valign: "middle" });
    t(s, "출처: 종합평가보고서(건물 1개 동)", M, 5.15, 5, 0.25, { fontSize: 8.5, color: "8E9AAE", valign: "middle" });
    const ef = [["LuShieldCheck", "안전한 운영", "설비 이상 예방과\n사고 위험 최소화", "r_hand"], ["LuSettings", "운영 효율 향상", "체계적 점검과 데이터 관리로\n업무 효율 제고", "r_dash"], ["LuDatabase", "자산 가치 유지", "설비의 성능 유지와\n수명 관리를 통한 가치 보존", "card_bld"], ["LuLeaf", "지속 가능한 관리", "개선 · 보수 제안과\n생애주기 기반 장기 운영 지원", "card_leaf"]];
    const cw = 3.05, ch = 2.85;
    for (let i = 0; i < 4; i++) {
      const x = 6.55 + (i % 2) * (cw + 0.15), y = 1.0 + Math.floor(i / 2) * (ch + 0.15);
      rect(s, x, y, cw, ch, C.white, { round: 0.12, shadow: 1 });
      photo(s, ef[i][3], x + cw - 1.3, y + 0.15, 1.15, 1.15);
      await ic(s, ef[i][0], x + 0.25, y + 0.3, 0.5, C.navy);
      t(s, ef[i][1], x + 0.25, y + 1.45, cw - 0.4, 0.4, { fontSize: 15, bold: true, valign: "middle" });
      t(s, ef[i][2], x + 0.25, y + 1.9, cw - 0.4, 0.75, { fontSize: 10, color: C.gray, lineSpacingMultiple: 1.2 });
    }
  }

  // 19 도입 절차 (light)
  {
    const s = frame("서비스 도입 절차", false);
    s.background = { color: C.light };
    head(s, [["간단하고 체계적인 절차로\n", 0], ["신속하게 서비스", 1], ["를 시작합니다.", 0]], false, { y: 0.95, w: 11, h: 1.1, fs: 26 });
    const ps = [["LuMessagesSquare", "상담 및 요구 파악", "건물 현황과\n요구사항을 확인하여\n최적의 방안 검토", "meeting"], ["LuSearch", "현장조사 및 범위 확정", "설비 현황을 조사하고\n점검 범위와 일정을\n협의 · 확정", "st2"], ["LuFileText", "제안 및 견적", "점검 기준과\n운영 방안을 반영한\n맞춤형 제안 제공", "report"], ["LuHandshake", "계약 체결", "서비스 범위 · 일정 ·\n운영 조건을 합의하고\n계약 체결", "card_lap"], ["LuSettings", "서비스 수행", "정기 점검, 결과 보고,\n개선 관리까지\n지속 운영", "st5"]];
    const cw = (W - 2 * M - 0.6) / 5;
    for (let i = 0; i < 5; i++) {
      const x = M + i * (cw + 0.15), y = 2.35;
      card(s, x, y, cw, 4.4);
      photo(s, ps[i][3], x, y, cw, 1.6);
      s.addShape(pres.shapes.OVAL, { x: x + cw / 2 - 0.36, y: y + 1.24, w: 0.72, h: 0.72, fill: { color: i === 4 ? C.orange : C.navy }, line: { color: C.white, width: 2 } });
      await ic(s, ps[i][0], x + cw / 2 - 0.18, y + 1.42, 0.36, C.white);
      t(s, String(i + 1).padStart(2, "0"), x, y + 2.05, cw, 0.3, { fontSize: 11, bold: true, color: C.orange, align: "center", valign: "middle" });
      t(s, ps[i][1], x + 0.05, y + 2.35, cw - 0.1, 0.38, { fontSize: 12, bold: true, align: "center", valign: "middle" });
      t(s, ps[i][2], x + 0.1, y + 2.85, cw - 0.2, 1.1, { fontSize: 10, color: C.gray, align: "center", lineSpacingMultiple: 1.25 });
      if (i < 4) t(s, "›", x + cw - 0.05, y + 1.3, 0.25, 0.6, { fontSize: 22, bold: true, color: C.orange, align: "center", valign: "middle" });
    }
    note(s, "운영 기간: 계약일로부터 1년 · 유지보수 · 관리점검 연 2회, 성능점검 연 1회 (성능점검만 별도 계약 가능) · 일정 · 조건은 고객별 협의", false);
  }

  // 20 CLOSING (dark)
  {
    const s = frame("함께하는 파트너", true, "f20");
    head(s, [["건축물 정보통신설비 유지관리,\n", 0], ["kt MOS북부", 1], ["와 함께 하십시오.", 0]], true, { y: 1.1, w: 9, h: 1.3, fs: 30 });
    sub(s, "풍부한 현장 경험과 전문 기술력으로 고객의 건물 운영을\n더욱 안전하고, 효율적이며, 지속 가능하게 지원합니다.", true, { y: 2.65, w: 7, h: 0.8 });
    rect(s, M, 5.55, W - 2 * M, 1.35, C.white, { round: 0.12, shadow: 1, tr: 6 });
    const vv = [["LuHandshake", "신뢰할 수 있는\n전문 파트너"], ["LuHardHat", "현장 중심의\n실행력"], ["LuChartColumn", "지속 가능한\n운영 가치"]];
    for (let i = 0; i < 3; i++) {
      const x = M + 0.25 + i * 2.15;
      await ic(s, vv[i][0], x, 5.95, 0.48, C.navy);
      t(s, vv[i][1], x + 0.58, 5.8, 1.5, 0.8, { fontSize: 11, bold: true, valign: "middle", lineSpacingMultiple: 1.1 });
    }
    rect(s, M + 6.75, 5.75, 1.45, 0.95, C.orange, { round: 0.1 });
    t(s, "문의 및\n상담", M + 6.75, 5.75, 1.45, 0.95, { fontSize: 13, bold: true, color: C.white, align: "center", valign: "middle" });
    t(s, [{ text: "대표번호   ", options: { color: C.gray } }, { text: "[대표번호]", options: { bold: true, breakLine: true } }, { text: "이 메 일   ", options: { color: C.gray } }, { text: "[이메일]", options: { bold: true, breakLine: true } }, { text: "담 당 자   ", options: { color: C.gray } }, { text: "[담당자 / 연락처]", options: { bold: true } }], M + 8.4, 5.65, 3.6, 1.15, { fontSize: 11, valign: "middle", lineSpacingMultiple: 1.2 });
    t(s, "제안 대상 : [고객사명]", M, 4.85, 5, 0.3, { fontSize: 11, color: "9AA3B2", valign: "middle" });
  }

  await pres.writeFile({ fileName: process.argv[2] });
  console.log("done", PN);
})();
