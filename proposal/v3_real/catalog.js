const pptxgen = require("pptxgenjs");
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
const F = "맑은 고딕";
const B = "0091DA", B2 = "4FB3E8", B3 = "9FD6F3", B4 = "EAF6FC", N = "1B2B45", N2 = "22324E", G = "5E6673", L = "D5DCE5", W = "FFFFFF";
const t = (s, text, x, y, w, h, o = {}) => s.addText(text, { x, y, w, h, fontFace: F, fontSize: 9, color: N, margin: 0, align: "center", valign: "middle", ...o });
const sh = (s, type, x, y, w, h, fill, o = {}) => s.addShape(type, { x, y, w, h, fill: fill ? { color: fill } : { type: "none" }, line: o.line ? { color: o.line, width: o.lw || 1, dashType: o.dash || "solid", endArrowType: o.arrow } : { type: "none" }, rotate: o.rot || 0, ...(o.extra || {}) });
const S = pres.shapes;
const line = (s, x, y, w, h, color = L, wt = 1.25, arrow) => {
  const fh = w < 0, fv = h < 0;
  s.addShape(S.LINE, { x: fh ? x + w : x, y: fv ? y + h : y, w: Math.abs(w), h: Math.abs(h), flipH: fh, flipV: fv, line: { color, width: wt, endArrowType: arrow } });
};

function cell(s, i, no, name, use, draw) {
  const col = i % 3, row = Math.floor(i / 3);
  const x = 0.4 + col * 4.2, y = 1.05 + row * 3.15, w = 4.05, h = 3.0;
  sh(s, S.RECTANGLE, x, y, w, h, W, { line: L, lw: 0.75 });
  sh(s, S.RECTANGLE, x, y, 0.9, 0.05, B);
  t(s, [{ text: no + "  ", options: { color: B, bold: true } }, { text: name, options: { bold: true } }], x + 0.15, y + 0.12, 2.6, 0.3, { fontSize: 12, align: "left" });
  t(s, use, x + 2.3, y + 0.12, 1.6, 0.3, { fontSize: 8, color: G, align: "right" });
  draw(s, x + 0.2, y + 0.55, w - 0.4, h - 0.7);
}
function header(s, n, title) {
  sh(s, S.RECTANGLE, 0, 0, 13.333, 7.5, "F4F6F9");
  t(s, [{ text: "도식 유형 카탈로그 " + n + "/2", options: { bold: true, color: B } }, { text: "   " + title, options: { bold: true } }], 0.4, 0.3, 10, 0.4, { fontSize: 16, align: "left" });
  t(s, "※ 실제 제안서 내용으로 그린 미니 시안입니다. 오른쪽 위는 적용하기 좋은 쪽 번호입니다.", 0.4, 0.68, 10, 0.25, { fontSize: 9.5, color: G, align: "left" });
}

