const pptxgen = require("pptxgenjs");
const pres = new pptxgen(); pres.layout = "LAYOUT_WIDE";
const F = "맑은 고딕", B = "0091DA", N = "1B2B45", G = "5E6673", L = "D5DCE5", W = "FFFFFF", BG = "F4F6F9";
const ST = { 유지: ["8C939E", "EEF1F4"], 변경: ["0091DA", "EAF6FC"], 신규: ["E8590C", "FDEFE6"] };
const D = __dirname, A = (n) => `${D}/hist/a-${n}.png`, V = (n) => `${D}/cmp/v8-${n}.png`, P20 = (n) => `${D}/../up20/p-${n}.png`;
const t = (s, x, y, w, h, text, o = {}) => s.addText(text, { x, y, w, h, fontFace: F, fontSize: 12, color: N, margin: 0, valign: "middle", ...o });
const box = (s, x, y, w, h, fill, line) => s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: fill }, line: line ? { color: line, width: 0.75 } : { type: "none" } });
function head(s, title, sub) {
  s.background = { color: BG };
  box(s, 0, 0, 13.333, 0.08, B);
  t(s, 0.5, 0.3, 11, 0.5, title, { fontSize: 22, bold: true });
  if (sub) t(s, 0.5, 0.8, 12, 0.32, sub, { fontSize: 12, color: G });
}
function badge(s, x, y, kind, w = 0.75) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.3, fill: { color: ST[kind][0] }, line: { type: "none" }, rectRadius: 0.15 });
  t(s, x, y, w, 0.3, kind, { fontSize: 10.5, bold: true, color: W, align: "center" });
}
const rows = [
  ["01", "01", "표지", "유지", "", ""],
  ["02", "02", "사업의 가치", "유지", "", ""],
  ["03", "03", "관리 체계 및 법적 기준", "유지", "", ""],
  ["04", "04", "한눈에 보는 서비스", "유지", "", ""],
  ["05", "05", "점검 범위와 기술 역량", "변경", "875 막대 → 508+367=1,383 계산식 · 계측장비 12종 구성", "추가자료 5 · 15쪽"],
  ["06", "–", "현장 진단 및 점검계획 수립", "신규", "도면 검토 → 현장 확인 → 현황 정리 → 점검계획 수립", "20p 6쪽"],
  ["07", "06", "현장조사 및 설비 도면 구축 (2D)", "유지", "", ""],
  ["08", "07", "현장 점검과 판정", "유지", "", ""],
  ["09", "–", "정밀 계측 및 상태 판정", "신규", "접지저항 측정 사례 · HIOKI 장비 · 3극법", "20p 9쪽"],
  ["10", "–", "디지털 현장기록", "신규", "기록 4항목 · 실제 점검 결과 화면", "20p 10쪽 · 추가자료 16쪽"],
  ["11", "08", "자체 예방점검", "유지", "", ""],
  ["12", "09", "결과 리뷰", "유지", "", ""],
  ["13", "10", "점검 결과 분석", "변경", "깔때기 · 개선 제안 4요소 · 급한 정도 표", "카탈로그05 · 20p 11 · 추가 19쪽"],
  ["14", "11", "3D 디지털 트윈 (선택 서비스)", "유지", "", ""],
  ["15", "12", "기술 운영 역량", "변경", "연혁 문장 → 2003~2026 연혁 타임라인", "추가자료 23쪽"],
  ["16", "13", "다수 사업장 통합 운영", "유지", "", ""],
  ["17", "14", "주요 수행 레퍼런스", "유지", "", ""],
  ["18", "15", "서비스 구성과 선택 기준", "변경", "등급 카드 3장 → 항목별 ● 비교표", "카탈로그 09"],
  ["19", "16", "서비스 도입 절차", "유지", "", ""],
  ["20", "17", "도입 효과", "유지", "", ""],
  ["21", "18", "함께하는 파트너", "유지", "", ""],
];

