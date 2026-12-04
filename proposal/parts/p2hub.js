  // 2 한눈에 보기 — hub & spoke circles (design ref: centre circle + 5 number circles)
  s = content("표지 · 요약", "한눈에 보기",
    "법으로 정한 점검을 빠짐없이, 검증된 품질로, 전국 어디서나 대신 해드립니다",
    "출처: [법령] 과기정통부 정보통신설비 유지보수·관리 기준 · [실적] 종합평가보고서(대상 건물 1개 동) · [자사] kt MOS북부 제안서(26.10.06)");
  {
    const YEL = "F2B705", GL = "C9D0DC", hubX = 2.2, hubY = 4.2;
    const CAT = { "필요성": HEX.bad, "해결 방법": HEX.blue, "기대 효과": HEX.ok };
    // [cx, cy, d, fill, num, small, cat, title, desc, src, labelSide, lineY, elbowX]
    const N = [
      [5.6, 2.35, 1.25, null, "34종", "법정 점검 설비", "필요성", "법으로 정한 점검", "통신설비 34종, 매년 1,383개 항목을 꼭 점검해야 합니다", "법령", "L", 3.95, 5.6],
      [7.0, 3.1, 1.25, null, "11건", "보완 필요", "필요성", "숨은 문제", "관리가 잘 된 S 등급 건물에서도 보완할 곳 11건이 나왔습니다", "실적", "R", 4.05, 6.1],
      [8.45, 4.2, 1.45, HEX.teal, "4개", "전국 본부", "해결 방법", "전국 어디서나 직접 관리", "4개 본부가 가까운 곳은 상시로, 먼 곳은 인력을 보내 점검합니다", "자사", "R", 4.2, null],
      [7.0, 5.3, 1.25, null, "58개", "추가 예방 점검", "해결 방법", "법정 항목 + 고장 예방", "법정 항목에 고장 예방 항목 58개를 더해 6단계 절차로 점검합니다", "자사", "R", 4.35, 6.1],
      [5.6, 5.95, 1.45, YEL, "98.3%", "기준 통과율", "기대 효과", "검증된 품질", "실제 점검한 658개 항목 중 647개가 기준을 통과했습니다", "실적", "L", 4.45, 5.6],
    ];
    // connectors first (hub hides their start)
    N.forEach(([cx, cy, d, f, , , , , , , side, ly, ex]) => {
      const col = f || GL, wd = f ? 2 : 1.5, r = d / 2;
      if (ex === null) { s.addShape(pres.shapes.LINE, { x: 3.0, y: ly, w: cx - r - 3.0, h: 0, line: { color: col, width: wd }, objectName: nm("spoke") }); return; }
      s.addShape(pres.shapes.LINE, { x: 3.0, y: ly, w: ex - 3.0, h: 0, line: { color: col, width: wd }, objectName: nm("spoke") });
      if (ex === cx) { // vertical straight into circle top/bottom
        const yEnd = cy < ly ? cy + r : cy - r;
        s.addShape(pres.shapes.LINE, { x: ex, y: Math.min(ly, yEnd), w: 0, h: Math.abs(yEnd - ly), line: { color: col, width: wd }, objectName: nm("spoke") });
      } else { // vertical then horizontal into circle side
        s.addShape(pres.shapes.LINE, { x: ex, y: Math.min(ly, cy), w: 0, h: Math.abs(cy - ly), line: { color: col, width: wd }, objectName: nm("spoke") });
        s.addShape(pres.shapes.LINE, { x: ex, y: cy, w: cx - r - ex, h: 0, line: { color: col, width: wd }, objectName: nm("spoke") });
      }
    });
    // hub
    s.addShape(pres.shapes.OVAL, { x: hubX - 1.0, y: hubY - 1.0, w: 2.0, h: 2.0, fill: { color: HEX.white }, line: { color: HEX.teal, width: 1.5 }, shadow: shadow(), objectName: "hub" });
    await iconCircle(s, "FaBuilding", hubX - 0.42, hubY - 0.62, 0.84, HEX.navy);
    txt(s, "고객님 건물", { x: hubX - 0.9, y: hubY + 0.3, w: 1.8, h: 0.3, fontSize: 12.5, bold: true, align: "center", color: S.navy });
    // number circles + labels
    N.forEach(([cx, cy, d, f, num, small, cat, title, desc, src, side]) => {
      const r = d / 2;
      if (f) s.addShape(pres.shapes.OVAL, { x: cx - r - 0.1, y: cy - r - 0.1, w: d + 0.2, h: d + 0.2, fill: { color: HEX.white }, line: { color: f, width: 1.25, transparency: 40 }, objectName: nm("halo") });
      s.addShape(pres.shapes.OVAL, { x: cx - r, y: cy - r, w: d, h: d, fill: { color: f || HEX.white }, line: { color: f || GL, width: f ? 0 : 1.5 }, shadow: shadow(), objectName: nm("num-circle") });
      txt(s, small, { x: cx - r, y: cy - 0.36, w: d, h: 0.24, fontSize: 9, align: "center", color: f ? S.white : C.accent6 });
      txt(s, num, { x: cx - r, y: cy - 0.12, w: d, h: 0.45, fontSize: num.length > 4 ? 20 : 22, bold: true, align: "center", color: f ? S.white : S.navy });
      const L = side === "L", lx = L ? 0.6 : cx + r + 0.3, lw = L ? (cx - r - 0.3 - 0.6) : (12.73 - (cx + r + 0.3)), al = L ? "right" : "left", ly = cy - 0.55;
      const cw = 0.16 + cat.length * 0.13;
      box(s, { x: L ? lx + lw - cw : lx, y: ly, w: cw, h: 0.26, round: 0.13, fill: { color: CAT[cat] }, line: { color: CAT[cat] } });
      txt(s, cat, { x: L ? lx + lw - cw : lx, y: ly, w: cw, h: 0.26, fontSize: 9.5, bold: true, align: "center", valign: "middle", color: S.white });
      txt(s, title, { x: lx, y: ly + 0.32, w: lw, h: 0.34, fontSize: 15, bold: true, align: al, color: S.navy });
      txt(s, [{ text: desc + "  " }, { text: `[${src}]`, options: { color: C.accent6, fontSize: 10 } }], { x: lx, y: ly + 0.68, w: lw, h: 0.55, fontSize: 12, align: al, color: S.ink });
    });
  }
  s.addNotes("핵심 메시지: 법적으로 반드시 해야 하는 점검(34종 · 연 1,383항목)을, 숨은 문제(11건)까지 찾아내는 방식(4개 본부 · 추가 58개 항목 · 6단계)으로, 검증된 품질(98.3%)로 해드립니다. 원 색: 청록 = 해결 방법 핵심, 노랑 = 기대 효과 핵심. 라벨 색 칩: 빨강 필요성 / 파랑 해결 방법 / 초록 기대 효과. 연 1,383항목 = 유지보수 508항목 × 반기 2회 + 성능점검 367항목 × 연 1회 (산출값).");

