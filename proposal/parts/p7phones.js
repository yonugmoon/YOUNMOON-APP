  // P3 직접 하기 어려운 이유 — three phone mockups (design ref)
  s = content("Ⅰ 필요성", "필요성 ③ 직접 하기 어려운 이유",
    "직접 관리하면 담당자 · 점검 품질 · 전문성이 모두 부족해지기 쉽습니다",
    "출처: [자사] kt MOS북부 제안서(26.10.06) 세부 전략 · 계측장비 수량과 교정 주기는 kt MOS북부 보유 현황 기준", "P");
  {
    const PH = [
      ["FaUserSlash", "담당자", "어떤 설비가 어디 있는지 모르고, 맡을 사람이 없습니다", "34종 설비\n4개 분야", "고장 대응이 늦고 법정 점검을 놓칩니다", false, 1.9],
      ["FaClipboardCheck", "품질", "성능을 정기적으로 측정하지 않아 개선이 안 됩니다", "건물 한 동\n측정 315건", "문제가 오래 방치됩니다 (11건 사례)", true, 1.9],
      ["FaUserTie", "전문성", "전문 인력이 부족하고, 결과를 정리할 방법이 없습니다", "측정 장비 12종\n매년 교정", "점검 결과를 예산 · 교체 계획에 쓸 수 없습니다", false, 1.62],
    ];
    const W = 2.35, H = 4.85;
    for (let i = 0; i < 3; i++) {
      const [ic, n, a, b, c, dark, y] = PH[i], x = 0.6 + i * 2.6;
      const scr = dark ? "2F3542" : "EEF1F6", tc = dark ? S.white : S.ink, mc = dark ? "AEB6C6" : C.accent6, lc = dark ? "4A5265" : HEX.line;
      // side buttons
      box(s, { x: x - 0.04, y: y + 1.0, w: 0.06, h: 0.45, fill: { color: "1E2229" }, line: { color: "1E2229" } });
      box(s, { x: x + W - 0.02, y: y + 1.2, w: 0.06, h: 0.7, fill: { color: "1E2229" }, line: { color: "1E2229" } });
      box(s, { x, y, w: W, h: H, round: 0.3, fill: { color: "2B2F38" }, line: { color: "1E2229", width: 1 }, shadow: { type: "outer", color: "1A1F2E", blur: 12, offset: 5, angle: 90, opacity: 0.25 } });
      box(s, { x: x + 0.1, y: y + 0.1, w: W - 0.2, h: H - 0.2, round: 0.22, fill: { color: scr }, line: { color: scr } });
      box(s, { x: x + W / 2 - 0.38, y: y + 0.1, w: 0.76, h: 0.17, round: 0.08, fill: { color: "2B2F38" }, line: { color: "2B2F38" } });
      const sx = x + 0.25, sw = W - 0.5, y0 = y + 0.42;
      await iconCircle(s, ic, sx, y0, 0.44, dark ? HEX.red : HEX.bad);
      txt(s, n, { x: sx + 0.55, y: y0, w: sw - 0.55, h: 0.44, fontSize: 17, bold: true, valign: "middle", color: dark ? S.white : S.navy });
      const blk = [["지금 겪는 어려움", a, 11, false, tc, 0.62], ["수치로 보면", b, 13, true, dark ? "7FC3F0" : S.blue, 1.75], ["그대로 두면", c, 11, true, dark ? "FF8A94" : S.bad, 2.82]];
      blk.forEach(([lab, t, fs, bd, col, dy], j) => {
        if (j) s.addShape(pres.shapes.LINE, { x: sx, y: y0 + dy - 0.1, w: sw, h: 0, line: { color: lc, width: 0.75 }, objectName: nm("phone-sep") });
        txt(s, lab, { x: sx, y: y0 + dy, w: sw, h: 0.24, fontSize: 9.5, bold: true, color: mc });
        txt(s, t, { x: sx, y: y0 + dy + 0.28, w: sw, h: 0.72, fontSize: fs, bold: bd, color: col });
      });
    }
    // right panel — what changes
    const px = 8.55, pw = 4.18;
    txt(s, "kt MOS북부가 바꾸는 점", { x: px, y: 1.9, w: pw, h: 0.46, fontSize: 14, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: HEX.teal } });
    const tb = [["담당자", "전담팀이 맡습니다", "설비를 전부 조사해 목록을 만들고 전담팀이 책임집니다"], ["품질", "정기적으로 측정합니다", "정기적으로 측정하고 고칠 곳을 찾아 개선합니다"], ["전문성", "보고서로 정리해 드립니다", "한눈에 보는 종합 보고서를 드리고, 3D 설비 지도로 확장합니다"]];
    tb.forEach(([k, h, d], i) => {
      const y = 2.6 + i * 1.18;
      txt(s, [{ text: k + "  ", options: { color: S.teal !== undefined ? HEX.teal : HEX.teal } }, { text: h, options: { color: S.navy } }], { x: px, y, w: pw, h: 0.36, fontSize: 15, bold: true, align: "center" });
      txt(s, d, { x: px + 0.15, y: y + 0.4, w: pw - 0.3, h: 0.55, fontSize: 12, align: "center", color: S.ink });
      if (i < 2) s.addShape(pres.shapes.LINE, { x: px, y: y + 1.05, w: pw, h: 0, line: { color: HEX.line, width: 0.75 }, objectName: nm("tb-sep") });
    });
    txt(s, "자세한 방법은 Ⅱ 해결 방법에서 설명합니다", { x: 9.0, y: 6.3, w: 3.3, h: 0.36, fontSize: 11, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: HEX.blue } });
  }
  s.addNotes("세 화면 = 세 영역(담당자 = 누가, 품질 = 무엇을 얼마나, 전문성 = 어떻게)으로 상호배타 · 전체포괄. 화면마다 지금 겪는 어려움 → 수치 → 그대로 두면 순서. 오른쪽 '바꾸는 점'은 다음 해결 방법 장과 1:1 대응.");