// 1 cover
let s = pres.addSlide(); s.background = { color: N };
box(s, 0.6, 1.6, 0.6, 0.07, B);
t(s, 0.6, 1.8, 12, 0.8, "기술제안서 변경 비교자료", { fontSize: 36, bold: true, color: W });
t(s, 0.6, 2.65, 12, 0.5, "기존  v4 블루 (18쪽)   →   최종  v8 블루 (21쪽)", { fontSize: 20, color: "BFE3F6" });
[["유지", "14", "쪽", "내용 · 형식 동일 (쪽 번호만 이동)"], ["변경", "4", "쪽", "도식 · 그래프 · 이미지 교체"], ["신규", "3", "쪽", "빠진 내용을 같은 형식으로 추가"]].forEach(([k, n, u, d], i) => {
  const x = 0.6 + i * 4.1;
  box(s, x, 4.0, 3.8, 2.0, "22324E");
  box(s, x, 4.0, 3.8, 0.07, ST[k][0]);
  t(s, x + 0.3, 4.25, 2, 0.4, k, { fontSize: 16, bold: true, color: ST[k][0] === "8C939E" ? "C9D2E0" : ST[k][0] });
  t(s, x + 0.3, 4.7, 3.2, 0.8, [{ text: n, options: { fontSize: 44, bold: true } }, { text: " " + u, options: { fontSize: 18, bold: true } }], { color: W });
  t(s, x + 0.3, 5.5, 3.4, 0.35, d, { fontSize: 12, color: "C9D2E0" });
});
t(s, 0.6, 6.6, 12, 0.35, "반영 자료: 도식 유형 카탈로그 · 20p 제안서 · LogicTree 13_10 수정(14시30분)", { fontSize: 12, color: "9AA3B2" });

// 2 summary table
s = pres.addSlide(); head(s, "쪽별 변경 요약", "21쪽 전체 · 기존 쪽 번호와 최종 쪽 번호 대응");
const hdr = ["최종", "기존", "제목", "구분", "변경 내용", "반영 자료"].map((v) => ({ text: v, options: { bold: true, color: W, fill: { color: N }, align: "center" } }));
const body = rows.map((r) => r.map((v, j) => ({ text: v, options: { color: j === 3 ? ST[r[3]][0] : N, bold: j === 3 || (r[3] !== "유지" && j < 3), fill: { color: r[3] === "유지" ? W : ST[r[3]][1] }, align: j < 2 || j === 3 ? "center" : "left" } })));
s.addTable([hdr, ...body], { x: 0.5, y: 1.25, w: 12.33, colW: [0.65, 0.65, 3.1, 0.7, 4.63, 2.6], fontFace: F, fontSize: 9.5, rowH: 0.262, border: { type: "solid", color: L, pt: 0.5 }, margin: [0, 0.08, 0, 0.08], valign: "middle" });

// 3 thumbnail map
s = pres.addSlide(); head(s, "최종 21쪽 한눈에 보기", "색 테두리: 파랑 = 변경 · 주황 = 신규 · 회색 = 유지");
rows.forEach((r, i) => {
  const c = i % 7, ro = Math.floor(i / 7), x = 0.5 + c * 1.78, y = 1.35 + ro * 1.95, w = 1.68, h = 0.945;
  box(s, x - 0.04, y - 0.04, w + 0.08, h + 0.08, ST[r[3]][0]);
  s.addImage({ path: V(r[0]), x, y, w, h });
  t(s, x, y + h + 0.08, w, 0.25, r[0] + "  " + r[2], { fontSize: 8.5, bold: true, fit: "shrink" });
  t(s, x, y + h + 0.33, w, 0.22, r[1] === "–" ? "신규 추가" : r[3] === "변경" ? "기존 " + r[1] + "쪽 · 변경" : "기존 " + r[1] + "쪽", { fontSize: 8, color: ST[r[3]][0], bold: r[3] !== "유지" });
});

