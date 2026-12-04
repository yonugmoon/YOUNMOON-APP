  // 3 왜 전문 업체 — bicycle with ring-gauge wheels (design ref)
  s = content("표지 · 요약", "왜 전문 업체에 맡겨야 할까요",
    "세 가지 질문에 모두 '예'라면, 전문 업체에 맡기는 것이 가장 효율적입니다",
    "출처: [법령] 과기정통부 고시 · [실적] 종합평가보고서(대상 건물 1개 동) · [자사] kt MOS북부 제안서(26.10.06) · 연 1,383항목은 508×2 + 367×1 산출값");
  {
    const YEL = "F2B705", TRACK = "ECEFF3";
    // rider body (FaBiking without wheels / head), 640x512 viewBox
    const body = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 512" width="1280" height="1024"><path fill="#E4E8EE" d="M396 217a31.9 31.9 0 0 0 20 7h64a32 32 0 0 0 0-64h-52.78L356 103a31.94 31.94 0 0 0-40.81.68l-112 96a32 32 0 0 0 3.08 50.92L288 305.12V416a32 32 0 0 0 64 0V288a32 32 0 0 0-14.25-26.62l-41.36-27.57 58.25-49.92z"/></svg>';
    const png = await sharp(Buffer.from(body)).png().toBuffer();
    const X0 = 4.35, Y0 = 2.7, k = 0.0075; // inches per viewBox unit
    const at = (u, v) => [X0 + u * k, Y0 + v * k];
    s.addImage({ data: "image/png;base64," + png.toString("base64"), x: X0, y: Y0, w: 640 * k, h: 512 * k, objectName: "rider" });
    const ring = (u, v, ru, val, col, hole, name) => {
      const [cx, cy] = at(u, v), d = 2 * ru * k;
      s.addChart(pres.charts.DOUGHNUT, [{ name, labels: ["값", "나머지"], values: [val, Math.max(0.0001, 100 - val)] }], {
        x: cx - d / 2, y: cy - d / 2, w: d, h: d, holeSize: hole, showLegend: false, showValue: false, showPercent: false, showLabel: false,
        chartColors: [col, TRACK], dataBorder: { pt: 0, color: "FFFFFF" }, firstSliceAng: 0, objectName: nm("wheel-ring"),
      });
      return [cx, cy, d / 2];
    };
    const rear = ring(128, 384, 128, 100, HEX.teal, 72, "Q1");
    const front = ring(512, 384, 128, 100, YEL, 72, "Q2");
    const head = ring(400, 48, 52, 98.3, HEX.navy, 55, "Q3");
    // root question (top-left)
    txt(s, "건물 통신설비 관리,\n왜 전문 업체에 맡겨야 할까요?", { x: 0.6, y: 1.7, w: 3.9, h: 0.8, fontSize: 17, bold: true, color: S.navy });
    txt(s, "두 바퀴(법적 의무 · 전문성)가 있어야 굴러가고, 머리(검증된 업체)가 방향을 잡아야 끝까지 갑니다", { x: 0.6, y: 2.6, w: 3.6, h: 0.8, fontSize: 12, color: C.accent6 });
    // labels
    const lab = (x, y, w, al, big, bigCol, q, a, desc, src) => {
      txt(s, big, { x, y, w, h: 0.62, fontSize: 32, bold: true, align: al, color: bigCol });
      txt(s, q, { x, y: y + 0.66, w, h: 0.3, fontSize: 12.5, align: al, color: C.accent6 });
      txt(s, a, { x, y: y + 0.96, w, h: 0.36, fontSize: 16, bold: true, align: al, color: S.navy });
      txt(s, [{ text: desc + "  " }, { text: `[${src}]`, options: { color: C.accent6, fontSize: 10 } }], { x, y: y + 1.34, w, h: 0.62, fontSize: 12, align: al, color: S.ink });
    };
    const arrow = (x1, y1, x2, y2) => s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipH: x2 < x1, flipV: y2 < y1, line: { color: "8A8F99", width: 1, dashType: "dash", endArrowType: "triangle" }, objectName: nm("pointer") });
    // Q3 head — top right
    lab(8.75, 1.62, 3.98, "left", "98.3%", S.navy, "Q3. 누구에게 맡길까요?", "검증된 kt MOS북부", "실제 점검 항목 98.3% 기준 통과 · 종합평가 S 등급 · 2003년부터 통신 관리", "실적");
    arrow(8.65, 2.0, head[0] + head[2] + 0.08, head[1]);
    // Q2 front wheel — right
    lab(9.6, 4.15, 3.13, "left", "6개 분야", "D49E00", "Q2. 직접 하기 어렵나요?", "예, 전문성이 필요합니다", "보완할 곳이 6개 분야 모두에 숨어 있고, 한 동에 측정만 315건 · 장비 12종", "실적");
    arrow(9.5, 4.5, front[0] + front[2] * 0.75, front[1] - front[2] * 0.75);
    // Q1 rear wheel — left
    lab(0.6, 4.15, 3.25, "right", "100%", S.teal !== undefined ? HEX.teal : HEX.teal, "Q1. 꼭 해야 하나요?", "예, 법적 의무입니다", "통신설비 34종 모두 법정 점검 대상 · 매년 1,383개 항목", "법령");
    arrow(3.95, 4.5, rear[0] - rear[2] * 0.75, rear[1] - rear[2] * 0.75);
  }
  s.addNotes("자전거 비유: 뒷바퀴 = Q1 법적 의무(34종 모두 법정 점검 대상 → 100%), 앞바퀴 = Q2 전문성(보완 필요 사항이 6개 분야 모두에서 발견 → 6/6), 머리 = Q3 검증된 업체(점검 항목 98.3% 기준 통과). 세 질문 모두 '예'이면 전문 업체 위탁이 합리적이라는 로직 트리(MECE: 의무 여부 / 자체 수행 난이도 / 수행자 역량).");

