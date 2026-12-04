const pptxgen = require("pptxgenjs");
const pres = new pptxgen(); pres.layout = "LAYOUT_WIDE";
const s = pres.addSlide();
const H = { navy: "152A60", blue: "0070C0", ink: "1A1F2E", gray: "5C6170", mute: "8A8F99", line: "D3D8E2", teal: "17A2A8", ok: "1E9E5A" };
const T = (t, o) => s.addText(t, Object.assign({ isTextBox: true, margin: 0, valign: "top", fontFace: "맑은 고딕", color: H.ink }, o));
const cx = 6.67, cy = 4.3, R = 2.1;
const ang = [-90, -18, 54, 126, 198].map((a) => a * Math.PI / 180);
const V = (r) => ang.map((a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)]);
const poly = (pts, line, fill, name) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const P = pts.map(([x, y], i) => ({ x: x - x0, y: y - y0, ...(i ? {} : {}) }));
  P.push({ x: pts[0][0] - x0, y: pts[0][1] - y0 }); P.push({ close: true });
  s.addShape(pres.shapes.CUSTOM_GEOMETRY, { x: x0, y: y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0, points: P, line, fill: fill || { color: "FFFFFF", transparency: 100 }, objectName: name });
};
// rings + spokes
[1, 0.67, 0.34].forEach((k, i) => poly(V(R * k), { color: "DDE2EA", width: 1 }, null, "radar-ring-" + i));
V(R).forEach(([x, y], i) => s.addShape(pres.shapes.LINE, { x: Math.min(cx, x), y: Math.min(cy, y), w: Math.abs(x - cx) || 0.001, h: Math.abs(y - cy) || 0.001, flipH: (x - cx) * (y - cy) < 0, line: { color: "EEF1F5", width: 0.75 }, objectName: "radar-spoke-" + i }));
// smooth blob (Catmull-Rom → cubic), even radius = concept, not a score
const bp = V(R * 0.64), n = bp.length, x0 = Math.min(...bp.map((p) => p[0])) - 0.4, y0 = Math.min(...bp.map((p) => p[1])) - 0.4;
const pts = [{ x: bp[0][0] - x0, y: bp[0][1] - y0 }];
for (let i = 0; i < n; i++) {
  const p0 = bp[(i - 1 + n) % n], p1 = bp[i], p2 = bp[(i + 1) % n], p3 = bp[(i + 2) % n], t = 0.2;
  const c1 = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t], c2 = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t];
  pts.push({ x: p2[0] - x0, y: p2[1] - y0, curve: { type: "cubic", x1: c1[0] - x0, y1: c1[1] - y0, x2: c2[0] - x0, y2: c2[1] - y0 } });
}
pts.push({ close: true });
s.addShape(pres.shapes.CUSTOM_GEOMETRY, { x: x0, y: y0, w: 3.6, h: 3.6, points: pts, fill: { color: "4F9DEB" }, line: { color: "4F9DEB", width: 0.5 }, objectName: "radar-blob" });
T("점검 기록 기반\n4대 개선 계획", { x: cx - 1.1, y: cy - 0.38, w: 2.2, h: 0.75, fontSize: 15, bold: true, align: "center", valign: "middle", color: "FFFFFF" });
// axis labels
const AX = ["점검 기록 (출발점)", "멈추지 않는 운영", "사용 품질 개선", "에너지 절감", "설비 교체 계획"];
V(R).forEach(([x, y], i) => {
  const o = [{ x: x - 1.0, y: y - 0.36, w: 2.0, a: "center" }, { x: x + 0.12, y: y - 0.13, w: 1.6, a: "left" }, { x: x - 0.2, y: y + 0.08, w: 1.6, a: "left" }, { x: x - 1.4, y: y + 0.08, w: 1.6, a: "right" }, { x: x - 1.72, y: y - 0.13, w: 1.6, a: "right" }][i];
  T(AX[i], { x: o.x, y: o.y, w: o.w, h: 0.26, fontSize: 10.5, align: o.a, color: H.mute, bold: i === 0 });
});
// text blocks
const blk = (x, y, w, al, num, title, desc, src, ben) => {
  T([{ text: num + "  ", options: { color: H.blue } }, { text: title, options: { color: "4B5468" } }], { x, y, w, h: 0.36, fontSize: 16, bold: true, align: al });
  T(desc, { x, y: y + 0.42, w, h: 0.5, fontSize: 12, align: al, color: H.mute });
  T([{ text: "근거 자료  ", options: { color: H.mute } }, { text: src, options: { color: H.blue, bold: true } }], { x, y: y + 0.92, w, h: 0.26, fontSize: 11, align: al });
  T([{ text: "→ " + ben, options: { bold: true } }], { x, y: y + 1.2, w, h: 0.26, fontSize: 11, align: al, color: H.ok });
};
// 01 pill (design: CONTENTS pill + looping arrow)
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 1.95, y: 2.0, w: 2.05, h: 0.46, rectRadius: 0.23, fill: { color: "4F9DEB" }, line: { color: "4F9DEB" }, objectName: "pill-01" });
T("01  설비 교체 계획", { x: 1.95, y: 2.0, w: 2.05, h: 0.46, fontSize: 13, bold: true, align: "center", valign: "middle", color: "FFFFFF" });
T("사용 연수를 보고 교체 순서와 예산을 계획", { x: 0.6, y: 2.57, w: 3.4, h: 0.3, fontSize: 12, align: "right", color: H.mute });
T([{ text: "근거 자료  ", options: { color: H.mute } }, { text: "설비 목록 · 점검 기록", options: { color: H.blue, bold: true } }], { x: 0.6, y: 2.89, w: 3.4, h: 0.26, fontSize: 11, align: "right" });
T("→ 자산 가치 유지", { x: 0.6, y: 3.17, w: 3.4, h: 0.26, fontSize: 11, bold: true, align: "right", color: H.ok });
// looping arrow from pill to blob
const A = { x: 3.25, y: 1.55 }, ap = (x, y) => ({ x: x - A.x, y: y - A.y });
s.addShape(pres.shapes.CUSTOM_GEOMETRY, { x: A.x, y: A.y, w: 2.6, h: 1.65, points: [
  ap(3.35, 2.0),
  { ...ap(4.7, 2.55), curve: { type: "cubic", ...(() => { const a = ap(3.8, 1.45), b = ap(4.95, 1.75); return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }; })() } },
  { ...ap(4.45, 2.05), curve: { type: "cubic", ...(() => { const a = ap(4.55, 3.0), b = ap(4.15, 2.45); return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }; })() } },
  { ...ap(5.7, 3.12), curve: { type: "cubic", ...(() => { const a = ap(4.8, 1.55), b = ap(5.6, 2.2); return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }; })() } },
], line: { color: "4F9DEB", width: 1.25, endArrowType: "triangle" }, fill: { color: "FFFFFF", transparency: 100 }, objectName: "loop-arrow" });
blk(9.15, 1.75, 3.58, "left", "02", "멈추지 않는 운영", "한 곳이 고장 나도 멈추지 않도록 예비 경로 검토", "고장 · 보완 기록", "안전한 시설 운영");
blk(9.4, 5.15, 3.33, "left", "04", "사용 품질 개선", "휴대폰 · 영상 · 방송 품질을 다시 측정해 관리", "장비 측정 315건", "운영 효율성 향상");
blk(0.6, 5.15, 3.4, "right", "03", "에너지 절감", "열이 많고 효율 낮은 장비 정비로 전기 · 냉방비 절감", "열화상 측정 · 열 26항목", "지속 가능한 관리");
pres.writeFile({ fileName: "radar22.pptx" }).then(() => console.log("ok"));
