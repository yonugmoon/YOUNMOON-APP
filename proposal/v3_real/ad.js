// 엘리베이터 모니터 광고 (세로형 9:16 / 가로형 16:9) — 4컷 15초 구성
const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const lu = require("react-icons/lu");

const ORI = process.env.ORI || "V";
const V = ORI === "V";
const W = V ? 5.625 : 10, H = V ? 10 : 5.625;
const pres = new pptxgen();
pres.defineLayout({ name: "AD", width: W, height: H });
pres.layout = "AD";
pres.title = "kt MOS북부 정보통신설비 유지관리 엘리베이터 광고 (" + (V ? "세로형" : "가로형") + ")";
const F = "맑은 고딕";
const C = { navy: "1B2B45", navy2: "22324E", orange: "F26B1F", cream: "F7F3EE", white: "FFFFFF", ink: "1E2633", gray: "5E6673", lgray: "8C939E", line: "DCE1E7", peach: "FFE3CF" };
const D = __dirname;
const IMG = (k) => D + "/img/" + k + ".jpg";
const AD = (k) => D + "/ad_img/" + k + ".jpg";
const LOGO_W = D + "/img/logo_w.png", LOGO_N = D + "/img/logo_n.png";
const LU = (n, f = "LuCircleCheck") => (lu[n] ? n : f);

const cache = {};
async function icon(name, color) {
  const k = name + color; if (cache[k]) return cache[k];
  const svg = RDS.renderToStaticMarkup(React.createElement(lu[LU(name)], { color: "#" + color, size: 256, strokeWidth: 1.8 }));
  const buf = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
  return (cache[k] = "image/png;base64," + buf.toString("base64"));
}
async function ic(s, n, x, y, d, c) { s.addImage({ data: await icon(n, c), x, y, w: d, h: d }); }
function t(s, text, x, y, w, h, o = {}) { s.addText(text, { x, y, w, h, fontFace: F, fontSize: 14, color: C.ink, margin: 0, valign: "top", ...o }); }
function rect(s, x, y, w, h, fill, o = {}) {
  s.addShape(o.round ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE, { x, y, w, h, rectRadius: o.round || 0, fill: { color: fill, transparency: o.tr || 0 }, line: o.line ? { color: o.line, width: o.lw || 1, dashType: o.dash || "solid" } : { type: "none" }, shadow: o.shadow ? { type: "outer", color: "000000", opacity: 0.18, blur: 10, offset: 3, angle: 90 } : undefined });
}
function pill(s, text, x, y, w, h, fill, color, size) { rect(s, x, y, w, h, fill, { round: h / 2 }); t(s, text, x, y, w, h, { fontSize: size, bold: true, color, align: "center", valign: "middle" }); }
const img = (s, path, x, y, w, h) => s.addImage({ path, x, y, w, h });
const logo = (s, dark, x, y, w = 1.35, bg) => { if (bg) rect(s, x - 0.15, y - 0.1, w + 0.3, w * 0.226 + 0.2, C.navy, { round: 0.08, tr: 25 }); s.addImage({ path: dark ? LOGO_N : LOGO_W, x, y, w, h: w * 0.226 }); };
// headline with orange runs: parts = [[text, orange?, breakLine?], ...]
const hl = (parts, base) => parts.map(([tx, o, br]) => ({ text: tx, options: { color: o ? C.orange : base, breakLine: !!br } }));
function qrBox(s, x, y, d, dark) {
  rect(s, x, y, d, d, C.white, { line: dark ? C.lgray : "C9CFD8", lw: 1.25, dash: "dash" });
  t(s, [{ text: "QR", options: { fontSize: d * 16, bold: true, color: C.navy, breakLine: true } }, { text: "코드 삽입", options: { fontSize: 8, color: C.gray } }], x, y, d, d, { align: "center", valign: "middle" });
}