// detail slides
function detail(no, kind, title, left, leftLbl, right, items, src) {
  const s = pres.addSlide(); head(s, `${no}쪽  ${title}`, src);
  badge(s, 11.9, 0.38, kind, 0.9);
  const y = 1.35, w = 6.0, h = 3.375;
  t(s, 0.5, y - 0.02, 6, 0.3, leftLbl, { fontSize: 12, bold: true, color: G });
  t(s, 6.83, y - 0.02, 6, 0.3, "최종 (v8 " + no + "쪽)", { fontSize: 12, bold: true, color: ST[kind][0] });
  box(s, 0.47, y + 0.33, w + 0.06, h + 0.06, L);
  s.addImage({ path: left, x: 0.5, y: y + 0.36, w, h });
  box(s, 6.8, y + 0.33, w + 0.06, h + 0.06, ST[kind][0]);
  s.addImage({ path: right, x: 6.83, y: y + 0.36, w, h });
  t(s, 6.5, y + 1.7, 0.3, 0.4, "▶", { fontSize: 16, color: ST[kind][0], align: "center" });
  box(s, 0.5, 5.3, 12.33, 1.85, W, L);
  t(s, 0.7, 5.4, 3, 0.35, "무엇이 바뀌었나", { fontSize: 13, bold: true, color: ST[kind][0] });
  t(s, 0.7, 5.78, 11.9, 1.3, items.map((v, k) => ({ text: v, options: { bullet: true, breakLine: k < items.length - 1 } })), { fontSize: 12, valign: "top", lineSpacingMultiple: 1.3 });
}
detail("05", "변경", "점검 범위와 기술 역량", A("05"), "기존 (v4 05쪽)", V("05"), [
  "875 숫자 막대 → 508 + 367 = 1,383 계산식 상자 (1회 기준 875개는 함께 표시)",
  "계측장비 12종 카드 설명 → 전원 4 · 광 4 · 전파 2 · 통신방송 2 구성으로 구체화",
  "제목 · 사진 · 34종 / 58항목 카드는 그대로"], "반영: LogicTree 추가자료 5쪽(점검 항목 계산식) · 15쪽(측정 장비 12종)");
detail("06", "신규", "현장 진단 및 점검계획 수립", P20("06"), "원본 (20p 6쪽)", V("06"), [
  "20p 6쪽 내용을 v8 블루 형식으로 새로 구성 · 2D 도면 쪽 바로 앞에 배치",
  "주요 수행 과정 4단계: 도면 검토 → 현장 확인 → 설비 현황 정리 → 점검계획 수립",
  "AI 인물 사진 대신 당사 직원 현장 사진 · 실제 도면 사용, 현장 확인 항목 4가지 추가"], "반영: 20p 제안서 6쪽");
detail("09", "신규", "정밀 계측 및 상태 판정", P20("09"), "원본 (20p 9쪽)", V("09"), [
  "접지저항 측정 사례: 판정 기준 10 Ω 이하 · 실측 2.7 Ω · 판정 적합",
  "측정 개요: HIOKI FT6031-50 · 본관 접지단자 (PE) · 3극법 (보조접지봉 사용)",
  "현장 점검과 판정(08쪽) 다음에 배치해 '측정 → 판정' 흐름을 보강 · 수치는 예시로 표기"], "반영: 20p 제안서 9쪽");
detail("10", "신규", "디지털 현장기록", P20("10"), "원본 (20p 10쪽)", V("10"), [
  "기록 항목 4가지: 측정값 · 판정 결과 · 현장 사진 · 점검 이력",
  "AI 태블릿 이미지 대신 실제 점검 결과 화면(시연 캡처)과 점검 시스템 화면 사용",
  "기능 문구: 현장 즉시 입력 · 위치·사진 저장 · 기록 자동 누적 · 휴대폰·태블릿·PC"], "반영: 20p 제안서 10쪽 · LogicTree 추가자료 16쪽(실제 화면)");
detail("13", "변경", "점검 결과 분석", A("10"), "기존 (v4 10쪽)", V("13"), [
  "숫자 카드 + 원형 그래프 → 깔때기 (점검 658 → 통과 647 → 보완 11 → 보완 분야 5)",
  "위쪽 단계 띠 → 개선 제안 4요소 (상태 평가 · 개선 우선순위 · 개선 권고안 · 후속 관리 계획)",
  "보완 Top 5 막대그래프 → 급한 정도 표 (긴급 3 · 중요 3 · 3 · 일반 1 · 1), 오른쪽 분석 사례는 그대로"], "반영: 도식 카탈로그 05(깔때기) · 20p 11쪽(개선 제안) · LogicTree 추가자료 19쪽(급한 정도)");