// ---------- slide 1
let s = pres.addSlide(); header(s, 1, "흐름 · 절차를 보여주는 유형");
// 1 metro timeline
cell(s, 0, "01", "노선도 타임라인", "07 · 16쪽 절차", (s, x, y, w, h) => {
  const steps = ["상담", "현장조사", "제안·견적", "계약", "서비스 수행"];
  line(s, x + 0.2, y + 1.0, w - 0.4, 0, B, 3);
  steps.forEach((v, i) => {
    const cx = x + 0.2 + i * (w - 0.4) / 4;
    sh(s, S.OVAL, cx - 0.2, y + 0.8, 0.4, 0.4, i === 4 ? B : W, { line: B, lw: 2.5 });
    t(s, "0" + (i + 1), cx - 0.2, y + 0.8, 0.4, 0.4, { fontSize: 9, bold: true, color: i === 4 ? W : B });
    t(s, v, cx - 0.5, i % 2 ? y + 0.25 : y + 1.35, 1.0, 0.35, { fontSize: 9, bold: true });
  });
  t(s, "정거장처럼 단계가 이어져 진행 순서가 직관적", x, y + 1.9, w, 0.3, { fontSize: 8.5, color: G });
});
// 2 staircase
cell(s, 1, "02", "계단형 (성장)", "03 관리 체계 · 15 등급", (s, x, y, w, h) => {
  const v = ["유지보수 점검", "성능점검", "기록관리", "관리자 선임"];
  v.forEach((tx, i) => {
    const bw = (w - 0.1) / 4, bh = 0.45 + i * 0.4;
    sh(s, S.RECTANGLE, x + i * bw, y + 2.0 - bh, bw - 0.06, bh, [B3, B2, B, N2][i]);
    t(s, tx, x + i * bw, y + 2.0 - bh + 0.05, bw - 0.06, 0.35, { fontSize: 8.5, bold: true, color: i > 1 ? W : N });
  });
  line(s, x + 0.1, y + 1.45, w - 0.5, -1.2, B, 1.5, "triangle");
});
// 3 cycle
cell(s, 2, "03", "원형 순환", "04 한눈에 보는 서비스", (s, x, y, w, h) => {
  const cx = x + w / 2, cy = y + 1.05, r = 0.82;
  sh(s, S.OVAL, cx - r, cy - r, r * 2, r * 2, null, { line: B3, lw: 6 });
  sh(s, S.OVAL, cx - 0.45, cy - 0.45, 0.9, 0.9, N2);
  t(s, "유지관리\n6단계", cx - 0.45, cy - 0.45, 0.9, 0.9, { fontSize: 8.5, bold: true, color: W });
  ["점검", "판정", "기록", "리뷰", "결과서", "이력"].forEach((v, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 3, px = cx + r * Math.cos(a), py = cy + r * Math.sin(a);
    sh(s, S.OVAL, px - 0.26, py - 0.26, 0.52, 0.52, B);
    t(s, v, px - 0.3, py - 0.26, 0.6, 0.52, { fontSize: 8, bold: true, color: W });
  });
});
// 4 chevron band
cell(s, 3, "04", "셰브론 띠", "09 결과 리뷰 · 13 운영", (s, x, y, w, h) => {
  const lb = ["일정", "점검", "기록", "보고", "지속"], bw = (w + 0.2) / 5;
  lb.forEach((v, i) => sh(s, i ? S.CHEVRON : S.PENTAGON, x + i * (bw - 0.06), y + 0.6, bw, 0.7, [B4, B3, B2, B, N2][i]));
  lb.forEach((v, i) => t(s, v, x + i * (bw - 0.06) + (i ? 0.3 : 0.05), y + 0.6, bw - 0.45, 0.7, { fontSize: 9.5, bold: true, color: i > 2 ? W : N }));
  t(s, "색이 진해지며 단계가 완성되는 느낌", x, y + 1.6, w, 0.3, { fontSize: 8.5, color: G });
});
// 5 funnel
cell(s, 4, "05", "깔때기 (분석 → 결론)", "10 점검 결과 분석", (s, x, y, w, h) => {
  const v = [["점검 항목 658", B4], ["기준 통과 647", B3], ["보완 필요 11", B2], ["우선 조치 5분야", N2]];
  v.forEach(([tx, c], i) => {
    const bw = w - 0.2 - i * 0.6;
    sh(s, S.TRAPEZOID, x + 0.1 + i * 0.3, y + 0.05 + i * 0.5, bw, 0.46, c, { rot: 180 });
    t(s, tx, x + 0.1 + i * 0.3, y + 0.05 + i * 0.5, bw, 0.46, { fontSize: 9, bold: true, color: i > 2 ? W : N });
  });
});
// 6 numbered vertical list
cell(s, 5, "06", "세로 번호 리스트", "08 예방점검 · 11 기능", (s, x, y, w, h) => {
  ["이상 발열 26항목", "이상 소음 26항목", "설치 환경 3항목", "조명 3항목"].forEach((v, i) => {
    const yy = y + i * 0.52;
    t(s, "0" + (i + 1), x, yy, 0.55, 0.42, { fontSize: 18, bold: true, color: B });
    line(s, x + 0.6, yy + 0.21, 0, 0, L);
    sh(s, S.RECTANGLE, x + 0.65, yy + 0.04, w - 0.7, 0.36, i === 0 ? B4 : "F4F6F9");
    t(s, v, x + 0.8, yy + 0.04, w - 0.9, 0.36, { fontSize: 9.5, bold: true, align: "left" });
  });
});

