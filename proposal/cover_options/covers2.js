const pptxgen = require("pptxgenjs");
const path = require("path");
const M = (f) => "/tmp/claude-0/s/589433339373/scratchpad/src/un/ppt/media/" + f;
const P = (f) => path.join(__dirname, f);
const pres = new pptxgen(); pres.layout = "LAYOUT_WIDE"; pres.theme = { headFontFace: "맑은 고딕", bodyFontFace: "맑은 고딕" };
const LOGO = M("image-14-2.png"), LOGO_W = M("image-1-3.png");
const T = (s, t, o) => s.addText(t, Object.assign({ isTextBox: true, margin: 0, valign: "top", fontFace: "맑은 고딕" }, o));
const tag = (s, l) => T(s, l, { x: 0.25, y: 0.2, w: 2.6, h: 0.32, fontSize: 11, bold: true, color: "FFFFFF", fill: { color: "E60012" }, align: "center", valign: "middle" });
const bg = (s, f) => s.addImage({ path: P(f), x: 0, y: 0, w: 13.333, h: 7.5 });

// E — 달력 그대로 (그레이 · 미니멀)
let s = pres.addSlide(); bg(s, "ht_gray.jpg");
s.addImage({ path: LOGO_W, x: 0.8, y: 0.75, w: 1.3, h: 0.28 });
T(s, "kt MOS북부\n정보통신설비 유지관리 · 성능점검 제안서", { x: 6.9, y: 6.0, w: 4.3, h: 0.7, fontSize: 14, bold: true, color: "FFFFFF", lineSpacingMultiple: 1.1 });
T(s, "26", { x: 11.15, y: 5.7, w: 1.6, h: 1.1, fontSize: 66, bold: true, color: "FFFFFF", align: "right" });
tag(s, "시안 E · 달력 그대로 (그레이)");

// F — 네이비 + 블루 점 물결 + 큰 제목
s = pres.addSlide(); bg(s, "ht_navy.jpg");
s.addImage({ path: LOGO_W, x: 0.8, y: 0.75, w: 1.3, h: 0.28 });
T(s, "PROPOSAL 2026", { x: 6.75, y: 4.85, w: 6, h: 0.35, fontSize: 13, bold: true, color: "5FA8DC", charSpacing: 3 });
T(s, "건축물 정보통신설비\n유지관리 · 성능점검 제안서", { x: 6.75, y: 5.22, w: 6.2, h: 1.3, fontSize: 30, bold: true, color: "FFFFFF" });
T(s, "법으로 정해진 건물 통신설비 점검, 처음부터 끝까지 맡겠습니다", { x: 6.75, y: 6.62, w: 6.2, h: 0.35, fontSize: 13, color: "C8D2E8" });
tag(s, "시안 F · 네이비 점 물결");

// G — 화이트 + 블루 점 물결
s = pres.addSlide(); bg(s, "ht_white.jpg");
s.addImage({ path: LOGO, x: 0.8, y: 0.75, w: 1.3, h: 0.28 });
T(s, "제안서 · 2026", { x: 6.75, y: 4.85, w: 6, h: 0.35, fontSize: 13, bold: true, color: "E60012", charSpacing: 2 });
T(s, "건축물 정보통신설비\n유지관리 · 성능점검 제안서", { x: 6.75, y: 5.22, w: 6.2, h: 1.3, fontSize: 30, bold: true, color: "152A60" });
s.addShape(pres.shapes.RECTANGLE, { x: 6.75, y: 6.55, w: 0.7, h: 0.05, fill: { color: "E60012" }, line: { color: "E60012" } });
T(s, "법으로 정해진 건물 통신설비 점검, 처음부터 끝까지 맡겠습니다", { x: 6.75, y: 6.7, w: 6.2, h: 0.35, fontSize: 13, color: "5C6170" });
tag(s, "시안 G · 화이트 점 물결");

// H — 그레이 바탕 + 큰 제목 + 26 (달력 + 제안서 절충)
s = pres.addSlide(); bg(s, "ht_gray.jpg");
s.addImage({ path: LOGO_W, x: 0.8, y: 0.75, w: 1.3, h: 0.28 });
T(s, "kt MOS북부 제안서", { x: 6.75, y: 4.6, w: 4.4, h: 0.35, fontSize: 13, bold: true, color: "FFFFFF" });
T(s, "건축물 정보통신설비\n유지관리 · 성능점검", { x: 6.75, y: 5.0, w: 4.5, h: 1.3, fontSize: 28, bold: true, color: "FFFFFF" });
s.addShape(pres.shapes.LINE, { x: 11.2, y: 4.7, w: 0, h: 1.95, line: { color: "FFFFFF", width: 1 } });
T(s, "26", { x: 11.3, y: 5.15, w: 1.5, h: 1.2, fontSize: 72, bold: true, color: "FFFFFF", align: "right" });
tag(s, "시안 H · 그레이 + 큰 제목");

pres.writeFile({ fileName: "covers2.pptx" }).then(() => console.log("ok"));
