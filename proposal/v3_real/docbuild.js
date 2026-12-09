// A4 세로 문서형 기술제안서 (제출용) — 목차 · 본문 · 표 중심
const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const lu = require("react-icons/lu");
const fs = require("fs");

const W = 8.27, H = 11.69, M = 0.75, CW = W - 2 * M;
const pres = new pptxgen();
pres.defineLayout({ name: "A4P", width: W, height: H });
pres.layout = "A4P";
pres.title = "건축물 정보통신설비 유지관리 기술제안서 (A4 문서형)";
const F = "맑은 고딕";
const C = { navy: "1B2B45", navy2: "22324E", orange: "F26B1F", light: "F4F6F9", white: "FFFFFF", ink: "1E2633", gray: "5E6673", lgray: "8C939E", line: "D5DBE3", green: "1E9E5A", red: "D7263D", amber: "E0A100", peach: "FFF4EA", sub: "C9D2E0", head: "E9EDF2" };
const D = __dirname;
const SZ = { ...JSON.parse(fs.readFileSync(D + "/img/sizes.json")), ...JSON.parse(fs.readFileSync(D + "/vimg/sizes.json")) };
const PATH = (k) => (k.startsWith("hv_") || k.startsWith("hp_") ? D + "/vimg/" : D + "/img/") + k + ".jpg";
const LOGO_W = D + "/img/logo_w.png", LOGO_N = D + "/img/logo_n.png";
const TOTAL = 15;

const cache = {};
async function icon(name, color) {
  const k = name + color; if (cache[k]) return cache[k];
  const svg = RDS.renderToStaticMarkup(React.createElement(lu[lu[name] ? name : "LuCircleCheck"], { color: "#" + color, size: 256, strokeWidth: 1.7 }));
  const buf = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
  return (cache[k] = "image/png;base64," + buf.toString("base64"));
}
async function ic(s, n, x, y, d, c) { s.addImage({ data: await icon(n, c), x, y, w: d, h: d }); }
function t(s, text, x, y, w, h, o = {}) { s.addText(text, { x, y, w, h, fontFace: F, fontSize: 10.5, color: C.ink, margin: 0, valign: "top", ...o }); }
function rect(s, x, y, w, h, fill, o = {}) {
  s.addShape(o.round ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE, { x, y, w, h, rectRadius: o.round || 0, fill: { color: fill, transparency: o.tr || 0 }, line: o.line ? { color: o.line, width: o.lw || 0.75 } : { type: "none" } });
}
const hline = (s, x, y, w, c, wt = 0.75) => s.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color: c, width: wt } });
function photo(s, key, x, y, w, h) { const [iw, ih] = SZ[key]; s.addImage({ path: PATH(key), x, y, w: iw / 300, h: ih / 300, sizing: { type: "cover", w, h } }); }
function cap(s, text, x, y, w) { t(s, text, x, y, w, 0.24, { fontSize: 8.5, color: C.gray, align: "center", valign: "middle" }); }

let PN = 0;
function page(chapter) {
  const s = pres.addSlide(); s.background = { color: C.white }; PN++;
  t(s, "건축물 정보통신설비 유지관리 기술제안서", M, 0.38, 4, 0.25, { fontSize: 8.5, color: C.lgray, valign: "middle" });
  if (chapter) t(s, chapter, W - M - 3.2 - 1.1, 0.38, 3.2, 0.25, { fontSize: 8.5, color: C.lgray, align: "right", valign: "middle" });
  s.addImage({ path: LOGO_N, x: W - M - 0.95, y: 0.37, w: 0.95, h: 0.215 });
  hline(s, M, 0.7, CW, C.line);
  rect(s, M, 0.69, 0.8, 0.03, C.orange);
  hline(s, M, H - 0.6, CW, C.line);
  t(s, "kt MOS북부", M, H - 0.52, 2, 0.25, { fontSize: 8, color: C.lgray, valign: "middle" });
  t(s, String(PN).padStart(2, "0") + " / " + TOTAL, W - M - 1.5, H - 0.52, 1.5, 0.25, { fontSize: 8, color: C.lgray, align: "right", valign: "middle" });
  return s;
}
// chapter title: roman numeral block
function h1(s, roman, title, en, y) {
  rect(s, M, y, 0.62, 0.62, C.navy);
  t(s, roman, M, y, 0.62, 0.62, { fontSize: 18, bold: true, color: C.white, align: "center", valign: "middle", fontFace: "Arial" });
  t(s, title, M + 0.8, y + 0.02, CW - 0.8, 0.38, { fontSize: 19, bold: true, valign: "middle" });
  t(s, en, M + 0.8, y + 0.4, CW - 0.8, 0.22, { fontSize: 8.5, color: C.orange, bold: true, valign: "middle", charSpacing: 1 });
  hline(s, M, y + 0.78, CW, C.navy, 1.25);
  return y + 1.0;
}
function h2(s, num, title, y) {
  rect(s, M, y + 0.04, 0.06, 0.26, C.orange);
  t(s, [{ text: num + "  ", options: { color: C.orange } }, { text: title }], M + 0.16, y, CW - 0.2, 0.34, { fontSize: 13, bold: true, color: C.navy, valign: "middle" });
  return y + 0.46;
}
function para(s, text, y, lines, o = {}) {
  const h = lines * 0.205;
  t(s, text, (o.x || M) + 0.0, y, o.w || CW, h, { fontSize: 10, color: C.ink, lineSpacingMultiple: 1.35, ...o.t });
  return y + h + 0.12;
}
function bullets(s, arr, y, o = {}) {
  const x = o.x || M + 0.1, w = o.w || CW - 0.1, lh = o.lh || 0.25;
  arr.forEach((v, i) => {
    t(s, "•", x, y + i * lh, 0.18, lh, { fontSize: 10, color: C.orange, bold: true, valign: "middle" });
    t(s, v, x + 0.18, y + i * lh, w - 0.18, lh, { fontSize: o.fs || 10, valign: "middle" });
  });
  return y + arr.length * lh + 0.1;
}
// table: rows[0] header; opts: colW, rowH, align per col, hl rows
function table(s, rows, y, o = {}) {
  const colW = o.colW, rh = o.rowH || 0.3, fs = o.fs || 9.5;
  const data = rows.map((r, ri) => r.map((cell, ci) => {
    const isH = ri === 0;
    const base = { fontFace: F, fontSize: isH ? fs : fs, bold: isH || (o.boldCol0 && ci === 0), color: isH ? C.white : C.ink, fill: { color: isH ? C.navy : (o.hl && o.hl.includes(ri) ? C.peach : (o.col0 && ci === 0 ? C.head : C.white)) }, align: isH ? "center" : (o.align ? o.align[ci] : "left"), valign: "middle", margin: [0.02, 0.08, 0.02, 0.08], border: [{ type: "solid", color: C.line, pt: 0.75 }, { type: "solid", color: C.line, pt: 0.75 }, { type: "solid", color: C.line, pt: 0.75 }, { type: "solid", color: C.line, pt: 0.75 }] };
    if (typeof cell === "object" && cell !== null && !Array.isArray(cell)) return { text: cell.text, options: { ...base, ...cell.o } };
    return { text: String(cell), options: base };
  }));
  s.addTable(data, { x: o.x || M, y, w: o.w || CW, colW, rowH: rh, autoPage: false });
  return y + rh * rows.length + 0.15;
}
function note(s, text, y, o = {}) { t(s, text, o.x || M, y, o.w || CW, 0.22, { fontSize: 8, color: C.lgray, valign: "middle" }); return y + 0.3; }
function box(s, title, body, x, y, w, h, accent = C.orange) {
  rect(s, x, y, w, h, C.light);
  rect(s, x, y, 0.05, h, accent);
  t(s, title, x + 0.18, y + 0.1, w - 0.3, 0.26, { fontSize: 10.5, bold: true, color: C.navy, valign: "middle" });
  t(s, body, x + 0.18, y + 0.38, w - 0.3, h - 0.45, { fontSize: 9, color: C.gray, lineSpacingMultiple: 1.25 });
}
const ok = (v) => ({ text: v, o: { color: C.green, bold: true, align: "center" } });