detail("15", "변경", "기술 운영 역량", A("12"), "기존 (v4 12쪽)", V("15"), [
  "연혁 설명 문장 → 2003 ~ 2026 연혁 타임라인 (설립 · 출범 · 재난망 · 전자파 · 우수기업 · 관리 대행 · 50곳)",
  "인원(995 / 796 / 195) · 신용등급(BBB+) · KT 통신망 경험 칸은 그대로"], "반영: LogicTree 추가자료 23쪽(주요 연혁)");
detail("18", "변경", "서비스 구성과 선택 기준", A("15"), "기존 (v4 15쪽)", V("18"), [
  "등급 카드 3장 → 항목별 ● 비교표 (기본 · 표준 · 통합), 표준 열 강조와 '추천' 표시 유지",
  "상위 등급이 하위 등급 항목을 포함하는 것으로 정리 (실제 계약 범위와 다르면 수정 필요)"], "반영: 도식 유형 카탈로그 09(비교표)");

// kept pages
s = pres.addSlide(); head(s, "그대로 유지된 14쪽", "내용 · 형식 · 이미지는 동일하고, 신규 3쪽이 들어가면서 쪽 번호만 이동했습니다");
rows.filter((r) => r[3] === "유지").forEach((r, i) => {
  const c = i % 2, ro = Math.floor(i / 2), x = 0.5 + c * 6.25, y = 1.35 + ro * 0.8;
  box(s, x, y, 6.05, 0.68, W, L);
  t(s, x + 0.2, y, 1.0, 0.68, r[1] + "쪽", { fontSize: 13, bold: true, color: "8C939E" });
  t(s, x + 1.05, y, 0.4, 0.68, "→", { fontSize: 14, color: B, align: "center" });
  t(s, x + 1.5, y, 0.9, 0.68, r[0] + "쪽", { fontSize: 13, bold: true, color: B });
  t(s, x + 2.4, y, 3.5, 0.68, r[2], { fontSize: 12.5, bold: true });
});

// checks
s = pres.addSlide(); head(s, "제출 전 확인이 필요한 사항", "자료 간 수치가 다르거나 근거가 확인되지 않은 항목");
[["13쪽 분석 사례 수치", "v8은 12.4 Ω (사진 속 계측기 화면 기준), 추가자료는 11.4 Ω (지하 1층). 한쪽으로 통일 필요"],
 ["15쪽 인원 · 신용등급", "995 / 796 / 195명, BBB+ (NICE디앤비) 최신 자료로 확인"],
 ["15쪽 연혁 2026", "'전국 50곳 수행'은 공식 연혁에 없는 항목 · 표기 여부 확인"],
 ["18쪽 비교표 범위", "상위 등급이 하위 항목을 포함하는 구성이 실제 계약 범위와 맞는지 확인"],
 ["08 · 09쪽 측정값", "2.7 Ω 등은 예시로 표기 · 실제 기록이면 예시 표기 삭제 가능"],
 ["21쪽 연락처 · 표지", "[고객사명] · 제출일 · 대표번호 · 이메일 · 담당자 입력 (20p의 이메일 · 홈페이지 사용 여부 확인)"]].forEach(([a, b], i) => {
  const y = 1.4 + i * 0.92;
  box(s, 0.5, y, 12.33, 0.78, W, L);
  box(s, 0.5, y, 0.08, 0.78, "E8590C");
  t(s, 0.8, y, 3.2, 0.78, a, { fontSize: 14, bold: true });
  t(s, 4.0, y, 8.7, 0.78, b, { fontSize: 12, color: G });
});
pres.writeFile({ fileName: process.argv[2] || "compare.pptx" }).then(() => console.log("done"));
