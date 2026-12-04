  // P1 법정 의무량 — triangle peak chart (design ref) + equation + implications
  s = content("Ⅰ 필요성", "필요성 ① 법으로 정해진 점검",
    "건물 한 동마다 통신설비 34종을 매년 1,383개 항목 점검해야 합니다",
    "출처: [법령] 과기정통부 「정보통신설비의 유지보수·관리 기준」 · 설비 구성은 kt MOS북부 제안서(26.10.06) · 실제 적용 항목은 건물 설비와 계약 범위에 따라 확정", "P");
  {
    const YEL = "F2B705", base = 6.3, top = 2.3, sc = (top - base) / -25; // inch per 종
    txt(s, "법정 점검 설비 34종 구성", { x: 0.6, y: 1.62, w: 4, h: 0.32, fontSize: 13, bold: true, color: S.navy });
    for (let v = 0; v <= 25; v += 5) {
      const y = base - v * sc;
      s.addShape(pres.shapes.LINE, { x: 0.95, y, w: 5.45, h: 0, line: { color: v ? "E6E9EF" : HEX.line, width: v ? 0.5 : 1 }, objectName: nm("grid") });
      txt(s, String(v), { x: 0.55, y: y - 0.11, w: 0.32, h: 0.22, fontSize: 8.5, align: "right", color: C.accent6 });
    }
    // [label, value, color, baseX, baseW, callout {x,y} , below]
    const PK = [["정보 설비", 23, HEX.navy, 1.05, 2.0], ["통신 설비", 8, HEX.teal, 2.45, 1.6], ["기타 설비", 2, YEL, 3.65, 1.3], ["방송 설비", 1, HEX.slate, 4.65, 1.15]];
    PK.forEach(([n, v, c, bx, bw]) => {
      const h = v * sc;
      s.addShape(pres.shapes.ISOSCELES_TRIANGLE, { x: bx, y: base - h, w: bw, h, fill: { color: c }, line: { color: HEX.white, width: 0.75 }, shadow: { type: "outer", color: "1A1F2E", blur: 6, offset: 3, angle: 0, opacity: 0.18 }, objectName: nm("peak") });
    });
    const call = (x, y, w, t, c, px, py) => {
      if (py !== undefined) s.addShape(pres.shapes.LINE, { x: px, y: Math.min(py, y + 0.34), w: 0, h: Math.abs(py - (y + 0.34)), line: { color: c, width: 1 }, objectName: nm("leader") });
      txt(s, t, { x, y, w, h: 0.34, fontSize: 11, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: c } });
    };
    call(1.35, 1.98, 1.4, "정보 23종 · 68%", HEX.navy, 2.05, base - 23 * sc);
    call(2.55, 4.2, 1.4, "통신 8종 · 24%", HEX.teal, 3.25, base - 8 * sc);
    call(3.6, 3.55, 1.4, "기타 2종 · 6%", "D49E00", 4.3, base - 2 * sc);
    call(4.55, 2.9, 1.4, "방송 1종 · 3%", HEX.slate, 5.22, base - 1 * sc);
    // equation strip
    const ex = 6.95, eq = [["508", "상태 점검 항목", "× 1년 2번", HEX.navy], ["367", "성능 측정 항목", "× 1년 1번", HEX.blue], ["1,383", "1년 점검 항목", "건물 1개 동", HEX.bad]];
    eq.forEach(([n, l, m, c], i) => {
      const x = ex + i * 2.0, last = i === 2;
      box(s, { x, y: 1.65, w: 1.72, h: 1.45, round: 0.08, fill: { color: last ? c : HEX.white }, line: { color: last ? c : HEX.line, width: 1 }, shadow: shadow() });
      txt(s, n, { x, y: 1.75, w: 1.72, h: 0.55, fontSize: last ? 28 : 30, bold: true, align: "center", color: last ? S.white : (i ? S.blue : S.navy) });
      txt(s, l, { x, y: 2.33, w: 1.72, h: 0.3, fontSize: 11.5, bold: true, align: "center", color: last ? S.white : S.ink });
      txt(s, m, { x, y: 2.65, w: 1.72, h: 0.28, fontSize: 11, align: "center", color: last ? S.white : C.accent6 });
      if (i < 2) txt(s, i ? "=" : "+", { x: x + 1.72, y: 2.1, w: 0.28, h: 0.5, fontSize: 22, bold: true, align: "center", color: C.accent6 });
    });
    // implications (CONTENTS list style)
    const imp = [
      ["FaCalendarAlt", "시기 관리", "6개월 · 1년 주기를 한 번이라도 놓치면 법정 점검을 못 한 상태가 됩니다", "점검 일정을 꼼꼼히 챙겨야 합니다"],
      ["FaListOl", "기록 관리", "1,383개 항목의 결과를 설비별로 기록하고 보관해야 합니다", "체계적인 기록 도구가 필요합니다"],
      ["FaLayerGroup", "전문 지식", "정보 · 통신 · 방송 · 기타 설비마다 필요한 지식이 다릅니다", "분야별 전문 인력이 필요합니다"],
    ];
    for (let i = 0; i < 3; i++) {
      const [ic, h, b, so] = imp[i], y = 3.42 + i * 1.12;
      await iconCircle(s, ic, ex, y + 0.05, 0.5, HEX.navy);
      txt(s, h, { x: ex + 0.68, y, w: 2.0, h: 0.34, fontSize: 15, bold: true, color: S.navy });
      txt(s, "→ " + so, { x: ex + 2.3, y: y + 0.02, w: 3.5, h: 0.3, fontSize: 12, bold: true, color: S.bad, align: "right" });
      txt(s, b, { x: ex + 0.68, y: y + 0.38, w: 5.1, h: 0.55, fontSize: 12, color: S.ink });
      if (i < 2) s.addShape(pres.shapes.LINE, { x: ex, y: y + 1.0, w: 5.78, h: 0, line: { color: HEX.line, width: 0.5 }, objectName: nm("sep") });
    }
  }
  s.addNotes("봉우리 높이 = 설비 종류 수(정보 23 · 통신 8 · 기타 2 · 방송 1 = 34종, 비율은 반올림). 연 1,383항목 = 508×2 + 367×1 (산출). 고시 기준 항목 수이며 실제 적용 항목은 건물에 있는 설비만 해당, 현장 조사 후 계약으로 확정. 질문 대비: 성능점검만 별도 계약도 가능.");

