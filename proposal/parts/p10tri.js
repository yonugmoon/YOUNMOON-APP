  // S1 범위: 법정 + 추가 — interlocking photo triangles (design ref)
  s = content("Ⅱ 해결 방법", "해결 방법 ② 서비스 범위",
    "법에서 정한 점검에 고장 예방 점검과 도면 · 기록 관리까지 더해 드립니다",
    "출처: [법령] 과기정통부 고시(유지보수 508 · 성능점검 367항목) · [자사] kt MOS북부 제안서(26.10.06) · 예방 58항목은 성능 측정 때 함께 측정(합산 아님)", "S");
  {
    // photo triangles
    s.addImage({ path: path.join(__dirname, "tri_top.png"), x: 5.7, y: 1.55, w: 3.0, h: 3.75, objectName: "tri-photo-top" });
    s.addImage({ path: path.join(__dirname, "tri_bot.png"), x: 4.85, y: 3.3, w: 2.6, h: 3.55, objectName: "tri-photo-bottom" });
    // thin guide lines parallel to triangle edges, each ending in a dot
    const GL = "B8BFCC";
    const guide = (x1, y1, x2, y2, dotAt) => {
      s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipH: (x2 - x1) * (y2 - y1) < 0, line: { color: GL, width: 0.75 }, objectName: nm("guide") });
      const [dx, dy] = dotAt ? [x2, y2] : [x1, y1];
      s.addShape(pres.shapes.OVAL, { x: dx - 0.05, y: dy - 0.05, w: 0.1, h: 0.1, fill: { color: "6B7280" }, line: { color: "6B7280" }, objectName: nm("guide-dot") });
    };
    const topL = (y) => 5.7 + 1.85 * (y - 1.55) / 3.75, topR = (y) => 8.7 - 1.15 * (y - 1.55) / 3.75;
    const botL = (y) => 6.15 - 1.3 * (y - 3.3) / 3.55, botR = (y) => 6.15 + 1.3 * (y - 3.3) / 3.55;
    guide(topL(1.95) - 0.2, 1.95, topL(4.1) - 0.2, 4.1, false);
    guide(topR(2.2) + 0.2, 2.2, topR(3.9) + 0.2, 3.9, false);
    guide(botR(4.6) + 0.2, 4.6, botR(6.6) + 0.2, 6.6, false);
    guide(botL(4.4) - 0.2, 4.4, botL(5.95) - 0.2, 5.95, true);
    // text block helper (CONTENTS style)
    const blk = (x, y, w, al, chip, chipC, title, lines) => {
      const cw = 0.18 + chip.length * 0.13;
      txt(s, chip, { x: al === "right" ? x + w - cw : x, y, w: cw, h: 0.26, fontSize: 9.5, bold: true, align: "center", valign: "middle", color: S.white, fill: { color: chipC } });
      txt(s, title, { x, y: y + 0.32, w, h: 0.4, fontSize: 18, bold: true, align: al, color: S.ink });
      txt(s, lines.map((t, i) => ({ text: t, options: { breakLine: i < lines.length - 1, bold: i === 0, color: i === 0 ? S.navy : C.accent6 } })), { x, y: y + 0.76, w, h: 0.25 * lines.length + 0.1, fontSize: 12, align: al, paraSpaceAfter: 2 });
    };
    blk(0.6, 1.62, 4.75, "right", "법정 필수", HEX.navy, "법에서 정한 점검", ["상태 점검 508항목 · 6개월마다", "성능 측정 367항목 · 1년마다", "점검할 때마다 결과 보고서 제공"]);
    blk(8.95, 1.8, 3.78, "left", "추가 ①", HEX.blue, "고장 예방 점검", ["58항목을 더 측정합니다", "열 26 · 소음 26 · 환경 3 · 조명 3", "고장 나기 전에 미리 찾아냅니다"]);
    blk(8.05, 4.55, 4.68, "left", "추가 ②", HEX.teal, "기록 · 도면 · 3D 설비 지도", ["점검 결과가 해마다 쌓입니다", "점검앱으로 측정값 · 사진 · 위치를 함께 확인", "도면 · 설비 목록 · 점검 기록 정리", "3D 설비 지도로 층별 설비 조회 (준비 중)"]);
    // chart (graph slot)
    s.addChart(pres.charts.BAR, [{ name: "점검 항목", labels: ["상태 점검", "성능 측정", "예방 측정"], values: [508, 367, 58] }], {
      x: 0.75, y: 3.05, w: 4.3, h: 2.45, barDir: "col", barGapWidthPct: 160, chartColors: [HEX.navy, HEX.blue, HEX.teal],
      showValue: true, dataLabelFontSize: 11, dataLabelFontBold: true, dataLabelColor: HEX.ink, dataLabelPosition: "outEnd",
      catAxisLabelFontSize: 10.5, catAxisLabelColor: HEX.gray, valAxisLabelFontSize: 8.5, valAxisLabelColor: HEX.mute, valAxisMaxVal: 600, valAxisMajorUnit: 100,
      valGridLine: { color: "E6E9EF", size: 0.5 }, catAxisLineShow: false, valAxisLineShow: false, showLegend: false, objectName: "items-chart",
    });
    txt(s, "점검 항목 한눈에 보기", { x: 0.6, y: 5.62, w: 4.25, h: 0.36, fontSize: 15, bold: true, align: "right", color: S.ink });
    txt(s, "법정 항목 508 + 367에 더해, 성능 측정 때 예방 항목 58개를 함께 잽니다 (합산 항목 아님)", { x: 0.6, y: 6.02, w: 4.25, h: 0.6, fontSize: 11.5, align: "right", color: C.accent6 });
  }
  s.addNotes("법정 필수 업무(상태 점검 508 · 성능 측정 367 · 보고서)와 추가 제공 서비스(예방 측정 58항목, 기록 · 도면 · 3D 설비 지도)를 구분. +58항목은 성능점검 367항목 안에서 더 재는 측정이며 합산 아님. 3D 설비 지도(디지털 트윈)는 확장 서비스(구축 진행 중). 사진은 현장 점검 사진을 흑백 처리.");