(async () => {
  // ================= 01 COVER
  {
    const s = pres.addSlide(); PN++;
    s.background = { color: C.navy };
    photo(s, "hv_cover", 0, 0, W, 6.2);
    rect(s, 0, 0, W, 6.2, C.navy, { tr: 35 });
    s.addImage({ path: LOGO_W, x: M, y: 0.6, w: 1.7, h: 0.385 });
    rect(s, M, 5.0, 0.9, 0.06, C.orange);
    t(s, "TECHNICAL PROPOSAL", M, 5.2, 6, 0.3, { fontSize: 11, bold: true, color: C.orange, charSpacing: 3, valign: "middle", fontFace: "Arial" });
    t(s, "건축물 정보통신설비\n유지관리 기술제안서", M, 6.6, CW, 1.5, { fontSize: 32, bold: true, color: C.white, lineSpacingMultiple: 1.15 });
    t(s, "점검을 넘어, 건물의 가치를 관리합니다.", M, 8.15, CW, 0.4, { fontSize: 14, color: C.sub });
    hline(s, M, 8.9, CW, "3A4A66", 1);
    const info = [["제안 대상", "[고객사명]"], ["제 출 일", "2026.  00.  00."], ["제 안 사", "kt MOS북부"]];
    info.forEach(([k, v], i) => {
      t(s, k, M, 9.1 + i * 0.36, 1.2, 0.3, { fontSize: 10.5, color: "9AA3B2", valign: "middle" });
      t(s, v, M + 1.2, 9.1 + i * 0.36, 4, 0.3, { fontSize: 11.5, bold: true, color: C.white, valign: "middle" });
    });
    rect(s, 0, H - 0.3, W, 0.3, C.orange);
  }

  // ================= 02 TOC
  {
    const s = page("목차");
    t(s, "CONTENTS", M, 1.1, CW, 0.3, { fontSize: 11, bold: true, color: C.orange, charSpacing: 3, fontFace: "Arial" });
    t(s, "목  차", M, 1.4, CW, 0.6, { fontSize: 26, bold: true, color: C.navy });
    hline(s, M, 2.15, CW, C.navy, 1.25);
    const toc = [
      ["Ⅰ", "제안 개요", [["1. 제안 배경 및 목적", 3], ["2. 제안 요약", 3]]],
      ["Ⅱ", "사업 이해", [["1. 정보통신설비의 가치", 4], ["2. 법정 유지관리 기준", 4]]],
      ["Ⅲ", "수행 방안", [["1~2. 서비스 개요 · 점검 범위", 5], ["3~4. 현장 진단 · 2D 도면 구축", 6], ["5~7. 측정 · 판정 · 정밀 계측", 7], ["8~9. 자체 예방점검 · 디지털 기록", 8]]],
      ["Ⅳ", "결과 관리", [["1~2. 결과 리뷰 · 분석", 9], ["3~4. 개선 제안 · 3D 디지털 트윈(선택)", 10]]],
      ["Ⅴ", "수행 역량", [["1~2. 회사 역량 · 다수 사업장 운영", 11], ["3. 주요 수행 레퍼런스", 12]]],
      ["Ⅵ", "서비스 구성 및 도입", [["1~2. 서비스 구성 · 도입 효과", 13], ["3~5. 도입 절차 · 운영 일정 · 조건", 14]]],
    ];
    let y = 2.4;
    for (const [r, title, items] of toc) {
      rect(s, M, y, 0.46, 0.46, C.orange);
      t(s, r, M, y, 0.46, 0.46, { fontSize: 14, bold: true, color: C.white, align: "center", valign: "middle", fontFace: "Arial" });
      t(s, title, M + 0.65, y, 4, 0.46, { fontSize: 15, bold: true, color: C.navy, valign: "middle" });
      y += 0.52;
      for (const [it, pg] of items) {
        t(s, it, M + 0.65, y, 4.6, 0.3, { fontSize: 10.5, color: C.ink, valign: "middle" });
        s.addShape(pres.shapes.LINE, { x: M + 4.2, y: y + 0.2, w: CW - 4.2 - 0.45, h: 0, line: { color: "C2C9D2", width: 0.75, dashType: "sysDot" } });
        t(s, String(pg).padStart(2, "0"), W - M - 0.4, y, 0.4, 0.3, { fontSize: 10.5, bold: true, color: C.gray, align: "right", valign: "middle" });
        y += 0.29;
      }
      y += 0.16;
    }
    t(s, "맺음말 · 문의처", M + 0.65, y, 4, 0.3, { fontSize: 10.5, bold: true, color: C.gray, valign: "middle" });
    t(s, "15", W - M - 0.4, y, 0.4, 0.3, { fontSize: 10.5, bold: true, color: C.gray, align: "right", valign: "middle" });
  }

  // ================= 03 Ⅰ 제안 개요
  {
    const s = page("Ⅰ. 제안 개요");
    let y = h1(s, "Ⅰ", "제안 개요", "PROPOSAL OVERVIEW", 1.0);
    y = h2(s, "1.", "제안 배경 및 목적", y);
    y = para(s, "CCTV, 네트워크, 방송설비 등 정보통신설비는 건물의 안전, 소통, 운영 효율을 책임지는 핵심 기반 시설입니다. 「정보통신설비의 유지보수 · 관리 기준」에 따라 건물주는 정기 점검과 성능점검, 기록관리, 관리자 선임을 이행해야 하며, 설비 노후화와 장애는 건물 운영 중단으로 직결됩니다.", y, 4);
    y = para(s, "kt MOS북부는 통신 인프라 운영 경험과 전문 계측장비, 디지털 점검 시스템을 바탕으로 법정 의무 이행을 넘어 설비 상태를 데이터로 관리하는 유지관리 서비스를 제안합니다.", y, 3);
    const goals = [["LuShieldCheck", "법정 의무 이행", "유지보수 · 관리점검 연 2회,\n성능점검 연 1회 수행"], ["LuGauge", "측정 기반 판정", "12종 계측장비로 실측하고\n기준값과 비교해 판정"], ["LuDatabase", "데이터 관리", "기록 · 도면 · 이력을\n디지털로 누적 관리"]];
    const gw = (CW - 0.3) / 3;
    goals.forEach(async () => {});
    for (let i = 0; i < 3; i++) {
      const x = M + i * (gw + 0.15);
      rect(s, x, y, gw, 1.45, C.light);
      rect(s, x, y, gw, 0.05, C.orange);
      await ic(s, goals[i][0], x + 0.18, y + 0.22, 0.36, C.navy);
      t(s, goals[i][1], x + 0.65, y + 0.22, gw - 0.75, 0.36, { fontSize: 11.5, bold: true, color: C.navy, valign: "middle" });
      t(s, goals[i][2], x + 0.18, y + 0.72, gw - 0.3, 0.6, { fontSize: 9.5, color: C.gray, lineSpacingMultiple: 1.25 });
    }
    y += 1.75;
    y = h2(s, "2.", "제안 요약", y);
    y = table(s, [
      ["구분", "제안 내용"],
      ["사업명", "[고객사명] 건축물 정보통신설비 유지관리"],
      ["운영 기간", "계약일로부터 1년 (갱신 협의)"],
      ["점검 범위", "정보통신설비 34종 (통신 8 · 방송 1 · 정보 23 · 기타 2)"],
      ["점검 주기", "유지보수 · 관리점검 연 2회(반기 1회) · 성능점검 연 1회"],
      ["연간 점검 항목", "1,383항목 = 508항목 × 2회 + 367항목 × 1회"],
      ["부가 서비스", "자체 예방점검 58항목 · 2D 도면 · 설비대장 구축 · 결과 리뷰"],
      ["산출물", "점검 결과 리포트 · 종합평가보고서 · 점검 이력 데이터"],
      ["선택 서비스", "3D 디지털 트윈 · 개선 · 보수 컨설팅 (별도 협의)"],
    ], y, { colW: [1.55, CW - 1.55], rowH: 0.34, col0: true, boldCol0: true });
    const kp = [["1,383", "연간 점검 항목"], ["98.3%", "점검 항목 기준 통과"], ["12종", "계측장비 직접 보유"], ["50곳", "전국 수행 사업장"]];
    const kw = (CW - 0.45) / 4;
    for (let i = 0; i < 4; i++) {
      const x = M + i * (kw + 0.15);
      rect(s, x, y + 0.05, kw, 0.95, C.navy);
      t(s, kp[i][0], x, y + 0.1, kw, 0.5, { fontSize: 20, bold: true, color: i === 1 ? C.orange : C.white, align: "center", valign: "middle" });
      t(s, kp[i][1], x, y + 0.6, kw, 0.3, { fontSize: 9, color: C.sub, align: "center", valign: "middle" });
    }
    note(s, "※ 98.3%는 종합평가보고서(건물 1개 동) 실측 결과 기준 · 수행 사업장 수는 제출 시점 기준", y + 1.1);
  }

  // ================= 04 Ⅱ 사업 이해
  {
    const s = page("Ⅱ. 사업 이해");
    let y = h1(s, "Ⅱ", "사업 이해", "UNDERSTANDING", 1.0);
    y = h2(s, "1.", "정보통신설비의 가치", y);
    y = para(s, "정보통신설비는 눈에 보이지 않지만 건물의 모든 운영을 지탱합니다. 설비가 멈추면 보안 · 방송 · 네트워크가 동시에 중단되므로, 상태를 주기적으로 확인하고 기록하는 관리가 필요합니다.", y, 3);
    const vals = [["LuShieldCheck", "안전", "재난 대응 및 보안 강화"], ["LuWaypoints", "연결", "사람과 공간을 잇는 네트워크"], ["LuSettings", "운영", "시설 운영의 안정성 확보"], ["LuChartColumn", "가치", "건물 자산 가치 유지 · 향상"]];
    const vw = (CW - 0.45) / 4;
    for (let i = 0; i < 4; i++) {
      const x = M + i * (vw + 0.15);
      rect(s, x, y, vw, 1.35, C.white, { line: C.line });
      await ic(s, vals[i][0], x + vw / 2 - 0.2, y + 0.15, 0.4, C.orange);
      t(s, vals[i][1], x, y + 0.6, vw, 0.3, { fontSize: 12, bold: true, align: "center", valign: "middle" });
      t(s, vals[i][2], x + 0.1, y + 0.92, vw - 0.2, 0.32, { fontSize: 8.5, color: C.gray, align: "center", valign: "middle" });
    }
    y += 1.65;
    y = h2(s, "2.", "법정 유지관리 기준", y);
    y = para(s, "과학기술정보통신부 「정보통신설비의 유지보수 · 관리 기준」에 따른 관리 체계 4요소를 모두 수행합니다.", y, 1.3);
    y = table(s, [
      ["구분", "주기", "항목 수", "주요 내용"],
      ["유지보수 · 관리점검", "연 2회 (반기 1회)", "508항목", "설비 상태 · 동작 · 설치 환경 점검"],
      ["성능점검", "연 1회", "367항목", "법정 기준 정기 측정 · 성능 확인"],
      ["기록관리", "상시", "-", "점검 결과 · 이력 체계적 보관"],
      ["관리자 선임 · 신고", "선임 시", "-", "정보통신설비 관리자 선임 및 관할청 신고"],
    ], y, { colW: [1.65, 1.35, 0.9, CW - 3.9], rowH: 0.36, col0: true, boldCol0: true, align: ["left", "center", "center", "left"] });
    y += 0.1;
    // equation
    rect(s, M, y, CW, 1.25, C.navy);
    const eq = [["508", "유지보수 · 관리 항목", "× 연 2회"], ["367", "성능점검 항목", "× 연 1회"], ["1,383", "연간 점검 항목", "1회 기준 875개"]];
    const ew = (CW - 0.4 - 0.8) / 3;
    for (let k = 0; k < 3; k++) {
      const x = M + 0.2 + k * (ew + 0.4);
      t(s, eq[k][0], x, y + 0.15, ew, 0.55, { fontSize: 26, bold: true, color: k === 2 ? C.orange : C.white, align: "center", valign: "middle" });
      t(s, eq[k][1], x, y + 0.7, ew, 0.25, { fontSize: 9.5, bold: true, color: C.white, align: "center", valign: "middle" });
      t(s, eq[k][2], x, y + 0.93, ew, 0.22, { fontSize: 8.5, color: C.sub, align: "center", valign: "middle" });
      if (k < 2) t(s, k === 0 ? "+" : "=", x + ew, y + 0.15, 0.4, 0.55, { fontSize: 22, bold: true, color: C.orange, align: "center", valign: "middle" });
    }
    y += 1.45;
    box(s, "제안사 이행 방식", "법정 항목은 점검앱 표준 항목으로 빠짐없이 수행하고, 측정값 · 판정 · 사진을 함께 기록해 기록관리 의무까지 자동으로 충족합니다. 관리자 선임 대행은 해당 시 협의합니다.", M, y, CW, 0.95);
  }

  // ================= 05 Ⅲ-1 서비스 개요 · 점검 범위
  {
    const s = page("Ⅲ. 수행 방안");
    let y = h1(s, "Ⅲ", "수행 방안", "SERVICE PLAN", 1.0);
    y = h2(s, "1.", "서비스 개요", y);
    y = para(s, "점검부터 기록 · 결과서 · 도면 · 이력까지, 건물 하나를 끝까지 관리하는 6단계로 수행합니다.", y, 1.3);
    const ov = [["현장 점검", "ov6"], ["측정 · 판정", "equip_c"], ["현장 기록", "r_app"], ["결과 리뷰", "r_dash"], ["결과서", "ov5"], ["도면 · 이력", "r_plan"]];
    const ow = (CW - 5 * 0.1) / 6;
    for (let i = 0; i < 6; i++) {
      const x = M + i * (ow + 0.1);
      photo(s, ov[i][1], x, y, ow, 0.8);
      rect(s, x, y + 0.8, ow, 0.3, i % 2 ? C.navy2 : C.orange);
      t(s, String(i + 1).padStart(2, "0") + " " + ov[i][0], x, y + 0.8, ow, 0.3, { fontSize: 8.5, bold: true, color: C.white, align: "center", valign: "middle" });
    }
    y += 1.25;
    y = table(s, [
      ["단계", "수행 내용", "산출물"],
      ["01 현장 점검", "도면과 현장을 대조해 34종 설비를 직접 확인", "설비 현황"],
      ["02 측정 · 판정", "전문 계측장비로 실측, 기준값과 비교해 판정", "측정 데이터"],
      ["03 현장 기록", "측정값 · 판정 · 사진을 점검앱에 실시간 기록", "점검 기록"],
      ["04 결과 리뷰", "점검 결과를 화면으로 담당자와 함께 검토", "검토 의견"],
      ["05 결과서", "개선 사항까지 정리한 리포트 · 종합평가보고서", "보고서"],
      ["06 도면 · 이력", "2D 도면 · 설비대장 구축, 점검 이력 지속 관리", "도면 · 대장"],
    ], y, { colW: [1.4, CW - 2.6, 1.2], rowH: 0.31, col0: true, boldCol0: true, align: ["left", "left", "center"] });
    y = h2(s, "2.", "점검 범위", y);
    y = table(s, [
      ["분야", "설비 수", "대표 설비 (예시)"],
      ["통신설비", "8종", "구내 통신선로 · 단자함 · 통신랙(MDF/IDF) · 광 · 이동통신 중계"],
      ["방송설비", "1종", "방송 공동수신설비 (안테나 · 증폭기 · 분배기)"],
      ["정보설비", "23종", "CCTV · 출입통제 · 주차관제 · 전관방송 · 무선 AP · 홈네트워크 등"],
      ["기타", "2종", "접지설비 · 통신용 전원설비"],
      [{ text: "합계", o: { bold: true } }, { text: "34종", o: { bold: true, color: C.orange, align: "center" } }, "표준화된 점검항목 (1회 875개)"],
    ], y, { colW: [1.2, 0.9, CW - 2.1], rowH: 0.31, col0: true, boldCol0: true, align: ["left", "center", "left"], hl: [5] });
    note(s, "※ 분야별 설비 수는 kt MOS북부 점검앱 표준 항목 기준 · 대표 설비는 건물 현황에 따라 달라질 수 있습니다.", y - 0.08);
  }

  // ================= 06 Ⅲ-2 현장 진단 · 2D 도면
  {
    const s = page("Ⅲ. 수행 방안");
    let y = 1.0;
    y = h2(s, "3.", "현장 진단 및 점검계획 수립", y);
    y = para(s, "도면과 현장을 대조하여 설비의 종류 · 수량 · 위치를 확인하고, 점검 범위와 일정을 수립합니다.", y, 1.3);
    const st = [["LuFileSearch", "도면 검토", "기존 도면 · 자료 확인"], ["LuMapPin", "현장 확인", "도면과 현장 대조"], ["LuListChecks", "설비 현황 정리", "종류 · 수량 · 위치"], ["LuCalendarCheck", "점검계획 수립", "범위 · 일정 · 인력"]];
    const sw = (CW - 3 * 0.25) / 4;
    for (let i = 0; i < 4; i++) {
      const x = M + i * (sw + 0.25);
      rect(s, x, y, sw, 1.05, i === 3 ? C.navy : C.light);
      await ic(s, st[i][0], x + 0.15, y + 0.15, 0.32, i === 3 ? C.white : C.orange);
      t(s, "STEP " + (i + 1), x + sw - 0.85, y + 0.15, 0.7, 0.25, { fontSize: 8, bold: true, color: i === 3 ? C.sub : C.lgray, align: "right", valign: "middle" });
      t(s, st[i][1], x + 0.15, y + 0.52, sw - 0.3, 0.25, { fontSize: 10.5, bold: true, color: i === 3 ? C.white : C.navy, valign: "middle" });
      t(s, st[i][2], x + 0.15, y + 0.76, sw - 0.3, 0.22, { fontSize: 8.5, color: i === 3 ? C.sub : C.gray, valign: "middle" });
      if (i < 3) t(s, "›", x + sw, y + 0.3, 0.25, 0.45, { fontSize: 18, bold: true, color: C.orange, align: "center", valign: "middle" });
    }
    y += 1.25;
    y = table(s, [["현장 확인 항목", "확인 내용"], ["설비 종류", "34종 기준 설비 분류 및 누락 여부"], ["수량 · 설치 위치", "층별 · 실별 수량, 설치 위치"], ["배선 · 연결 관계", "통신랙 · 단자함 간 연결 경로"], ["설치 환경 · 접근성", "온습도 · 조명 · 점검 동선"]], y, { colW: [1.8, CW - 1.8], rowH: 0.3, col0: true, boldCol0: true });
    y += 0.05;
    y = h2(s, "4.", "현장조사 및 설비 도면 구축 (2D)", y);
    y = para(s, "현장조사로 설비 현황을 정확히 파악해 평면도와 설비대장을 만들고, 관리의 기준 자료로 제공합니다.", y, 1.3);
    const pw = CW * 0.58, ph = pw / (2295 / 1500);
    photo(s, "r_plan", M, y, pw, ph);
    cap(s, "정보통신설비 2D 평면도 (예시)", M, y + ph + 0.03, pw);
    const tx = M + pw + 0.2, tw = CW - pw - 0.2;
    t(s, "설비대장 (예시)", tx, y, tw, 0.26, { fontSize: 10, bold: true, color: C.navy, valign: "middle" });
    table(s, [["설비명", "위치", "수량"], ["통신랙(MDF)", "3F MDF실", "2"], ["서버랙", "3F 서버실", "4"], ["CCTV", "3F 복도", "12"], ["스피커", "각 층 공용부", "18"], ["무선 AP", "사무공간", "9"]], y + 0.32, { x: tx, w: tw, colW: [1.0, tw - 1.5, 0.5], rowH: 0.28, fs: 8.5, align: ["left", "left", "center"] });
    y += ph + 0.38;
    bullets(s, ["설비 위치 파악 — 도면에서 설비 위치를 바로 확인", "연결 관계 확인 — 배선 · 연결 경로를 도면에 표기", "관리자료 확보 — 설비대장을 점검 이력과 연계"], y, { lh: 0.26, fs: 9.5 });
    note(s, "※ 도면 · 대장은 예시이며 실제 건물 기준으로 작성합니다.", H - 1.0);
  }

  // ================= 07 Ⅲ-3 측정 · 판정
  {
    const s = page("Ⅲ. 수행 방안");
    let y = 1.0;
    y = h2(s, "5.", "현장 점검과 판정", y);
    y = para(s, "주요 설비를 전문 계측장비로 측정하고, 기준값과 비교해 적합 여부를 판정합니다. 판정 결과는 현장에서 바로 점검앱에 기록됩니다.", y, 2);
    const jd = [["j1", "접지저항 측정"], ["j2", "광 수신 레벨 측정"], ["j3", "방송 공동수신 측정"]];
    const jw = (CW - 0.3) / 3;
    for (let i = 0; i < 3; i++) {
      const x = M + i * (jw + 0.15);
      photo(s, jd[i][0], x, y, jw, 1.25);
      cap(s, jd[i][1], x, y + 1.28, jw);
    }
    y += 1.65;
    y = table(s, [
      ["측정 항목", "목적", "판정 기준", "측정값(예시)", "판정"],
      ["접지저항", "접지설비 유효성 · 안전성", "≤ 10 Ω", "2.7 Ω", ok("적합")],
      ["광 수신 레벨", "광통신 신호 세기 · 품질", "-10 ~ -3 dBm", "-6.8 dBm", ok("적합")],
      ["방송 공동수신", "TV 방송 신호 수신 레벨", "57 ~ 80 dBμV", "72.5 dBμV", ok("적합")],
    ], y, { colW: [1.25, 2.05, 1.3, 1.25, CW - 5.85], rowH: 0.34, col0: true, boldCol0: true, align: ["left", "left", "center", "center", "center"] });
    y = note(s, "※ 판정 기준은 설비 · 규격별 적용 기준에 따르며, 측정값은 예시입니다.", y - 0.08) + 0.05;
    y = h2(s, "6.", "정밀 계측 사례 — 접지저항", y);
    const pw = 2.6;
    photo(s, "meter_pro", M, y, pw, 1.75);
    cap(s, "정밀 계측 장비 (보유 장비)", M, y + 1.78, pw);
    const tx = M + pw + 0.2, tw = CW - pw - 0.2;
    table(s, [["구분", "내용"], ["측정 장비", "접지저항계 (정밀 계측)"], ["측정 위치", "본관 접지단자 (PE)"], ["측정 방법", "3극법 (보조접지봉 사용)"], ["판정 기준", "10 Ω 이하"], ["실측 결과", { text: "2.7 Ω  →  적합", o: { bold: true, color: C.green } }]], y, { x: tx, w: tw, colW: [1.1, tw - 1.1], rowH: 0.32, col0: true, boldCol0: true });
    y += 2.15;
    y = h2(s, "7.", "보유 계측장비 (12종)", y - 0.05);
    table(s, [["분야", "수량", "측정 대상", "관리"], ["전원", "4종", "접지저항 · 절연저항 · 전압 · 전류", "연 1회 교정"], ["광", "4종", "광 수신 레벨 · 광 손실", "연 1회 교정"], ["전파", "2종", "전계강도 · 전파 환경", "연 1회 교정"], ["통신 · 방송", "2종", "케이블 상태 · 방송신호 레벨", "예비품 보유"]], y, { colW: [1.2, 0.8, CW - 3.3, 1.3], rowH: 0.3, col0: true, boldCol0: true, align: ["left", "center", "left", "center"] });
    note(s, "※ 측정 사례 수치는 예시 · 장비 수량은 보유 현황 기준 · 세부 모델은 제출 시점 기준으로 확인", H - 1.0);
  }

  // ================= 08 Ⅲ-4 예방점검 · 디지털 기록
  {
    const s = page("Ⅲ. 수행 방안");
    let y = 1.0;
    y = h2(s, "8.", "자체 예방점검 (58항목)", y);
    y = para(s, "법정 점검을 넘어 열화상 · 소음 · 환경 점검으로 이상 징후를 미리 발견해 장애와 운영 중단을 예방합니다. 58항목은 성능점검 367항목에 포함되어 추가 부담 없이 수행됩니다.", y, 2);
    const pw = 2.6;
    photo(s, "thermo_eng", M, y, pw, 1.5);
    cap(s, "열화상 카메라 예방점검", M, y + 1.53, pw);
    const tx = M + pw + 0.2, tw = CW - pw - 0.2;
    table(s, [["점검 분야", "항목", "주요 내용"], ["이상 발열", "26", "분전반 · 접속부 · 랙 내부 온도"], ["이상 소음", "26", "팬 · 전원장치 · 냉각 이상음"], ["설치 환경", "3", "온습도 · 먼지 · 누수"], ["조명", "3", "설비실 조도"], [{ text: "합계", o: { bold: true } }, { text: "58", o: { bold: true, color: C.orange, align: "center" } }, "성능점검 367항목에 포함"]], y, { x: tx, w: tw, colW: [1.1, 0.6, tw - 1.7], rowH: 0.29, col0: true, boldCol0: true, align: ["left", "center", "left"], hl: [5] });
    y += 1.95;
    const ef = [["설비 이상 조기 발견", "선제 조치로 고장 전 대응"], ["장애 리스크 감소", "서비스 중단 시간 최소화"], ["수명 연장 · 비용 절감", "부품 교체 주기 최적화"]];
    const ewd = (CW - 0.3) / 3;
    ef.forEach(([a, b], i) => box(s, a, b, M + i * (ewd + 0.15), y, ewd, 0.72));
    y += 0.95;
    y = h2(s, "9.", "디지털 현장기록", y);
    y = para(s, "점검 결과를 모바일 점검앱에 실시간 기록하여 측정값, 판정, 사진 등 객관적인 증거를 남깁니다. 휴대폰 · 태블릿 · PC 어디서나 조회할 수 있습니다.", y, 2);
    const aw = CW * 0.56, ah = aw / (1800 / 1070);
    photo(s, "r_app", M, y, aw, ah);
    cap(s, "kt MOS북부 정보통신설비 점검 시스템 (실제 화면)", M, y + ah + 0.03, aw);
    const bx = M + aw + 0.2, bw = CW - aw - 0.2;
    table(s, [["기록 항목", "내용"], ["측정값", "예: 2.7 Ω"], ["판정 결과", "적합 / 부적합"], ["현장 사진", "설비 · 측정 위치"], ["점검 이력", "일시 · 담당자"]], y, { x: bx, w: bw, colW: [1.0, bw - 1.0], rowH: 0.3, fs: 9, col0: true, boldCol0: true });
    bullets(s, ["현장 즉시 입력", "위치 · 사진 저장", "기록 자동 누적"], y + 1.65, { x: bx, w: bw, lh: 0.24, fs: 9.5 });
  }

  // ================= 09 Ⅳ 결과 리뷰 · 분석
  {
    const s = page("Ⅳ. 결과 관리");
    let y = h1(s, "Ⅳ", "결과 관리", "RESULT MANAGEMENT", 1.0);
    y = h2(s, "1.", "결과 리뷰", y);
    y = para(s, "결과를 전달하는 데 그치지 않고, 측정 결과를 화면으로 함께 확인하며 보완 필요 여부와 관리 방향을 고객과 검토합니다.", y, 2);
    const rw = CW * 0.5, rh = rw / (1800 / 1125);
    photo(s, "r_dash", M, y, rw, rh);
    cap(s, "실제 점검 시스템 결과 화면", M, y + rh + 0.03, rw);
    const kx = M + rw + 0.2, kw = (CW - rw - 0.2 - 0.12) / 2;
    const kk = [["315건", "장비 측정"], ["98.3%", "점검 항목 통과율"], ["11건", "보완 필요"], ["34종", "점검 설비"]];
    kk.forEach(([a, b], i) => {
      const x = kx + (i % 2) * (kw + 0.12), yy = y + Math.floor(i / 2) * (rh / 2 + 0.02);
      rect(s, x, yy, kw, rh / 2 - 0.06, i === 1 ? C.orange : C.light);
      t(s, a, x, yy + 0.1, kw, 0.45, { fontSize: 20, bold: true, color: i === 1 ? C.white : C.navy, align: "center", valign: "middle" });
      t(s, b, x, yy + 0.55, kw, 0.25, { fontSize: 9, color: i === 1 ? C.white : C.gray, align: "center", valign: "middle" });
    });
    y += rh + 0.42;
    y = h2(s, "2.", "점검 결과 분석", y);
    y = para(s, "종합평가보고서(건물 1개 동) 실측 결과를 분석해 이상 원인과 개선 우선순위를 제시합니다.", y, 1.3);
    y = table(s, [
      ["구분", "대상", "통과", "보완", "통과율"],
      ["점검 항목", "658개", "647개", "11건", { text: "98.3%", o: { bold: true, color: C.orange, align: "center" } }],
      ["장비 측정", "315건", "306건", "9건", { text: "97.1%", o: { bold: true, color: C.orange, align: "center" } }],
    ], y, { colW: [1.5, 1.3, 1.3, 1.3, CW - 5.4], rowH: 0.32, col0: true, boldCol0: true, align: ["left", "center", "center", "center", "center"] });
    t(s, "보완 필요 11건 우선순위", M, y, CW, 0.26, { fontSize: 10, bold: true, color: C.navy, valign: "middle" });
    y += 0.32;
    table(s, [
      ["순위", "보완 항목", "건수", "긴급도", "조치 방향"],
      ["1", "접지 불량 (전기 안전)", "3", { text: "긴급", o: { bold: true, color: C.red, align: "center" } }, "접지 연결부 정비 후 재측정"],
      ["2", "설비실 조명 어두움", "3", { text: "중요", o: { bold: true, color: C.amber, align: "center" } }, "조명 보강 · 조도 재측정"],
      ["3", "단자함 고정 불량", "3", { text: "중요", o: { bold: true, color: C.amber, align: "center" } }, "고정 보강"],
      ["4", "케이블 수용 공간 부족", "1", { text: "일반", o: { bold: true, color: C.green, align: "center" } }, "배선 정리 · 덕트 확보"],
      ["5", "저장공간 관리 필요", "1", { text: "일반", o: { bold: true, color: C.green, align: "center" } }, "녹화 저장공간 정리"],
    ], y, { colW: [0.6, 2.1, 0.7, 0.9, CW - 4.3], rowH: 0.3, align: ["center", "left", "center", "center", "left"] });
    note(s, "출처: 종합평가보고서(건물 1개 동) 실측 결과 · 조치 방향은 개선 권고안 예시", H - 1.0);
  }

  // ================= 10 Ⅳ-2 개선 제안 · 트윈
  {
    const s = page("Ⅳ. 결과 관리");
    let y = 1.0;
    y = h2(s, "3.", "개선 제안 — 실측 보완 사례", y);
    y = para(s, "측정 데이터로 원인을 찾고, 정비 후 같은 자리에서 재측정해 개선 결과까지 확인합니다.", y, 1.3);
    y = table(s, [
      ["구분", "내용"],
      ["위치 · 설비", "지하 1층 통신실 · 접지설비"],
      ["측정값 / 기준", { text: "11.4 Ω  /  ≤ 10 Ω  →  보완 필요", o: { bold: true, color: C.red } }],
      ["원인 분석", "기준 초과 — 접지 연결부 접촉 불량"],
      ["개선 방안", "접지 연결부 정비 → 같은 자리 재측정"],
      ["결과", { text: "재측정 완료 · 기준 충족", o: { bold: true, color: C.green } }],
    ], y, { colW: [1.6, CW - 1.6], rowH: 0.32, col0: true, boldCol0: true });
    const steps = [["상태 평가", "정상 · 주의 · 불량"], ["개선 우선순위", "긴급 · 단기 · 중장기"], ["개선 권고안", "보수 · 교체 · 보강"], ["후속 관리", "일정 · 비용 · 효과"]];
    const sw = (CW - 3 * 0.12) / 4;
    steps.forEach(([a, b], i) => {
      const x = M + i * (sw + 0.12);
      rect(s, x, y, sw, 0.7, i === 3 ? C.navy : C.light);
      t(s, a, x, y + 0.08, sw, 0.3, { fontSize: 10.5, bold: true, color: i === 3 ? C.white : C.navy, align: "center", valign: "middle" });
      t(s, b, x, y + 0.38, sw, 0.24, { fontSize: 8.5, color: i === 3 ? C.sub : C.gray, align: "center", valign: "middle" });
    });
    y += 0.85;
    y = note(s, "※ 위치 · 수치는 종합평가보고서 실측 사례를 바탕으로 한 예시입니다.", y);
    y += 0.1;
    y = h2(s, "4.", "3D 디지털 트윈 (선택 서비스)", y);
    y = para(s, "구축된 2D 도면과 설비대장을 연계해, 정보통신설비의 위치와 정보를 3D 공간에서 직관적으로 확인합니다.", y, 2);
    const tw = CW, th = 2.6;
    photo(s, "twin", M, y, tw, th);
    cap(s, "3D 디지털 트윈 화면 (예시)", M, y + th + 0.03, tw);
    y += th + 0.35;
    table(s, [["기능", "내용"], ["설비 위치 시각화", "CCTV · 통신랙 · 방송설비 위치를 3D 공간에서 확인"], ["설비 정보 통합 조회", "상세정보 · 점검결과 · 설치현황을 한 화면에서 확인"], ["점검 이력 관리", "점검 일정 · 이력 · 개선 조치 현황을 시각적으로 관리"], ["이상 징후 확인", "설비 이상 및 관리 필요 구간을 빠르게 파악"]], y, { colW: [1.8, CW - 1.8], rowH: 0.3, col0: true, boldCol0: true });
    note(s, "※ 선택 서비스이며 범위 · 비용은 별도 협의합니다.", H - 1.0);
  }

  // ================= 11 Ⅴ 역량 · 다수 사업장
  {
    const s = page("Ⅴ. 수행 역량");
    let y = h1(s, "Ⅴ", "수행 역량", "CAPABILITY", 1.0);
    y = h2(s, "1.", "회사 역량", y);
    y = para(s, "KT 통신망 · 국가 재난안전통신망 · 5G 특화망 운영 경험과 전문 기술인력으로 신뢰할 수 있는 유지관리를 제공합니다.", y, 2);
    const kp = [["995명", "임직원"], ["796명", "기술인력"], ["195명", "특급기술자"], ["BBB+", "신용등급 (NICE디앤비)"]];
    const kw = (CW - 0.45) / 4;
    kp.forEach(([a, b], i) => {
      const x = M + i * (kw + 0.15);
      rect(s, x, y, kw, 0.85, C.white, { line: C.line });
      rect(s, x, y, kw, 0.05, C.orange);
      t(s, a, x, y + 0.1, kw, 0.45, { fontSize: 19, bold: true, color: i === 3 ? C.orange : C.navy, align: "center", valign: "middle" });
      t(s, b, x, y + 0.55, kw, 0.24, { fontSize: 8.5, color: C.gray, align: "center", valign: "middle" });
    });
    y += 1.05;
    y = table(s, [["주요 연혁", "내용"], ["회사 설립 · 출범", "kt MOS북부 출범 · 평창 5G 지원"], ["재난안전통신망", "국가 재난안전통신망 구축 · 운영 참여"], ["전자파 측정 사업", "전자파 측정 · 분석 사업 수행"], ["설비 관리 대행", "건축물 정보통신설비 관리 대행 개시"], ["현재", "전국 50곳 수행 · 노사문화 우수기업"]], y, { colW: [1.8, CW - 1.8], rowH: 0.3, col0: true, boldCol0: true });
    y = note(s, "※ 인원 · 신용등급 · 연혁은 제출 시점 최신 자료로 확인", y - 0.08) + 0.05;
    y = h2(s, "2.", "다수 사업장 통합 운영", y);
    y = para(s, "전국 4개 본부가 권역별로 대응하며, 점검일정 · 이력 · 보고 · 협의를 하나의 체계로 통합 관리합니다.", y, 1.3);
    const mw = 2.3;
    s.addImage({ path: D + "/img/map4.png", x: M, y, w: mw, h: mw * 1.25, sizing: { type: "contain", w: mw, h: mw * 1.25 } });
    const tx = M + mw + 0.2, tw = CW - mw - 0.2;
    table(s, [["본부", "1순위 권역", "2순위 권역"], ["강북본부", "서울 · 경기북부", "충청권"], ["강남본부", "서울 · 경기남부", "충청권"], ["서부본부", "인천 · 경기남부", "전라 · 제주"], ["강원본부", "강원권", "경상권"]], y, { x: tx, w: tw, colW: [1.1, (tw - 1.1) / 2, (tw - 1.1) / 2], rowH: 0.3, col0: true, boldCol0: true, align: ["left", "center", "center"] });
    bullets(s, ["가까운 지역은 상시 관리, 먼 지역은 담당 본부 인력 파견", "점검 일정 · 이력 · 자료 통합 저장", "보고서 자동 생성 · 협의 창구 일원화", "계약 · 청구 관리 연계"], y + 1.65, { x: tx, w: tw, lh: 0.25, fs: 9.5 });
  }

  // ================= 12 레퍼런스
  {
    const s = page("Ⅴ. 수행 역량");
    let y = 1.0;
    y = h2(s, "3.", "주요 수행 레퍼런스", y);
    y = para(s, "의료시설부터 교육기관, 공공기관, 민간기업까지 전국 50곳에서 유지관리 서비스를 수행하고 있습니다.", y, 1.3);
    y = table(s, [
      ["분야", "사업장 수", "주요 고객"],
      ["공공기관", "18곳", "경찰청 · 국립암센터 · 연수구청 · 광명시청 외"],
      ["KT 그룹", "14곳", "KT 분당본사 · KT 판교빌딩 · KT 우면연구센터 외"],
      ["민간기업", "8곳", "셀트리온 · 킨텍스 · 세방 · 아성다이소 · 서초타워 외"],
      ["의료기관", "7곳", "분당서울대학교병원 · 인하대학교병원 · 건양대학교병원 외"],
      ["교육기관", "3곳", "연세대학교 · 인천가톨릭대학교 · 대전가톨릭대학교"],
      [{ text: "합계", o: { bold: true } }, { text: "50곳", o: { bold: true, color: C.orange, align: "center" } }, "같은 고객 반복 계약은 1곳으로 집계"],
    ], y, { colW: [1.3, 1.1, CW - 2.4], rowH: 0.36, col0: true, boldCol0: true, align: ["left", "center", "left"], hl: [6] });
    // bar chart by type
    t(s, "분야별 수행 분포", M, y, CW / 2, 0.28, { fontSize: 10.5, bold: true, color: C.navy, valign: "middle" });
    s.addChart(pres.charts.BAR, [{ name: "사업장", labels: ["공공", "KT", "민간", "병원", "학교"], values: [18, 14, 8, 7, 3] }], {
      x: M, y: y + 0.3, w: CW / 2 - 0.15, h: 2.6, barDir: "bar", chartColors: [C.orange], catAxisLabelFontSize: 9, catAxisLabelFontFace: F, valAxisHidden: true, valGridLine: { style: "none" }, showValue: true, dataLabelFontSize: 9, dataLabelColor: C.ink, catAxisOrientation: "maxMin", barGapWidthPct: 60,
    });
    t(s, "전국 수행 사업장 분포", M + CW / 2 + 0.15, y, CW / 2, 0.28, { fontSize: 10.5, bold: true, color: C.navy, valign: "middle" });
    const mw = CW / 2 - 0.15;
    s.addImage({ path: D + "/img/map50.png", x: M + CW / 2 + 0.15, y: y + 0.3, w: mw, h: 2.6, sizing: { type: "contain", w: mw, h: 2.6 } });
    y += 3.1;
    const pics = [["hospital", "의료기관"], ["card_bld", "공공 · 업무시설"], ["servers", "통신 · 데이터 시설"]];
    const pw = (CW - 0.3) / 3;
    pics.forEach(([k, c], i) => { photo(s, k, M + i * (pw + 0.15), y, pw, 1.3); cap(s, c, M + i * (pw + 0.15), y + 1.33, pw); });
    note(s, "※ 수행 사업장 50곳 기준 · 제출 전 최신 목록과 대조 · 사진은 시설 유형 예시", H - 1.0);
  }

  // ================= 13 Ⅵ 서비스 구성 · 도입 효과
  {
    const s = page("Ⅵ. 서비스 구성 및 도입");
    let y = h1(s, "Ⅵ", "서비스 구성 및 도입", "SERVICE & ADOPTION", 1.0);
    y = h2(s, "1.", "서비스 구성과 선택 기준", y);
    y = para(s, "건물 규모와 운영 목적에 맞춰 3단계 중 선택할 수 있습니다. 표준관리(Standard)를 권장합니다.", y, 1.3);
    const O = "●", X = "-", S = "선택";
    const c = (v) => ({ text: v, o: { align: "center", color: v === O ? C.orange : C.lgray, bold: v === O } });
    y = table(s, [
      ["제공 항목", "기본관리\nEssential", { text: "표준관리 (추천)\nStandard", o: { fill: { color: C.orange } } }, "통합관리\nPremium"],
      ["유지보수 · 관리점검 (연 2회)", c(O), c(O), c(O)],
      ["점검 결과 리포트", c(O), c(O), c(O)],
      ["성능점검 (연 1회)", c(X), c(O), c(O)],
      ["측정 · 기록 데이터 관리", c(X), c(O), c(O)],
      ["종합평가보고서", c(X), c(O), c(O)],
      ["정기점검 데이터 분석", c(X), c(X), c(O)],
      ["개선 · 보수 컨설팅", c(X), c(X), c(O)],
      ["관리자 선임 대행 (해당 시)", c(X), c(X), c(O)],
      ["2D 도면 · 3D 트윈", c(X), c(X), c(S)],
      ["권장 대상", { text: "법정 점검 중심", o: { align: "center", fontSize: 8.5 } }, { text: "점검 + 데이터 관리", o: { align: "center", fontSize: 8.5, bold: true } }, { text: "생애주기 종합 관리", o: { align: "center", fontSize: 8.5 } }],
    ], y, { colW: [2.6, (CW - 2.6) / 3, (CW - 2.6) / 3, (CW - 2.6) / 3], rowH: 0.3, col0: true, boldCol0: true });
    y = note(s, "※ 세부 범위 · 조건은 현장 확인 후 협의하며, 성능점검만 별도 계약도 가능합니다.", y - 0.08) + 0.05;
    y = h2(s, "2.", "도입 효과", y);
    const ef = [["LuShieldCheck", "안전한 시설 운영", "설비 이상 조기 발견 · 사고 위험 최소화"], ["LuTrendingUp", "운영 효율성 향상", "체계적인 점검 · 관리로 운영 리스크 감소"], ["LuBuilding2", "자산 가치 유지", "설비 성능 유지 · 장기적 자산관리 지원"], ["LuLeaf", "지속 가능한 관리", "예방 중심 유지관리 · 설비 수명 연장"]];
    const ew = (CW - 0.15) / 2;
    for (let i = 0; i < 4; i++) {
      const x = M + (i % 2) * (ew + 0.15), yy = y + Math.floor(i / 2) * 0.8;
      rect(s, x, yy, ew, 0.7, C.light);
      await ic(s, ef[i][0], x + 0.15, yy + 0.17, 0.36, C.orange);
      t(s, ef[i][1], x + 0.65, yy + 0.08, ew - 0.75, 0.3, { fontSize: 10.5, bold: true, color: C.navy, valign: "middle" });
      t(s, ef[i][2], x + 0.65, yy + 0.37, ew - 0.75, 0.25, { fontSize: 8.5, color: C.gray, valign: "middle" });
    }
    y += 1.7;
    table(s, [["근거 지표", "수치", "의미"], ["점검 항목 기준 통과", "98.3%", "658개 중 647개 통과"], ["숨은 보완 사항 발견", "11건", "원인별 정리 · 우선 조치"], ["전국 수행 사업장", "50곳", "4개 본부 대응"]], y, { colW: [2.2, 1.2, CW - 3.4], rowH: 0.3, col0: true, boldCol0: true, align: ["left", "center", "left"] });
  }

  // ================= 14 도입 절차 · 일정
  {
    const s = page("Ⅵ. 서비스 구성 및 도입");
    let y = 1.0;
    y = h2(s, "3.", "서비스 도입 절차", y);
    const ps = [["LuMessagesSquare", "상담 · 요구 파악", "건물 현황 · 요구사항 확인"], ["LuSearch", "현장조사 · 범위 확정", "설비 조사 · 범위 · 일정 협의"], ["LuFileText", "제안 · 견적", "점검 기준 · 운영 방안 반영"], ["LuHandshake", "계약 체결", "범위 · 일정 · 조건 합의"], ["LuSettings", "서비스 수행", "정기 점검 · 보고 · 개선 관리"]];
    const pw = CW / 5;
    for (let i = 0; i < 5; i++) {
      const x = M + i * pw;
      s.addShape(pres.shapes.OVAL, { x: x + pw / 2 - 0.36, y: y + 0.05, w: 0.72, h: 0.72, fill: { color: i === 4 ? C.orange : C.navy }, line: { type: "none" } });
      await ic(s, ps[i][0], x + pw / 2 - 0.18, y + 0.23, 0.36, C.white);
      if (i < 4) t(s, "›", x + pw - 0.15, y + 0.15, 0.3, 0.5, { fontSize: 20, bold: true, color: C.orange, align: "center", valign: "middle" });
      t(s, String(i + 1).padStart(2, "0"), x, y + 0.85, pw, 0.22, { fontSize: 8.5, bold: true, color: C.orange, align: "center", valign: "middle" });
      t(s, ps[i][1], x, y + 1.06, pw, 0.28, { fontSize: 9.5, bold: true, color: C.navy, align: "center", valign: "middle" });
      t(s, ps[i][2], x + 0.05, y + 1.34, pw - 0.1, 0.4, { fontSize: 8, color: C.gray, align: "center", valign: "top" });
    }
    y += 1.95;
    y = h2(s, "4.", "연간 운영 일정 (예시)", y);
    y = para(s, "계약일로부터 1년간 아래 일정으로 운영하며, 세부 일정은 고객과 협의해 확정합니다.", y, 1.3);
    const months = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
    const mk = (on, col) => months.map((m, i) => ({ text: on.includes(i + 1) ? "■" : "", o: { align: "center", color: col, fontSize: 11 } }));
    const rowsG = [
      ["구분 \\ 월", ...months.map((m) => m)],
      ["현장조사 · 도면 구축", ...mk([1], C.navy2)],
      ["유지보수 · 관리점검", ...mk([3, 9], C.orange)],
      ["성능점검", ...mk([6], C.orange)],
      ["자체 예방점검", ...mk([3, 6, 9], C.navy2)],
      ["결과 리뷰 · 리포트", ...mk([4, 7, 10], C.navy2)],
      ["종합평가보고서", ...mk([12], C.orange)],
    ];
    const lw = 1.9, mw = (CW - lw) / 12;
    y = table(s, rowsG, y, { colW: [lw, ...months.map(() => mw)], rowH: 0.34, fs: 9, col0: true, boldCol0: true });
    y = note(s, "※ 월은 계약 시작월 기준 상대 월 · 점검 월은 예시이며 건물 운영 일정에 맞춰 조정", y - 0.08) + 0.05;
    y = h2(s, "5.", "운영 조건", y);
    table(s, [["항목", "내용"], ["운영 기간", "계약일로부터 1년 (갱신 협의)"], ["점검 주기", "유지보수 · 관리점검 연 2회 · 성능점검 연 1회"], ["별도 계약", "성능점검만 단독 계약 가능"], ["보고 체계", "점검 후 결과 리포트 · 연말 종합평가보고서 제출"], ["협의 창구", "전담 담당자 지정 · 일정 · 보고 · 협의 일원화"]], y, { colW: [1.6, CW - 1.6], rowH: 0.32, col0: true, boldCol0: true });
  }

  // ================= 15 BACK COVER
  {
    const s = pres.addSlide(); PN++;
    s.background = { color: C.navy };
    photo(s, "hv_sunset", 0, 0, W, 5.8);
    rect(s, 0, 0, W, 5.8, C.navy, { tr: 30 });
    t(s, "맺음말", M, 6.3, CW, 0.3, { fontSize: 11, bold: true, color: C.orange, valign: "middle" });
    t(s, "건축물 정보통신설비 유지관리,\nkt MOS북부와 함께 하십시오.", M, 6.65, CW, 1.2, { fontSize: 24, bold: true, color: C.white, lineSpacingMultiple: 1.2 });
    t(s, "풍부한 현장 경험과 전문 기술력으로 고객의 건물 운영을 더욱 안전하고, 효율적이며, 지속 가능하게 지원합니다.", M, 7.95, CW, 0.6, { fontSize: 11, color: C.sub, lineSpacingMultiple: 1.3 });
    hline(s, M, 8.85, CW, "3A4A66", 1);
    t(s, "문의 및 상담", M, 9.0, 3, 0.3, { fontSize: 11, bold: true, color: C.white, valign: "middle" });
    const ct = [["대표번호", "[대표번호]"], ["이 메 일", "[이메일]"], ["담 당 자", "[담당자 / 연락처]"]];
    ct.forEach(([k, v], i) => {
      t(s, k, M, 9.4 + i * 0.36, 1.2, 0.3, { fontSize: 10.5, color: "9AA3B2", valign: "middle" });
      t(s, v, M + 1.2, 9.4 + i * 0.36, 4, 0.3, { fontSize: 11.5, bold: true, color: C.white, valign: "middle" });
    });
    s.addImage({ path: LOGO_W, x: W - M - 1.7, y: 10.2, w: 1.7, h: 0.385 });
    rect(s, 0, H - 0.3, W, 0.3, C.orange);
  }

  await pres.writeFile({ fileName: process.argv[2] });
  console.log("done", PN);
})();