// ---------- slide 2
s = pres.addSlide(); header(s, 2, "구조 · 비교 · 숫자를 보여주는 유형");
// 7 tree
cell(s, 0, "07", "트리 (구성 분해)", "05 점검 범위", (s, x, y, w, h) => {
  const cx = x + w / 2;
  sh(s, S.RECTANGLE, cx - 0.8, y, 1.6, 0.55, N2);
  t(s, [{ text: "875", options: { fontSize: 16, bold: true, color: W } }, { text: " 항목", options: { color: W } }], cx - 0.8, y, 1.6, 0.55);
  line(s, cx, y + 0.55, 0, 0.3, B, 1.5); line(s, x + 0.8, y + 0.85, w - 1.6, 0, B, 1.5);
  [["유지보수·관리", "508", x + 0.8], ["성능점검", "367", x + w - 0.8]].forEach(([a, b, px]) => {
    line(s, px, y + 0.85, 0, 0.25, B, 1.5);
    sh(s, S.RECTANGLE, px - 0.75, y + 1.1, 1.5, 0.6, B4, { line: B, lw: 1 });
    t(s, [{ text: b, options: { fontSize: 14, bold: true, color: B, breakLine: true } }, { text: a, options: { fontSize: 8 } }], px - 0.75, y + 1.1, 1.5, 0.6);
  });
  t(s, "└ 예방점검 58항목 포함", x + w - 1.9, y + 1.78, 1.9, 0.25, { fontSize: 8, color: G });
});
// 8 hub & spoke
cell(s, 1, "08", "허브 & 스포크", "02 사업 가치 · 17 도입 효과", (s, x, y, w, h) => {
  const cx = x + w / 2, cy = y + 1.0;
  const pts = [[-1.3, -0.65, "안전"], [1.3, -0.65, "효율"], [-1.3, 0.65, "자산 가치"], [1.3, 0.65, "지속 관리"]];
  pts.forEach(([dx, dy]) => line(s, cx, cy, dx * 0.8, dy * 0.8, B3, 2));
  sh(s, S.OVAL, cx - 0.5, cy - 0.5, 1.0, 1.0, B);
  t(s, "도입\n효과", cx - 0.5, cy - 0.5, 1.0, 1.0, { fontSize: 10, bold: true, color: W });
  pts.forEach(([dx, dy, v]) => { sh(s, S.ROUNDED_RECTANGLE, cx + dx - 0.55, cy + dy - 0.22, 1.1, 0.44, W, { line: B, lw: 1.25, extra: { rectRadius: 0.22 } }); t(s, v, cx + dx - 0.55, cy + dy - 0.22, 1.1, 0.44, { fontSize: 9, bold: true }); });
});
// 9 comparison table
cell(s, 2, "09", "비교표 (체크 매트릭스)", "15 서비스 구성", (s, x, y, w, h) => {
  const rows = [["", "기본", "표준", "통합"], ["법정 점검", "●", "●", "●"], ["성능점검", "", "●", "●"], ["데이터 관리", "", "●", "●"], ["개선 컨설팅", "", "", "●"]];
  rows.forEach((r, i) => r.forEach((c, j) => {
    const cw = j ? 0.75 : w - 2.25, cx = j ? x + w - 2.25 + (j - 1) * 0.75 : x;
    const fill = i === 0 ? (j === 2 ? B : N2) : j === 2 ? B4 : W;
    sh(s, S.RECTANGLE, cx, y + i * 0.38, cw, 0.38, fill, { line: L, lw: 0.5 });
    t(s, c, cx + (j ? 0 : 0.1), y + i * 0.38, cw - (j ? 0 : 0.1), 0.38, { fontSize: 9, bold: i === 0 || j === 0, color: i === 0 ? W : c === "●" ? B : N, align: j ? "center" : "left" });
  }));
});
// 10 quadrant
cell(s, 3, "10", "사분면 매트릭스", "10 개선 우선순위", (s, x, y, w, h) => {
  const ox = x + 0.35, oy = y + 0.05, qw = (w - 0.4) / 2, qh = 0.95;
  [[0, 0, "중요 · 계획", B3], [1, 0, "긴급 조치", B], [0, 1, "관리 유지", B4], [1, 1, "즉시 보완", B2]].forEach(([i, j, v, c]) => {
    sh(s, S.RECTANGLE, ox + i * qw, oy + j * qh, qw - 0.04, qh - 0.04, c);
    t(s, v, ox + i * qw, oy + j * qh, qw - 0.04, qh - 0.04, { fontSize: 9.5, bold: true, color: c === B || c === B2 ? W : N });
  });
  t(s, "위험도 →", ox, oy + 2 * qh, w - 0.4, 0.22, { fontSize: 8, color: G });
  t(s, "↑\n영\n향\n도", x - 0.05, oy + 0.4, 0.3, 1.1, { fontSize: 8, color: G });
});
// 11 KPI big numbers
cell(s, 4, "11", "큰 숫자 KPI 카드", "12 역량 · 17 효과", (s, x, y, w, h) => {
  [["98.3", "%", "기준 통과"], ["11", "건", "보완 발견"], ["50", "곳", "전국 수행"]].forEach(([n, u, l], i) => {
    const bw = (w - 0.2) / 3, bx = x + i * (bw + 0.1);
    sh(s, S.RECTANGLE, bx, y + 0.2, bw, 1.5, i === 0 ? N2 : B4);
    t(s, [{ text: n, options: { fontSize: 24, bold: true } }, { text: u, options: { fontSize: 11, bold: true } }], bx, y + 0.35, bw, 0.75, { color: i === 0 ? W : B });
    sh(s, S.RECTANGLE, bx + bw / 2 - 0.2, y + 1.15, 0.4, 0.03, i === 0 ? B2 : B);
    t(s, l, bx, y + 1.22, bw, 0.35, { fontSize: 9, bold: true, color: i === 0 ? W : N });
  });
});
// 12 concentric / layers
cell(s, 5, "12", "동심원 (범위 · 계층)", "05 범위 · 15 등급", (s, x, y, w, h) => {
  const cx = x + 0.95, cy = y + 1.05;
  [[1.0, B4, ""], [0.72, B3, ""], [0.44, B, ""]].forEach(([r, c]) => sh(s, S.OVAL, cx - r, cy - r, r * 2, r * 2, c));
  t(s, "법정\n점검", cx - 0.44, cy - 0.44, 0.88, 0.88, { fontSize: 8.5, bold: true, color: W });
  [["법정 점검 (필수)", B], ["+ 성능·예방점검", B2], ["+ 데이터·컨설팅", B3]].forEach(([v, c], i) => {
    line(s, cx + 0.3 + i * 0.25, cy - 0.6 + i * 0.6, 0.85 - i * 0.25, 0, c, 1.25);
    sh(s, S.OVAL, cx + 1.12, cy - 0.66 + i * 0.6, 0.12, 0.12, c);
    t(s, v, cx + 1.3, cy - 0.78 + i * 0.6, 1.4, 0.36, { fontSize: 9, bold: true, align: "left" });
  });
});
pres.writeFile({ fileName: process.argv[2] || "catalog.pptx" }).then(() => console.log("done"));