(async () => {
  let s;
  // ================= CUT 1 : HOOK =================
  s = pres.addSlide(); s.background = { color: C.navy };
  if (V) {
    img(s, AD("a1v"), 0, 0, W, 6.77);
    logo(s, false, 0.4, 0.4, 1.35, 1);
    pill(s, "건축물 정보통신설비 유지관리", 0.4, 3.75, 2.75, 0.42, C.orange, C.white, 12);
    t(s, hl([["우리 건물 통신설비,", 0, 1], ["마지막 점검은", 0, 1], ["언제였나요?", 1]], C.white), 0.4, 4.3, 4.9, 2.2, { fontSize: 36, bold: true, lineSpacingMultiple: 1.05 });
    rect(s, 0.4, 6.95, 4.825, 2.45, C.white, { round: 0.12, shadow: 1 });
    t(s, hl([["보이지 않는 곳에서 ", 0], ["건물을 움직이는 설비", 1]], C.ink), 0.65, 7.15, 4.4, 0.4, { fontSize: 15, bold: true });
    const it = [["LuCctv", "CCTV"], ["LuServer", "통신 · 네트워크"], ["LuRadioTower", "방송 · 공청"]];
    for (let i = 0; i < 3; i++) {
      const x = 0.62 + i * 1.53;
      rect(s, x, 7.75, 1.4, 1.4, "F4F1EC", { round: 0.1 });
      await ic(s, it[i][0], x + 0.45, 7.9, 0.5, C.orange);
      t(s, it[i][1], x, 8.55, 1.4, 0.4, { fontSize: 11.5, bold: true, align: "center", valign: "middle" });
    }
    t(s, "고장 나기 전에, 기준대로 점검하고 계신가요?", 0, 9.5, W, 0.35, { fontSize: 11.5, color: "C9D2E0", align: "center", valign: "middle" });
  } else {
    img(s, AD("a1h"), W - 5.625, 0, 5.625, H);
    logo(s, false, 0.45, 0.4);
    pill(s, "건축물 정보통신설비 유지관리", 0.45, 1.2, 2.75, 0.42, C.orange, C.white, 12);
    t(s, hl([["우리 건물 통신설비,", 0, 1], ["마지막 점검은", 0, 1], ["언제였나요?", 1]], C.white), 0.45, 1.8, 4.6, 1.9, { fontSize: 31, bold: true, lineSpacingMultiple: 1.05 });
    t(s, "보이지 않는 곳에서 건물을 움직이는 설비,\n고장 나기 전에 기준대로 점검하고 계신가요?", 0.45, 3.72, 4.3, 0.6, { fontSize: 12, color: "C9D2E0", lineSpacingMultiple: 1.2 });
    const it = [["LuCctv", "CCTV"], ["LuServer", "네트워크"], ["LuRadioTower", "방송 · 공청"]];
    for (let i = 0; i < 3; i++) {
      const x = 0.45 + i * 1.65;
      rect(s, x, 4.3, 1.52, 0.85, C.white, { round: 0.1, tr: 88, line: "3A4A66" });
      await ic(s, it[i][0], x + 0.15, 4.5, 0.42, C.orange);
      t(s, it[i][1], x + 0.62, 4.3, 0.88, 0.85, { fontSize: 11, bold: true, color: C.white, valign: "middle" });
    }
  }

  // ================= CUT 2 : NUMBERS =================
  s = pres.addSlide(); s.background = { color: C.cream };
  const st = [["1,383", "항목", "연간 점검 항목", "유지보수·관리 508 × 연 2회 + 성능점검 367"], ["34", "종", "정보통신설비 표준 점검", "통신 · 방송 · 정보 · 기타"], ["12", "종", "계측장비 직접 보유", "연 1회 교정 · 예비품 보유"]];
  if (V) {
    img(s, AD("a2v"), 0, 0, W, 4.17);
    logo(s, false, 0.4, 0.4, 1.35, 1);
    t(s, hl([["기준대로, 빠짐없이.", 0, 1], ["데이터로 증명", 1], ["합니다.", 0]], C.ink), 0.4, 3.75, 4.9, 1.3, { fontSize: 30, bold: true, lineSpacingMultiple: 1.05 });
    for (let i = 0; i < 3; i++) {
      const y = 5.3 + i * 1.32;
      rect(s, 0.4, y, 4.825, 1.18, C.white, { round: 0.1, shadow: 1 });
      rect(s, 0.4, y, 0.1, 1.18, C.orange);
      t(s, [{ text: st[i][0], options: { fontSize: 36, bold: true, color: C.orange } }, { text: " " + st[i][1], options: { fontSize: 15, bold: true, color: C.orange } }], 0.7, y, 2.2, 1.18, { valign: "middle" });
      t(s, [{ text: st[i][2], options: { fontSize: 14, bold: true, breakLine: true } }, { text: st[i][3], options: { fontSize: 9.5, color: C.gray } }], 2.85, y, 2.3, 1.18, { valign: "middle", lineSpacingMultiple: 1.15 });
    }
    rect(s, 0, 9.35, W, 0.65, C.navy);
    t(s, "법정 점검 기준 · 전문 계측장비 · 현장 전담 엔지니어", 0, 9.35, W, 0.65, { fontSize: 12, bold: true, color: C.white, align: "center", valign: "middle" });
  } else {
    img(s, AD("a2h"), 0, 0, 3.96, H);
    logo(s, false, 0.4, 0.4, 1.35, 1);
    t(s, hl([["기준대로, 빠짐없이. ", 0, 1], ["데이터로 증명", 1], ["합니다.", 0]], C.ink), 4.2, 0.45, 5.5, 1.3, { fontSize: 28, bold: true, lineSpacingMultiple: 1.05 });
    for (let i = 0; i < 3; i++) {
      const x = 4.2 + i * 1.88;
      rect(s, x, 2.0, 1.76, 2.55, C.white, { round: 0.1, shadow: 1 });
      rect(s, x, 2.0, 1.76, 0.08, C.orange);
      t(s, [{ text: st[i][0], options: { fontSize: i ? 38 : 32, bold: true, color: C.orange } }, { text: " " + st[i][1], options: { fontSize: 13, bold: true, color: C.orange } }], x + 0.15, 2.2, 1.55, 0.95, { valign: "middle" });
      t(s, st[i][2], x + 0.15, 3.2, 1.5, 0.6, { fontSize: 13, bold: true, valign: "top" });
      t(s, st[i][3], x + 0.15, 3.82, 1.5, 0.6, { fontSize: 9, color: C.gray, lineSpacingMultiple: 1.15 });
    }
    rect(s, 3.96, 4.95, W - 3.96, 0.675, C.navy);
    t(s, "법정 점검 기준 · 전문 계측장비 · 현장 전담 엔지니어", 3.96, 4.95, W - 3.96, 0.675, { fontSize: 12.5, bold: true, color: C.white, align: "center", valign: "middle" });
  }

  // ================= CUT 3 : DIGITAL =================
  s = pres.addSlide(); s.background = { color: C.navy };
  const steps = ["점검", "기록", "결과서", "도면", "이력"];
  const pa = 2295 / 1500, aa = 1317 / 783;
  if (V) {
    logo(s, false, 0.4, 0.4);
    t(s, hl([["점검부터 기록 · 결과서 ·", 0, 1], ["도면 · 이력", 1], ["까지 한 번에", 0]], C.white), 0.4, 0.95, 4.9, 1.25, { fontSize: 27, bold: true, lineSpacingMultiple: 1.05 });
    rect(s, 0.4, 2.4, 4.825, 4.825 / aa + 0.5, C.white, { round: 0.1 });
    t(s, "현장 점검앱 · 실시간 기록", 0.6, 2.47, 4, 0.36, { fontSize: 11.5, bold: true, color: C.navy, valign: "middle" });
    img(s, IMG("r_app"), 0.5, 2.85, 4.625, 4.625 / aa);
    const py = 2.4 + 4.825 / aa + 0.65;
    img(s, IMG("r_plan"), 0.4, py, 4.825, 4.825 / pa);
    rect(s, 0.4, py, 4.825, 4.825 / pa, "000000", { tr: 100, line: "3A4A66" });
    pill(s, "2D 설비 도면 구축", 0.55, py + 0.12, 1.75, 0.34, C.orange, C.white, 10.5);
    const cy = py + 4.825 / pa + 0.22;
    for (let i = 0; i < 5; i++) {
      const x = 0.4 + i * 0.985;
      rect(s, x, cy, 0.88, 0.42, i === 4 ? C.orange : C.navy2, { round: 0.21, line: i === 4 ? undefined : "3A4A66" });
      t(s, steps[i], x, cy, 0.88, 0.42, { fontSize: 11, bold: true, color: C.white, align: "center", valign: "middle" });
    }
  } else {
    logo(s, false, 0.4, 0.35);
    t(s, hl([["점검부터 기록 · 결과서 · ", 0], ["도면 · 이력", 1], ["까지 한 번에", 0]], C.white), 0.4, 0.75, 9.2, 0.6, { fontSize: 26, bold: true });
    const aw = 4.2, ah = aw / aa;
    rect(s, 0.4, 1.55, aw + 0.2, ah + 0.5, C.white, { round: 0.1 });
    t(s, "현장 점검앱 · 실시간 기록", 0.55, 1.6, 4, 0.36, { fontSize: 11, bold: true, color: C.navy, valign: "middle" });
    img(s, IMG("r_app"), 0.5, 1.95, aw, ah);
    const ph = ah + 0.5, pw = ph * pa;
    img(s, IMG("r_plan"), 9.6 - pw, 1.55, pw, ph);
    rect(s, 9.6 - pw, 1.55, pw, ph, "000000", { tr: 100, line: "3A4A66" });
    pill(s, "2D 설비 도면 구축", 9.6 - pw + 0.12, 1.65, 1.7, 0.32, C.orange, C.white, 10);
    for (let i = 0; i < 5; i++) {
      const x = 0.4 + i * 1.86;
      rect(s, x, 4.75, 1.72, 0.48, i === 4 ? C.orange : C.navy2, { round: 0.24, line: i === 4 ? undefined : "3A4A66" });
      t(s, steps[i], x, 4.75, 1.72, 0.48, { fontSize: 12, bold: true, color: C.white, align: "center", valign: "middle" });
      if (i < 4) t(s, "›", x + 1.72, 4.75, 0.14, 0.48, { fontSize: 14, bold: true, color: C.orange, align: "center", valign: "middle" });
    }
  }

  // ================= CUT 4 : CTA =================
  s = pres.addSlide(); s.background = { color: C.orange };
  const chk = ["현장 전담 엔지니어", "전문 계측장비 실측", "디지털 결과서 제공"];
  if (V) {
    img(s, AD("a4v"), 0, 0, W, 5.21);
    logo(s, false, 0.4, 0.4, 1.35, 1);
    t(s, hl([["건축물 정보통신설비 유지관리,", 0, 1], ["kt MOS북부", 0], ["와 함께하세요.", 0]], C.white), 0.4, 4.55, 4.9, 1.3, { fontSize: 25, bold: true, lineSpacingMultiple: 1.1 });
    rect(s, 0.4, 6.1, 4.825, 3.3, C.white, { round: 0.12, shadow: 1 });
    qrBox(s, 0.65, 6.4, 1.55, false);
    t(s, "상담 · 견적 문의", 2.45, 6.4, 2.6, 0.35, { fontSize: 13, bold: true, color: C.gray, valign: "middle" });
    t(s, "[대표번호]", 2.45, 6.78, 2.7, 0.6, { fontSize: 24, bold: true, color: C.navy, valign: "middle" });
    t(s, "[홈페이지 · 이메일]", 2.45, 7.4, 2.7, 0.35, { fontSize: 11, color: C.gray, valign: "middle" });
    for (let i = 0; i < 3; i++) {
      const y = 8.2 + i * 0.35;
      await ic(s, "LuCircleCheck", 0.7, y + 0.04, 0.26, C.orange);
      t(s, chk[i], 1.05, y, 3.8, 0.34, { fontSize: 12, bold: true, valign: "middle" });
    }
    t(s, "QR코드를 찍고 상담을 신청하세요", 0, 9.5, W, 0.35, { fontSize: 12, bold: true, color: C.white, align: "center", valign: "middle" });
  } else {
    img(s, AD("a4h"), W - 5.21, 0, 5.21, H);
    logo(s, false, 0.45, 0.4);
    t(s, hl([["건축물 정보통신설비 유지관리,", 0, 1], ["kt MOS북부", 0], ["와 함께하세요.", 0]], C.white), 0.45, 1.05, 5.4, 1.2, { fontSize: 26, bold: true, lineSpacingMultiple: 1.1 });
    rect(s, 0.45, 2.55, 5.2, 2.6, C.white, { round: 0.12, shadow: 1 });
    qrBox(s, 0.7, 2.8, 1.55, false);
    t(s, "상담 · 견적 문의", 2.5, 2.8, 3, 0.35, { fontSize: 12.5, bold: true, color: C.gray, valign: "middle" });
    t(s, "[대표번호]", 2.5, 3.15, 3, 0.55, { fontSize: 23, bold: true, color: C.navy, valign: "middle" });
    t(s, "[홈페이지 · 이메일]", 2.5, 3.72, 3, 0.32, { fontSize: 10.5, color: C.gray, valign: "middle" });
    for (let i = 0; i < 3; i++) {
      const x = 0.7 + i * 1.62;
      await ic(s, "LuCircleCheck", x, 4.58, 0.24, C.orange);
      t(s, chk[i], x + 0.28, 4.5, 1.35, 0.4, { fontSize: 9.5, bold: true, valign: "middle" });
    }
    t(s, "QR코드를 찍고 상담을 신청하세요", 0.45, 5.2, 5.2, 0.32, { fontSize: 11, bold: true, color: C.white, valign: "middle" });
  }

  await pres.writeFile({ fileName: process.argv[2] });
  console.log("done");
})();
