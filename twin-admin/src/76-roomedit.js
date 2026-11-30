/* ============================================================
   TwinX 76-roomedit — 2D 도면에서 실 크기·위치 조절 (모든 실)
   · 2D 도면에서 실을 클릭(선택)하면 모서리·변 손잡이 8개 표시 → 끌어서 크기, 「이동」 손잡이로 위치
   · 간이 현행화 초안의 실: TX.quick.setRoomGeom 으로 초안에 바로 저장
   · ADMIN 자료의 실: 이 PC에 보정값 저장(localStorage twinx_room_ov_v1) → 2D·3D 즉시 반영,
     상단 막대 「ADMIN에 저장」으로 ADMIN 01_건물층실(X·Y·W·H)·02_설비마스터(X·Y) 에 반영 (자동 「전체 교체 적용」, 실행 전 백업)
   · 실 안 설비는 실 범위 안으로 유지(크기 변경 시 안쪽으로, 이동 시 함께 이동)
   ============================================================ */
(function () {
  'use strict';
  var TX = window.TwinX;
  if (!TX || TX.roomEdit) return;
  var U = TX.util, esc = U.esc, KEY = 'twinx_room_ov_v1', MIN = 600;
  function toast(m, k) { TX.emit('toast', { msg: m, kind: k || 'info' }); }
  function store() { try { var o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; o.rooms = o.rooms || {}; o.assets = o.assets || {}; return o; } catch (e) { return { rooms: {}, assets: {} }; } }
  function saveStore(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { toast('브라우저 저장공간에 저장하지 못했습니다', 'error'); } }
  function pending() { var o = store(); return Object.keys(o.rooms).length; }
  function isDraft(id) { return !!(TX.quick && TX.quick.hasRoom && TX.quick.hasRoom(id)); }

  /* 보정값을 모델에 적용 (ADMIN 자료를 다시 읽어도 유지) */
  (TX.modelHooks = TX.modelHooks || []).push(function (m) {
    var o = store(); if (!m || !m.rooms || (!Object.keys(o.rooms).length && !Object.keys(o.assets).length)) return;
    m.rooms.forEach(function (r) { var g = o.rooms[r.id]; if (g) { r.x = g.x; r.y = g.y; r.w = g.w; r.h = g.h; r.edited = true; } });
    (m.assets || []).forEach(function (a) { var p = o.assets[a.id]; if (p) { a.x = p.x; a.y = p.y; } });
    (m.floors || []).forEach(function (f) { var b = f.bounds; if (!b) return; m.rooms.forEach(function (r) { if (r.floor !== f.code || !r.edited) return; b.x1 = Math.max(b.x1, r.x + r.w + 1000); b.y1 = Math.max(b.y1, r.y + r.h + 1000); b.x0 = Math.min(b.x0, r.x - 1000); b.y0 = Math.min(b.y0, r.y - 1000); }); });
  });

  var ed = null; // {id, svg, bar, drag, undo:[], raf, key}
  function room() { return ed && TX.room(ed.id); }
  function host() { return TX.ui && TX.ui.view2d; }
  function open(id) {
    var r = TX.room(id), h = host(); if (!r || !h || !TX.cad2d || !TX.cad2d.mmToScreen) return;
    if (/UNASSIGNED$/.test(id)) return;
    if (ed && ed.id === id) return;
    close();
    if (isDraft(id) && document.querySelector('.tx-qk [data-q="rtool"]')) return; // 등록 패널 ③ 실 그리기 단계면 패널의 실 편집(형틀·문)을 사용
    ed = { id: id, undo: [], key: '' };
    ed.svg = U.svg('svg', { class: 'tx-re-svg' }); h.appendChild(ed.svg);
    ed.bar = U.el('div', 'tx-re-bar'); h.appendChild(ed.bar); paintBar();
    ed.svg.addEventListener('pointerdown', down);
    ed.bar.addEventListener('click', onBar);
    (function loop() { if (!ed) return; paint(); ed.raf = requestAnimationFrame(loop); })();
  }
  function close() { if (!ed) return; cancelAnimationFrame(ed.raf); ed.svg.remove(); ed.bar.remove(); ed = null; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); }
  function paintBar() {
    if (!ed) return; var r = room(); if (!r) return;
    var n = pending(), draft = isDraft(r.id);
    ed.bar.innerHTML = '<b>✎ ' + esc(r.name) + '</b><span>' + (r.w / 1000).toFixed(2) + ' × ' + (r.h / 1000).toFixed(2) + ' m · 모서리·변을 끌어 크기, ✥ 로 이동</span>' +
      '<button type="button" data-re="undo"' + (ed.undo.length ? '' : ' disabled') + '>↶ 되돌리기</button>' +
      (!draft && n ? '<button type="button" data-re="admin" class="pri">ADMIN에 저장 (' + n + '실)</button><button type="button" data-re="reset" title="이 PC의 실 크기 보정을 모두 지우고 ADMIN 값으로">보정 취소</button>' : '') +
      (TX.tools && TX.tools.delRoom ? '<button type="button" data-re="del" class="del" title="이 실 삭제">🗑 삭제</button>' : '') +
      '<button type="button" data-re="close">완료</button>';
  }
  function paint() {
    var r = room(), h = host();
    if (!r || !h || TX.state.view === '3d' || TX.state.view === 'topo' || r.floor !== TX.state.floor || !TX.state.open) { close(); return; }
    if (ed.svg.parentNode !== h) { h.appendChild(ed.svg); h.appendChild(ed.bar); }
    var g = ed.drag && ed.drag.g || r, hr = h.getBoundingClientRect(), a = TX.cad2d.mmToScreen(g.x, g.y), b = TX.cad2d.mmToScreen(g.x + g.w, g.y + g.h); if (!a || !b) return;
    var x0 = Math.min(a.x, b.x) - hr.left, y0 = Math.min(a.y, b.y) - hr.top, x1 = Math.max(a.x, b.x) - hr.left, y1 = Math.max(a.y, b.y) - hr.top;
    var key = [x0, y0, x1, y1].map(Math.round).join(',') + (ed.drag ? 1 : 0); if (key === ed.key) return; ed.key = key;
    var xm = (x0 + x1) / 2, ym = (y0 + y1) / 2, H = 12, o = [];
    o.push('<rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '" fill="#38bdf8" fill-opacity="' + (ed.drag ? 0.14 : 0.06) + '" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="7 4" pointer-events="none"/>');
    [['nw', x0, y0, 'nwse'], ['n', xm, y0, 'ns'], ['ne', x1, y0, 'nesw'], ['e', x1, ym, 'ew'], ['se', x1, y1, 'nwse'], ['s', xm, y1, 'ns'], ['sw', x0, y1, 'nesw'], ['w', x0, ym, 'ew']].forEach(function (p) {
      o.push('<rect data-h="' + p[0] + '" x="' + (p[1] - H / 2) + '" y="' + (p[2] - H / 2) + '" width="' + H + '" height="' + H + '" rx="2" fill="#fff" stroke="#0284c7" stroke-width="2" style="cursor:' + p[3] + '-resize"/>');
    });
    o.push('<g data-h="move" style="cursor:move"><circle cx="' + xm + '" cy="' + ym + '" r="13" fill="#0284c7" fill-opacity="0.9"/><text x="' + xm + '" y="' + (ym + 5) + '" text-anchor="middle" fill="#fff" font-size="15" font-weight="900" pointer-events="none">✥</text></g>');
    o.push('<text x="' + xm + '" y="' + (y0 - 10) + '" text-anchor="middle" fill="#e0f2fe" font-size="12" font-weight="700" style="paint-order:stroke;stroke:#0b1220;stroke-width:3px;pointer-events:none">' + (g.w / 1000).toFixed(2) + ' × ' + (g.h / 1000).toFixed(2) + ' m</text>');
    ed.svg.innerHTML = o.join('');
  }
  function snap(v, e) { var k = e && e.altKey ? 10 : 100; return Math.round(v / k) * k; }
  function down(e) {
    var t = e.target.closest && e.target.closest('[data-h]'); if (!t || e.button !== 0) return;
    e.stopPropagation(); e.preventDefault(); startDrag(t.getAttribute('data-h'), e);
  }
  function startDrag(h, e) {
    var r = room(); if (!r) return;
    ed.drag = { h: h, s0: TX.cad2d.screenToMm(e.clientX, e.clientY), c0: [e.clientX, e.clientY], r0: { x: r.x, y: r.y, w: r.w, h: r.h }, g: { x: r.x, y: r.y, w: r.w, h: r.h }, moved: false };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  }
  function move(e) {
    var d = ed && ed.drag; if (!d || !d.s0) return;
    if (!d.moved && Math.abs(e.clientX - d.c0[0]) + Math.abs(e.clientY - d.c0[1]) < 3) return; d.moved = true;
    var p = TX.cad2d.screenToMm(e.clientX, e.clientY); if (!p) return;
    var dx = p.x - d.s0.x, dy = p.y - d.s0.y, r0 = d.r0, X0 = r0.x, Y0 = r0.y, X1 = r0.x + r0.w, Y1 = r0.y + r0.h;
    if (d.h === 'move') { d.g = { x: snap(X0 + dx, e), y: snap(Y0 + dy, e), w: r0.w, h: r0.h }; ed.key = ''; return; }
    if (d.h.indexOf('w') >= 0) X0 = Math.min(snap(r0.x + dx, e), X1 - MIN);
    if (d.h.indexOf('e') >= 0) X1 = Math.max(snap(X1 + dx, e), X0 + MIN);
    if (d.h.indexOf('n') >= 0) Y0 = Math.min(snap(r0.y + dy, e), Y1 - MIN);
    if (d.h.indexOf('s') >= 0) Y1 = Math.max(snap(Y1 + dy, e), Y0 + MIN);
    d.g = { x: X0, y: Y0, w: X1 - X0, h: Y1 - Y0 }; ed.key = '';
  }
  function up() {
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
    var d = ed && ed.drag; if (!d) return; ed.drag = null; ed.key = '';
    if (d.moved) commit(d.g);
  }
  function commit(g) {
    var r = room(); if (!r) return;
    if (g.x === r.x && g.y === r.y && g.w === r.w && g.h === r.h) return;
    ed.undo.push({ x: r.x, y: r.y, w: r.w, h: r.h }); if (ed.undo.length > 30) ed.undo.shift();
    apply(r.id, g); paintBar();
  }
  function apply(id, g) {
    if (isDraft(id)) { TX.quick.setRoomGeom(id, g); return; }
    var r = TX.room(id); if (!r) return;
    var o = store(), dx = g.x - r.x, dy = g.y - r.y, moveOnly = g.w === r.w && g.h === r.h;
    (TX.model.assets || []).forEach(function (a) { if (a.room !== id || a.x == null || a.unplaced) return;
      var nx = moveOnly ? a.x + dx : Math.round(U.clamp(a.x, g.x + 200, g.x + g.w - 200)), ny = moveOnly ? a.y + dy : Math.round(U.clamp(a.y, g.y + 200, g.y + g.h - 200));
      if (nx !== a.x || ny !== a.y) o.assets[a.id] = { x: nx, y: ny }; });
    o.rooms[id] = { x: Math.round(g.x), y: Math.round(g.y), w: Math.round(g.w), h: Math.round(g.h) };
    saveStore(o); TX.setModel(TX.model);
  }
  function undo() { var r = room(), u = ed && ed.undo.pop(); if (!r || !u) return; apply(r.id, u); paintBar(); toast('직전 크기로 되돌렸습니다', 'info'); }
  /* ADMIN 에 반영: 01_건물층실 X·Y·W·H, 02_설비마스터 X·Y, 05_도면매핑 범위 */
  function toAdmin() {
    var S = TX.adminSync; if (!S || !S.raw) { toast('ADMIN 연결 모듈이 없습니다', 'error'); return; }
    var o = store(), t = S.raw(); if (!t || !t.rooms) { toast('ADMIN 자료를 읽지 못했습니다', 'error'); return; }
    var n = 0, fx = {};
    t.rooms.forEach(function (row) { var g = o.rooms[row.실코드]; if (!g) return; row.X = g.x; row.Y = g.y; row.W = g.w; row.H = g.h; n++; var c = row.층코드; fx[c] = fx[c] || [0, 0]; fx[c][0] = Math.max(fx[c][0], g.x + g.w + 1000); fx[c][1] = Math.max(fx[c][1], g.y + g.h + 1000); });
    t.assets.forEach(function (row) { var p = o.assets[row.설비ID]; if (p) { row.X = p.x; row.Y = p.y; } });
    (t.maps || []).forEach(function (row) { var f = fx[row.층코드]; if (!f) return; if (+row.도면너비 < f[0]) row.도면너비 = f[0]; if (+row.도면높이 < f[1]) row.도면높이 = f[1]; });
    if (!n) { toast('ADMIN 자료에서 해당 실을 찾지 못했습니다', 'warn'); return; }
    if (!confirm('실 ' + n + '개의 크기·위치를 ADMIN에 저장할까요?\n(저장 전 현재 ADMIN 자료를 백업합니다)')) return;
    var go = function () { S.push(t, '실 크기 저장 중…', { autoApply: true, keepQuick: true, onDone: function (ok) { if (ok) { saveStore({ rooms: {}, assets: {} }); toast('ADMIN에 실 ' + n + '개 크기를 저장했습니다', 'success'); } } }); };
    (S.backup ? S.backup('실 크기 조정 전') : Promise.resolve()).then(go, go);
  }
  function onBar(e) {
    var b = e.target.closest('[data-re]'); if (!b) return; var a = b.getAttribute('data-re');
    if (a === 'close') { close(); TX.setState({ room: null }); }
    else if (a === 'undo') undo();
    else if (a === 'admin') toAdmin();
    else if (a === 'del') { var id = ed && ed.id; if (id) TX.tools.delRoom(id); }
    else if (a === 'reset') { if (confirm('이 PC에 저장한 실 크기 보정을 모두 지울까요? (ADMIN 값으로 돌아갑니다)')) { saveStore({ rooms: {}, assets: {} }); if (TX.data && TX.data.refresh) TX.data.refresh(true); else TX.setModel(TX.model); paintBar(); } }
  }
  /* 실 벽(가장자리·모서리)에 마우스를 올리면 크기 조절 화살표 → 바로 끌어서 조절 (실을 먼저 고를 필요 없음) */
  function blocked() { var h = host(); return !h || !TX.state.open || !(TX.state.view === '2d' || TX.state.view === 'split') || h.classList.contains('tx-wb-calib') || document.querySelector('.tx-wb-gbar') || document.querySelector('.tx-qk-edsvg') || (ed && ed.drag); }
  function hitEdge(e) {
    if (blocked() || !TX.cad2d || !TX.cad2d.screenToMm) return null;
    var p = TX.cad2d.screenToMm(e.clientX, e.clientY), q = TX.cad2d.screenToMm(e.clientX + 7, e.clientY); if (!p || !q) return null;
    var tol = Math.abs(q.x - p.x), best = null;
    (TX.model && TX.model.rooms || []).forEach(function (r) {
      if (r.floor !== TX.state.floor || /UNASSIGNED$/.test(r.id) || r.w == null) return;
      if (p.x < r.x - tol || p.x > r.x + r.w + tol || p.y < r.y - tol || p.y > r.y + r.h + tol) return;
      var dN = Math.abs(p.y - r.y), dS = Math.abs(p.y - (r.y + r.h)), dW = Math.abs(p.x - r.x), dE = Math.abs(p.x - (r.x + r.w)), h = '';
      if (dN <= tol) h += 'n'; else if (dS <= tol) h += 's';
      if (dW <= tol) h += 'w'; else if (dE <= tol) h += 'e';
      if (!h) return;
      var d = Math.min(h.indexOf('n') >= 0 ? dN : 1e9, h.indexOf('s') >= 0 ? dS : 1e9, h.indexOf('w') >= 0 ? dW : 1e9, h.indexOf('e') >= 0 ? dE : 1e9);
      if (!best || d < best.d - 1 || (Math.abs(d - best.d) <= 1 && r.w * r.h < best.r.w * best.r.h)) best = { r: r, h: h, d: d };
    });
    return best;
  }
  var CUR = { n: 'ns', s: 'ns', e: 'ew', w: 'ew', nw: 'nwse', se: 'nwse', ne: 'nesw', sw: 'nesw' }, hovered = null;
  function bindHost() {
    var h = host(); if (!h || h._reBound) return; h._reBound = true;
    h.addEventListener('pointermove', function (e) {
      if (e.buttons) return;
      var hit = hitEdge(e), c = hit ? CUR[hit.h] : '';
      if ((h.getAttribute('data-re-edge') || '') !== c) { if (c) h.setAttribute('data-re-edge', c); else h.removeAttribute('data-re-edge'); }
      hovered = hit;
    }, true);
    h.addEventListener('pointerleave', function () { h.removeAttribute('data-re-edge'); hovered = null; });
    h.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || (ed && ed.svg.contains(e.target))) return;
      var hit = hitEdge(e); if (!hit) return;
      e.stopPropagation(); e.preventDefault();
      if (!ed || ed.id !== hit.r.id) { open(hit.r.id); if (TX.state.room !== hit.r.id) TX.setState({ room: hit.r.id }); }
      if (ed) startDrag(hit.h, e);
    }, true);
  }
  TX.on('open', function () { setTimeout(bindHost, 0); });
  TX.on('ui-ready', function () { setTimeout(bindHost, 0); });
  setTimeout(bindHost, 0);
  TX.on('state', function (p) { bindHost();
    var ch = (p && p.changed) || [];
    if (ch.indexOf('room') >= 0) { if (TX.state.room && (TX.state.view === '2d' || TX.state.view === 'split')) open(TX.state.room); else close(); }
    if (ch.indexOf('view') >= 0 || ch.indexOf('floor') >= 0) { if (ed && (TX.state.view === '3d' || TX.state.view === 'topo')) close(); }
  });
  TX.on('model', function () { if (ed) { ed.key = ''; paintBar(); } });
  TX.on('close', close);
  document.addEventListener('keydown', function (e) { if (!ed) return; var t = e.target; if (t && /INPUT|SELECT|TEXTAREA/.test(t.tagName)) return; if (e.key === 'Escape') { close(); } else if ((e.ctrlKey || e.metaKey) && /^z$/i.test(e.key)) { e.preventDefault(); undo(); } });

  /** 2D 도면 배경(ADMIN 층) 벽 자동 인식 → 벽으로 닫힌 실을 ADMIN 실(01_건물층실)로 추가. 이미 실이 있는 자리는 건너뜀 */
  function wallsToAdmin(code, auto) {
    code = code || TX.state.floor;
    if (TX.quick && TX.quick.autoWalls && (window.TWINX_STANDALONE || (TX.quick.active && TX.quick.active()))) return TX.quick.autoWalls(code);
    if (!TX.autoplan || !TX.autoplan.autoRooms) return 0;
    if (auto && TX.autoplan.isClean && !TX.autoplan.isClean(TX.underlay && TX.underlay.get(code))) return 0; // 사진 도면은 버튼으로만
    var S = TX.adminSync; if (!S || !S.raw) { toast('ADMIN 연결 모듈이 없습니다', 'error'); return 0; }
    var ov = function (a, b) { var ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)), iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)); return ix * iy / Math.min(a.w * a.h, b.w * b.h); };
    var have = (TX.model && TX.model.rooms || []).filter(function (r) { return r.floor === code && !/UNASSIGNED$/.test(r.id) && r.w != null; });
    var cands = TX.autoplan.autoRooms(code).filter(function (b) { return !have.some(function (q) { return ov(q, b) > 0.3; }); });
    if (!cands.length) { if (!auto) toast('새로 인식된 실이 없습니다 · 벽이 닫히지 않은 사진 도면은 「간이 현행화 → 실 그리기」로 그려 주세요', 'warn'); return 0; }
    var t = S.raw(); if (!t || !t.rooms) { toast('ADMIN 자료를 읽지 못했습니다', 'error'); return 0; }
    var info = t.rooms.find(function (r) { return String(r.층코드).trim() === code; }) || {}, f = TX.floor ? TX.floor(code) : null;
    if (!confirm('도면의 벽을 인식해 실 ' + cands.length + '개를 찾았습니다.\n' + (f ? f.name : code) + '에 실로 추가해 ADMIN에 저장할까요?\n(저장 전 현재 ADMIN 자료를 백업합니다 · 실 이름은 이후 ADMIN에서 고치세요)')) return 0;
    var n = 0, used = {}; t.rooms.forEach(function (r) { used[String(r.실코드).trim()] = 1; });
    var fx = [0, 0];
    cands.forEach(function (b) {
      do { n++; } while (used[code + '-A' + (n < 10 ? '0' : '') + n]);
      var id = code + '-A' + (n < 10 ? '0' : '') + n, corr = Math.max(b.w, b.h) / Math.min(b.w, b.h) > 4; used[id] = 1;
      t.rooms.push({ 실코드: id, 건물코드: info.건물코드 || '', 건물명: info.건물명 || '', 층코드: code, 층명: info.층명 || (f && f.name) || code, 실명: (corr ? '복도 ' : '실 ') + (n < 10 ? '0' : '') + n, 실유형: corr ? '복도' : '사무실', X: b.x, Y: b.y, W: b.w, H: b.h });
      fx[0] = Math.max(fx[0], b.x + b.w + 1000); fx[1] = Math.max(fx[1], b.y + b.h + 1000);
    });
    (t.maps || []).forEach(function (row) { if (String(row.층코드).trim() !== code) return; if (+row.도면너비 < fx[0]) row.도면너비 = fx[0]; if (+row.도면높이 < fx[1]) row.도면높이 = fx[1]; });
    var go = function () { S.push(t, '벽 인식 실 저장 중…', { autoApply: true, keepQuick: true, onDone: function (ok) { if (ok) toast('벽을 인식한 실 ' + cands.length + '개를 ADMIN에 추가했습니다 · 2D 도면에서 벽을 끌어 크기를 다듬을 수 있습니다', 'success'); } }); };
    (S.backup ? S.backup('벽 인식 실 추가 전') : Promise.resolve()).then(go, go);
    return cands.length;
  }

  TX.roomEdit = { open: open, close: close, pending: pending, toAdmin: toAdmin, overrides: store, wallsToAdmin: wallsToAdmin };
})();
