/* ============================================================
   TwinX 77-tools — 「🛠 도면 도구」: 도면 구성 도구를 상단 한곳에 모음 + 화면 단순화
   · 상단 툴바: 분할 · 계통도 · 장애 시뮬레이션 · 내보내기 · 현행화(드롭다운) 숨김 → 「도면 도구」 버튼 하나
   · 도구 리본(2D 위): 도면(올리기·자동 스캔 / 벽 인식 / 축척 / 바로잡기 / 배경) · 실(그리기 / 클릭 인식 / 크기 조절)
     · 구조(문 / 트레이 / 라이저) · 설비(점검 설비 배치)
   · 간이 현행화 초안(단독판 등)이면 등록 패널(65-quick)의 도구를, ADMIN 자료면 이 모듈의 도구를 사용
   · ADMIN: 그린 실·배치한 설비는 「저장 대기」로 2D에 표시 → 「저장」 한 번으로 01_건물층실·02_설비마스터 반영(백업 후)
   · 설비는 점검앱 측정 자료(점검 위치 · 설비)만으로 추가: 위치 글자와 실 이름을 맞춰 그 실에 배치, 못 찾으면 도면에서 실 클릭
   ============================================================ */
(function () {
  'use strict';
  var TX = window.TwinX;
  if (!TX || TX.tools) return;
  var U = TX.util, esc = U.esc, PK = 'twinx_tools_pending_v1', AK = 'twinx_tools_assign_v1';
  function toast(m, k) { TX.emit('toast', { msg: m, kind: k || 'info' }); }
  function quick() { return !!(window.TWINX_STANDALONE || (TX.quick && TX.quick.active && TX.quick.active())); } // 단독판은 항상 이 PC 초안 (ADMIN 저장 없음)
  function code() { return TX.state.floor; }
  function host() { return TX.ui && TX.ui.view2d; }
  function vp() { return TX.ui && TX.ui.root && TX.ui.root.querySelector('.tx-viewport'); }
  function rd(k, d) { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('브라우저 저장공간에 저장하지 못했습니다', 'error'); } }
  function pend() { var o = rd(PK, {}); o.rooms = o.rooms || []; o.assets = o.assets || []; o.delRooms = o.delRooms || []; o.delFloors = o.delFloors || []; return o; }
  function savePend(o) { wr(PK, o); kick(); paintRibbon(); if (eq) renderEquip(); }
  function nPend() { var o = pend(); return o.rooms.length + o.assets.length + o.delRooms.length + o.delFloors.length; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function waitImg(c, cb) { var n = 0; (function w() { var u = TX.underlay && TX.underlay.get(c); if ((u && u.img) || n++ > 40) cb(); else setTimeout(w, 100); })(); }
  function pick(accept, cb) { var i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none'; i.onchange = function () { var f = i.files && i.files[0]; i.remove(); if (f) cb(f); }; document.body.appendChild(i); i.click(); }

  /* 삭제 대기(ADMIN 자료): 저장 전까지 2D·3D 에서 숨김 */
  (TX.modelHooks = TX.modelHooks || []).push(function (m) {
    if (!m || !m.rooms || quick()) return; var o = pend(); if (!o.delRooms.length && !o.delFloors.length) return;
    var dF = {}, dR = {}, dA = {}; o.delFloors.forEach(function (c) { dF[c] = 1; }); o.delRooms.forEach(function (id) { dR[id] = 1; });
    m.rooms.forEach(function (r) { if (dF[r.floor]) dR[r.id] = 1; });
    (m.assets || []).forEach(function (a) { if (dR[a.room] || dF[a.floor]) dA[a.id] = 1; });
    m.floors = m.floors.filter(function (f) { return !dF[f.code]; });
    m.floors.forEach(function (f) { if (f.rooms) f.rooms = f.rooms.filter(function (r) { return !dR[r.id]; }); });
    m.rooms = m.rooms.filter(function (r) { return !dR[r.id]; });
    m.assets = (m.assets || []).filter(function (a) { return !dA[a.id]; });
    if (m.links) m.links = m.links.filter(function (l) { return !dA[l.from] && !dA[l.to]; });
  });

  /* 케이블 트레이 추정: 층에 등록·추정 트레이가 하나도 없으면 실 배치로 경로를 추정 (복도 중심선 간선 + 각 실 출입 쪽 지선, 복도가 없으면 실 중심을 잇는 간선)
     → 「케이블 트레이」 레이어를 켜면 바로 보임. 「도면 도구 → 트레이」로 그린 경로가 있으면 그 경로를 그대로 사용 */
  (TX.modelHooks = TX.modelHooks || []).push(function (m) {
    if (!m || !m.floors || !m.rooms) return;
    m.floors.forEach(function (f) {
      if (f.trays && f.trays.length) return;
      var rs = m.rooms.filter(function (r) { return r.floor === f.code && r.w != null && !r.placeholder && !/UNASSIGNED$/.test(r.id); });
      if (rs.length < 2) return;
      var out = [], key = {};
      var add = function (a, b, main, kind) { a = [Math.round(a[0]), Math.round(a[1])]; b = [Math.round(b[0]), Math.round(b[1])]; if (Math.abs(a[0] - b[0]) < 1 && Math.abs(a[1] - b[1]) < 1) return; var k = a.concat(b).join(','); if (key[k]) return; key[k] = 1; out.push({ a: a, b: b, main: !!main, kind: kind, est: true }); };
      var ortho = function (p, q, main, kind) { if (Math.abs(p[0] - q[0]) < 1 || Math.abs(p[1] - q[1]) < 1) { add(p, q, main, kind); return; } var mid = [q[0], p[1]]; add(p, mid, main, kind); add(mid, q, main, kind); };
      var isCorr = function (r) { return r.type === 'corr' || /복도|통로/.test(r.name || ''); };
      var corrs = rs.filter(isCorr), others = rs.filter(function (r) { return !isCorr(r); });
      if (corrs.length) {
        var spines = corrs.map(function (c) { var hz = c.w >= c.h, mg = Math.min(300, (hz ? c.w : c.h) / 10), a = hz ? [c.x + mg, c.y + c.h / 2] : [c.x + c.w / 2, c.y + mg], b = hz ? [c.x + c.w - mg, c.y + c.h / 2] : [c.x + c.w / 2, c.y + c.h - mg]; add(a, b, true, 'corridor'); return { hz: hz, a: a, b: b }; });
        others.forEach(function (r) {
          var cen = [r.x + r.w / 2, r.y + r.h / 2], best = null, bd = Infinity;
          spines.forEach(function (sp) { var pr = sp.hz ? [Math.max(sp.a[0], Math.min(sp.b[0], cen[0])), sp.a[1]] : [sp.a[0], Math.max(sp.a[1], Math.min(sp.b[1], cen[1]))], d = Math.hypot(pr[0] - cen[0], pr[1] - cen[1]); if (d < bd) { bd = d; best = { pr: pr, sp: sp }; } });
          if (best) ortho(best.pr, cen, false, 'branch');
        });
      } else {
        var cs = others.map(function (r) { return [r.x + r.w / 2, r.y + r.h / 2]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
        for (var i = 1; i < cs.length; i++) ortho(cs[i - 1], cs[i], true, 'corridor');
      }
      f.trays = out; f.traysEst = true;
    });
  });

  /* ---------- 1) 화면 단순화: 분할·계통도 보기는 2D 로 ---------- */
  TX.simpleViews = true; // 20-shell: 단축키 3(분할)·4(계통도) 끔
  function fixView() { if (TX.state.open && (TX.state.view === 'split' || TX.state.view === 'topo')) TX.setState({ view: '2d' }); } // 저장돼 있던 분할·계통도 보기로 열리면 2D
  TX.on('state', function (p) { var ch = (p && p.changed) || []; if (ch.indexOf('floor') >= 0 || ch.indexOf('view') >= 0 || ch.indexOf('open') >= 0) { kick(); if (eq) renderEquip(); } if (ch.indexOf('open') >= 0) setTimeout(ensureBtn, 50); });
  TX.on('open', function () { setTimeout(function () { fixView(); ensureBtn(); }, 30); });
  TX.on('close', function () { stopTool(); closeEquip(); toggle(false); });
  /* 저장 대기 정리: 등록 자료에서 실·층이 지워졌으면 그 실에 놓아 둔 대기 설비·실도 버림 (지운 설비가 다시 살아나지 않게) */
  function cleanPend() {
    if (quick() || !TX.adminSync || !TX.adminSync.raw) return; var t = TX.adminSync.raw(); if (!t || !t.rooms) return;
    var o = pend(), rid = {}, fl = {}, n0 = nPend(); t.rooms.forEach(function (r) { rid[String(r.실코드).trim()] = 1; fl[String(r.층코드).trim()] = 1; });
    o.rooms = o.rooms.filter(function (r) { return fl[r.floor]; }); o.rooms.forEach(function (r) { rid[r.id] = 1; });
    o.assets = o.assets.filter(function (a) { return rid[a.room]; });
    o.delRooms = o.delRooms.filter(function (id) { return rid[id]; }); o.delFloors = o.delFloors.filter(function (c) { return fl[c]; });
    if (nPend() !== n0 || o.rooms.length + o.assets.length + o.delRooms.length + o.delFloors.length !== n0) wr(PK, o);
  }
  function clearPending(what) { var o = pend(); if (what === 'all' || what === 'assets') o.assets = []; if (what === 'all') { o.rooms = []; o.delRooms = []; o.delFloors = []; wr(AK, {}); } wr(PK, o); kick(); paintRibbon(); if (eq) renderEquip(); }
  TX.on('model', function () { cleanPend(); kick(); paintRibbon(); if (eq) renderEquip(); });

  var IC = '<svg class="tx-ic" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg>';
  var btn = null;
  function ensureBtn() {
    var g = TX.ui && TX.ui.root && TX.ui.root.querySelector('.tx-toolbar .tx-groups'); if (!g) return;
    if (btn && g.contains(btn)) return;
    btn = U.el('button', 'tx-tbtn tx-tools-btn', IC + '<span class="tx-tbtn-lbl">도면 도구</span>');
    btn.type = 'button'; btn.title = '도면 구성 도구: 도면 올리기(자동 스캔) · 실 · 문 · 트레이 · 라이저 · 점검 설비'; btn.setAttribute('aria-pressed', rb ? 'true' : 'false');
    btn.addEventListener('click', function () { toggle(); });
    g.insertBefore(btn, g.firstChild);
  }

  /* ---------- 2) 도구 리본 ---------- */
  var GROUPS = [
    ['도면', [['upload', '📄', '도면 올리기', '사진·PDF·CAD 출력 이미지 · 올리면 벽을 자동 스캔해 실을 만듭니다'], ['walls', '🧱', '벽 인식', '도면의 벽으로 닫힌 실을 모두 찾아 만듭니다'], ['scale', '📏', '축척', '길이를 아는 두 점으로 축척·위치 맞춤'], ['straight', '📐', '바로잡기', '기울어진 도면을 벽 2점으로 수평·수직 맞춤'], ['bg', '🖼', '배경', '도면 투명도·회전·교체'], ['uldel', '🗑', '도면 삭제', '이 층에 올린 도면 이미지 삭제 (실·설비는 그대로)']]],
    ['실', [['room', '▭', '실 그리기', '실의 한 모서리에서 대각선 모서리까지 끌어서 그리기'], ['autoroom', '◎', '클릭 인식', '실 안을 한 번 클릭하면 벽을 따라 실 생성'], ['resize', '⤡', '크기 조절', '실의 벽·모서리에 마우스를 올려 끌기'], ['rdel', '🗑', '실 삭제', '도면에서 지울 실을 클릭 (실 안 설비도 함께 삭제)']]],
    ['층', [['fadd', '➕', '층 추가', '새 층 이름을 정하고 그 층 도면을 올립니다 (벽 자동 인식)'], ['fdel', '🗑', '층 삭제', '지금 보고 있는 층을 실·설비·도면과 함께 삭제']]],
    ['구조', [['door', '🚪', '문', '실 벽을 클릭해 출입문 위치 지정'], ['tray', '〰', '트레이', '케이블 트레이 경로 그리기'], ['riser', '⬍', '라이저', 'EPS 라이저(층간 수직 경로) 위치 지정']]],
    ['설비', [['equip', '📍', '점검 설비', '점검앱 측정 위치 기준으로 설비만 배치 · 숫자 = 아직 도면에 놓지 않은 설비(배치 가능)']]],
    ['자료', [['more', '☰', '더보기', '등록 패널 · 점검 결과서 변환 · 백업 · 매칭 확인 등']]]
  ];
  var rb = null;
  function toggle(force) {
    var on = force != null ? force : !rb;
    if (!on) { if (rb) { rb.remove(); rb = null; } stopTool(); if (btn) btn.setAttribute('aria-pressed', 'false'); kick(); return; }
    var v = vp(); if (!v) { TX.open({ view: '2d' }); setTimeout(function () { toggle(true); }, 400); return; }
    if (TX.state.view !== '2d') TX.setState({ view: '2d' });
    if (!rb) { rb = U.el('div', 'tx-tools'); rb.setAttribute('role', 'toolbar'); rb.setAttribute('aria-label', '도면 도구'); v.appendChild(rb); rb.addEventListener('click', onRibbon); }
    if (btn) btn.setAttribute('aria-pressed', 'true');
    paintRibbon(); kick();
  }
  function paintRibbon() {
    if (!rb) return;
    var n = nPend(), Q = quick(), ne = eqTodo();
    rb.innerHTML = GROUPS.map(function (g) {
      return '<div class="tx-tl-g"><span class="tx-tl-gl">' + g[0] + '</span><div class="tx-tl-bs">' + g[1].map(function (t) {
        var on = (tool && tool.k === t[0]) || (t[0] === 'equip' && eq);
        return '<button type="button" data-tl="' + t[0] + '" class="' + (on ? 'is-on' : '') + '" title="' + esc(t[3]) + '"><i>' + t[1] + '</i><span>' + t[2] + (t[0] === 'equip' && ne ? ' <em title="점검 결과서에 있지만 아직 도면에 놓지 않은 설비 ' + ne + '건 (배치 가능)">' + ne + '</em>' : '') + '</span></button>';
      }).join('') + '</div></div>';
    }).join('') +
      (!Q && n ? '<div class="tx-tl-g tx-tl-save"><span class="tx-tl-gl">저장 대기 ' + n + '</span><div class="tx-tl-bs"><button type="button" data-tl="save" class="pri"><i>💾</i><span>저장</span></button><button type="button" data-tl="discard"><i>↺</i><span>취소</span></button></div></div>' : '') +
      '<button type="button" class="tx-tl-x" data-tl="close" aria-label="도면 도구 닫기" title="닫기">✕</button>' +
      (tool ? '<div class="tx-tl-hint">' + (tool.k === 'room' ? '실의 한 모서리에서 대각선 모서리까지 끌어 그리세요' : tool.k === 'rdel' ? '지울 실을 클릭하세요 (여러 개 가능)' : tool.k === 'autoroom' ? '실 안쪽을 클릭하면 벽을 따라 실을 만듭니다' : '「' + esc(tool.label || '') + '」 설비가 있는 실을 도면에서 클릭하세요') + ' · <b>Esc</b> 끝내기</div>' : '');
    fitH();
  }
  function fitH() { if (rb && TX.ui && TX.ui.root) TX.ui.root.style.setProperty('--tx-tl-h', rb.offsetHeight + 'px'); }
  window.addEventListener('resize', function () { fitH(); });
  function onRibbon(e) { var b = e.target.closest('[data-tl]'); if (!b) return; run(b.getAttribute('data-tl')); }
  function run(k) {
    if (k === 'close') return toggle(false);
    if (k === 'save') return saveAdmin();
    if (k === 'discard') { if (confirm('저장 대기 중인 변경 ' + nPend() + '건(추가·삭제)을 취소할까요?')) { savePend({ rooms: [], assets: [], delRooms: [], delFloors: [] }); if (TX.data && TX.data.refresh) TX.data.refresh(true); } return; }
    if (k === 'fadd' && !quick()) { stopTool(); newFloorUpload(); return; }
    var c = code();
    if (!c) {
      if (k === 'upload' || k === 'fadd') { stopTool(); if (quick()) TX.quick.tool('upload'); else newFloorUpload(); return; }
      toast('아직 층이 없습니다 · 「📄 도면 올리기」를 누르면 층 이름을 정하고 도면을 바로 등록할 수 있습니다', 'info'); return;
    }
    if (k === 'fadd') { stopTool(); TX.quick.tool('upload_new'); return; }
    var was = tool && tool.k; stopTool();
    if (k === 'equip') { if (eq) closeEquip(); else openEquip(); paintRibbon(); return; }
    if (k === 'more') { if (document.querySelector('.tx-wb-menu')) return; /* 열려 있으면 바깥 클릭으로 닫힘 */ var mb = rb && rb.querySelector('[data-tl="more"]'), wb = TX.ui && TX.ui.root && TX.ui.root.querySelector('[data-act="wb-menu"]'); if (!wb) return;
      setTimeout(function () { wb.click(); setTimeout(function () { var m = document.querySelector('.tx-wb-menu'); if (m && mb) { var r = mb.getBoundingClientRect(); m.style.top = (r.bottom + 6) + 'px'; m.style.left = Math.max(8, Math.min(window.innerWidth - 320, r.right - 300)) + 'px'; } }, 20); }, 0); return; }
    if (TX.state.view !== '2d') TX.setState({ view: '2d' });
    if (k !== 'resize' && eq) closeEquip();
    var Q = quick(), W = TX.workbench || {}, hasUl = TX.underlay && TX.underlay.get(c);
    if (k === 'uldel') { if (!hasUl) { toast('이 층에 올린 도면이 없습니다', 'info'); return; } var fn = (TX.floor(c) || {}).name || c; if (confirm(fn + ' 도면 이미지를 삭제할까요?\n(실·설비 자료는 그대로이고, 도면만 지워집니다)')) { TX.underlay.remove(c); toast(fn + ' 도면을 삭제했습니다', 'success'); } paintRibbon(); return; }
    if (k === 'fdel') { delFloor(c); paintRibbon(); return; }
    if (k === 'rdel') { if (was === k) { paintRibbon(); return; } startTool('rdel'); return; }
    if (k === 'upload') upload();
    else if (k === 'walls') { if (!hasUl) toast('먼저 「도면 올리기」로 이 층 도면을 올려 주세요', 'warn'); else if (Q) TX.quick.tool('walls'); else if (TX.roomEdit) TX.roomEdit.wallsToAdmin(c); }
    else if (k === 'scale') { if (!hasUl) toast('먼저 「도면 올리기」로 이 층 도면을 올려 주세요', 'warn'); else if (Q) TX.quick.tool('scale'); else if (W.startCalibration) W.startCalibration(); }
    else if (k === 'straight') { if (!hasUl) toast('먼저 「도면 올리기」로 이 층 도면을 올려 주세요', 'warn'); else if (Q) TX.quick.tool('straight'); else if (W.toggleUnderlayPanel) W.toggleUnderlayPanel(true); }
    else if (k === 'bg') { if (W.toggleUnderlayPanel) W.toggleUnderlayPanel(true); }
    else if (k === 'room' || k === 'autoroom') { if (was === k) { paintRibbon(); return; } if (k === 'autoroom' && !hasUl) { toast('먼저 「도면 올리기」로 이 층 도면을 올려 주세요', 'warn'); return; } if (Q) TX.quick.tool(k); else startTool(k); }
    else if (k === 'resize') toast('실의 벽(변)이나 모서리에 마우스를 올리면 ↔ ↕ ⤡ 화살표가 나옵니다 · 그대로 끌면 크기가 바뀝니다 (Alt: 10mm 단위)', 'info');
    else if (k === 'door' || k === 'tray' || k === 'riser') { if (TX.quick && TX.quick.close && document.querySelector('.tx-qk')) TX.quick.close(true); if (W.geomTool) W.geomTool(k); }
    paintRibbon();
  }

  /* ---------- 3) 도면 올리기 → 자동 스캔 ---------- */
  function upload() {
    if (quick()) { TX.quick.tool('upload'); return; }
    var c = code();
    pick('image/*,application/pdf,.pdf', function (f0) {
      var pr = /\.pdf$/i.test(f0.name || '') || f0.type === 'application/pdf' ? (TX.pipe && TX.pipe.pdfToImage ? TX.pipe.pdfToImage(f0) : Promise.reject(new Error('PDF 모듈 없음'))) : Promise.resolve(f0);
      pr.then(function (f) { return f && TX.autoplan ? TX.autoplan.autoCrop(f) : { file: f }; })
        .then(function (o) { return o && o.file && TX.underlay.load(c, o.file, { quiet: true }); })
        .then(function (ok) {
          if (!ok) return;
          waitImg(c, function () {
            var u = TX.underlay.get(c), clean = TX.autoplan && TX.autoplan.isClean && TX.autoplan.isClean(u);
            if (!clean) { toast('도면을 올렸습니다 · 사진 도면이라 자동 스캔은 건너뛰었습니다 · 「벽 인식」 또는 「실 그리기」를 사용하세요', 'info'); return; }
            var n = TX.roomEdit && TX.roomEdit.wallsToAdmin ? TX.roomEdit.wallsToAdmin(c, true) : 0;
            if (!n) toast('도면을 올렸습니다 · 「축척」으로 실제 크기를 맞추세요', 'success');
          });
        }).catch(function (err) { toast('도면을 읽지 못했습니다: ' + err.message, 'error'); });
    });
  }

  /* ---------- 3-2) 새 층 + 도면 한 번에 (ADMIN): 층 이름 → 도면 선택 → 벽 인식 실 → ADMIN 저장 ---------- */
  function parseFloor(txt) {
    txt = String(txt || '').replace(/\s+/g, ' ').trim();
    var m = /(지하\s*(\d+)\s*층?|B\s*(\d+)\s*(?:층|F)?|(\d+)\s*(?:층|F))/i.exec(txt);
    if (!m) return null;
    var under = !!(m[2] || m[3]), n = +(m[2] || m[3] || m[4]);
    var b = (txt.slice(0, m.index) + ' ' + txt.slice(m.index + m[0].length)).trim() || '본관';
    return { building: b, name: under ? 'B' + n : n + '층', level: under ? -n : n, tag: (under ? 'B' : 'F') + pad2(n) };
  }
  function wipeFloors(t) { var o = pend(), w = o.wipe || []; if (!w.length) return t; var s = function (v) { return v == null ? '' : String(v).trim(); }, gone = {}, ga = {};
    t.rooms = t.rooms.filter(function (r) { if (w.indexOf(s(r.층코드)) >= 0) { gone[s(r.실코드)] = 1; return false; } return true; });
    t.assets = t.assets.filter(function (a) { if (gone[s(a.소속실)]) { ga[s(a.설비ID)] = 1; return false; } return true; });
    t.links = t.links.filter(function (l) { return !ga[s(l.출발설비ID)] && !ga[s(l.도착설비ID)]; }); t.history = t.history.filter(function (h) { return !ga[s(h.설비ID)]; });
    t.maps = t.maps.filter(function (m) { return w.indexOf(s(m.층코드)) < 0; }); return t; }
  function newFloorUpload() {
    var S = TX.adminSync; if (!S || !S.raw || !S.push) { toast('저장 모듈이 없습니다', 'error'); return; }
    var t0 = S.raw(); if (!t0) { toast('등록 자료를 읽지 못했습니다', 'error'); return; }
    var txt = prompt('새로 만들 층의 건물과 층을 입력하세요 (예: 본관 1층, 별관 B1)', '본관 1층'); if (txt === null) return;
    var L = parseFloor(txt); if (!L) { toast('층을 알아보지 못했습니다 · 「본관 1층」, 「별관 B1」처럼 층 숫자를 넣어 주세요', 'warn'); return; }
    var s = function (v) { return v == null ? '' : String(v).trim(); };
    var bRow = t0.rooms.find(function (r) { return s(r.건물명) === L.building; }), bcode = bRow ? s(bRow.건물코드) : '';
    if (!bcode) { var used = {}; t0.rooms.forEach(function (r) { used[s(r.건물코드)] = 1; }); var n = 1; while (used['BD' + pad2(n)]) n++; bcode = 'BD' + pad2(n); }
    var fc = bcode + '-' + L.tag, po = pend(), wasDel = po.delFloors.indexOf(fc) >= 0, exists = !wasDel && t0.rooms.some(function (r) { return s(r.층코드) === fc; });
    if (wasDel) { po.delFloors = po.delFloors.filter(function (c) { return c !== fc; }); po.rooms = po.rooms.filter(function (r) { return r.floor !== fc; }); po.assets = po.assets.filter(function (a) { return a.floor !== fc; }); po.wipe = (po.wipe || []).concat([fc]); wr(PK, po); } // 삭제 대기 중인 같은 층 → 새 층으로 다시 만듦
    if (exists) { TX.setState({ floor: fc }); toast('「' + L.building + ' ' + L.name + '」 층이 이미 있습니다 · 그 층에 도면을 올립니다', 'info'); setTimeout(upload, 50); return; }
    pick('image/*,application/pdf,.pdf', function (f0) {
      var pr = /\.pdf$/i.test(f0.name || '') || f0.type === 'application/pdf' ? (TX.pipe && TX.pipe.pdfToImage ? TX.pipe.pdfToImage(f0) : Promise.reject(new Error('PDF 모듈 없음'))) : Promise.resolve(f0);
      pr.then(function (f) { return f && TX.autoplan ? TX.autoplan.autoCrop(f) : { file: f }; })
        .then(function (o) { return o && o.file && TX.underlay.load(fc, o.file, { quiet: true }); })
        .then(function (ok) {
          if (!ok) return;
          waitImg(fc, function () {
            var u = TX.underlay.get(fc); if (!u) return;
            var sc = 40000 / Math.max(u.w, u.h); TX.underlay.update(fc, { tf: { s: sc, rot: 0, tx: 0, ty: 0 }, opacity: 0.85, invert: true }); // 장변 40m 가정 → 「축척」으로 보정
            var clean = TX.autoplan && TX.autoplan.isClean && TX.autoplan.isClean(u), boxes = clean && TX.autoplan.autoRooms ? TX.autoplan.autoRooms(fc) : [];
            var W = Math.round(u.w * sc), H = Math.round(u.h * sc), t = applyPending(wipeFloors(S.raw())), info = { 건물코드: bcode, 건물명: L.building, 층코드: fc, 층명: L.name };
            boxes.forEach(function (b, i) { var corr = Math.max(b.w, b.h) / Math.min(b.w, b.h) > 4; t.rooms.push(Object.assign({}, info, { 실코드: fc + '-A' + pad2(i + 1), 실명: (corr ? '복도 ' : '실 ') + pad2(i + 1), 실유형: corr ? '복도' : '사무실', X: b.x, Y: b.y, W: b.w, H: b.h })); });
            if (!boxes.length) t.rooms.push(Object.assign({}, info, { 실코드: fc + '-UNASSIGNED', 실명: '실 미지정', 실유형: '미지정', X: 10, Y: 10, W: 100, H: 100 }));
            t.maps.push({ 층코드: fc, 도면파일경로: '', 축척: 10, 기준점X: 0, 기준점Y: 0, 도면너비: Math.ceil(W / 10), 도면높이: Math.ceil(H / 10) }); // 도면너비 × 축척 = mm
            // 확인창 없이 바로 저장
            var pS = pend(); var go = function () { S.push(t, '새 층 저장 중…', { autoApply: true, keepQuick: true, pendDone: true, onDone: function (ok2) { if (!ok2) return; afterSaved(pS); toast('「' + L.building + ' ' + L.name + '」 층과 도면을 등록했습니다' + (boxes.length ? ' · 실 ' + boxes.length + '개' : '') + ' · 「축척」으로 실제 크기를 맞추세요', 'success'); setTimeout(function () { TX.open({ view: '2d', floor: fc }); setTimeout(function () { toggle(true); }, 500); }, 700); } }); };
            (S.backup ? S.backup('새 층 추가 전') : Promise.resolve()).then(go, go);
          });
        }).catch(function (err) { toast('도면을 읽지 못했습니다: ' + err.message, 'error'); });
    });
  }

  /* ---------- 4) ADMIN 자료용 실 그리기 · 클릭 인식 · 설비 실 지정 (도면 클릭) ---------- */
  var tool = null;
  function startTool(k, extra) {
    var h = host(); if (!h || !TX.cad2d || !TX.cad2d.screenToMm) return;
    tool = Object.assign({ k: k, h: h }, extra || {});
    h.classList.add('tx-wb-calib', 'tx-tl-on');
    tool.svg = U.svg('svg', { class: 'tx-tl-prev' }); h.appendChild(tool.svg);
    tool.down = function (e) { if (e.button !== 0 || (e.target.closest && e.target.closest('.tx-tools,.tx-re-bar,.tx-wb-panel'))) return; e.stopPropagation(); e.preventDefault(); tool.p0 = TX.cad2d.screenToMm(e.clientX, e.clientY); tool.c0 = [e.clientX, e.clientY]; };
    tool.move = function (e) { if (!tool || !tool.p0 || tool.k !== 'room') return; e.stopPropagation(); var p = TX.cad2d.screenToMm(e.clientX, e.clientY); if (p) prevRect(tool.p0, p); };
    tool.up = function (e) {
      if (!tool || !tool.p0) return; e.stopPropagation();
      var a = tool.p0, b = TX.cad2d.screenToMm(e.clientX, e.clientY), click = Math.abs(e.clientX - tool.c0[0]) + Math.abs(e.clientY - tool.c0[1]) <= 5; tool.p0 = null; tool.svg.innerHTML = '';
      if (!b) return;
      if (tool.k === 'assign') { if (!click) return; var r = roomAtPt(b); if (!r) { toast('그 자리에 실이 없습니다 · 실 안쪽을 클릭하세요', 'warn'); return; } var g = tool.group; stopTool(); setAssign(g.k, r.id); placeGroups([Object.assign({}, g, { r: r })]); paintRibbon(); return; }
      if (tool.k === 'rdel') { if (!click) return; var rd0 = roomAtPt(b); if (!rd0) { toast('그 자리에 실이 없습니다 · 실 안쪽을 클릭하세요', 'warn'); return; } delRoom(rd0.id); return; }
      if (tool.k === 'autoroom') { if (!click) return; var bx = TX.autoplan && TX.autoplan.roomAtWorld(code(), b); if (!bx) { toast('벽으로 닫힌 실을 찾지 못했습니다 · 「실 그리기」로 끌어서 그려 주세요', 'warn'); return; } addRoom(bx); return; }
      if (click) return;
      var x0 = Math.round(Math.min(a.x, b.x) / 100) * 100, y0 = Math.round(Math.min(a.y, b.y) / 100) * 100, x1 = Math.round(Math.max(a.x, b.x) / 100) * 100, y1 = Math.round(Math.max(a.y, b.y) / 100) * 100;
      if (x1 - x0 < 600 || y1 - y0 < 600) { toast('실은 0.6m 이상 크기로 끌어서 그려 주세요', 'warn'); return; }
      addRoom({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    };
    h.addEventListener('pointerdown', tool.down, true); window.addEventListener('pointermove', tool.move, true); window.addEventListener('pointerup', tool.up, true);
    paintRibbon();
  }
  function stopTool() {
    if (!tool) return; var t = tool; tool = null;
    t.h.removeEventListener('pointerdown', t.down, true); window.removeEventListener('pointermove', t.move, true); window.removeEventListener('pointerup', t.up, true);
    t.svg.remove(); t.h.classList.remove('tx-wb-calib', 'tx-tl-on'); paintRibbon();
  }
  function prevRect(a, b) {
    var h = tool.h, hr = h.getBoundingClientRect(), p = TX.cad2d.mmToScreen(a.x, a.y), q = TX.cad2d.mmToScreen(b.x, b.y); if (!p || !q) return;
    var x = Math.min(p.x, q.x) - hr.left, y = Math.min(p.y, q.y) - hr.top, w = Math.abs(q.x - p.x), hh = Math.abs(q.y - p.y);
    tool.svg.innerHTML = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" fill="#22c55e" fill-opacity=".12" stroke="#22c55e" stroke-width="2" stroke-dasharray="6 4"/><text x="' + (x + 6) + '" y="' + (y - 6) + '" fill="#dcfce7" font-size="12" font-weight="700" style="paint-order:stroke;stroke:#0b1220;stroke-width:3px">' + (Math.abs(b.x - a.x) / 1000).toFixed(1) + ' × ' + (Math.abs(b.y - a.y) / 1000).toFixed(1) + ' m</text>';
  }
  function usedIds() { var u = {}; (TX.model && TX.model.rooms || []).forEach(function (r) { u[r.id] = 1; }); (TX.model && TX.model.assets || []).forEach(function (a) { u[a.id] = 1; }); var o = pend(); o.rooms.forEach(function (r) { u[r.id] = 1; }); o.assets.forEach(function (a) { u[a.id] = 1; }); return u; }
  function addRoom(b) {
    var c = code(), u = usedIds(), n = 1; while (u[c + '-N' + pad2(n)]) n++;
    var corr = Math.max(b.w, b.h) / Math.min(b.w, b.h) > 4, nm = prompt('실 이름을 입력하세요 (예: MDF실, 7층 TPS실)', corr ? '복도' : '실 ' + pad2(n));
    if (nm === null) return; nm = nm.trim() || ('실 ' + pad2(n));
    var o = pend(); o.rooms.push({ id: c + '-N' + pad2(n), floor: c, name: nm, kind: corr ? '복도' : /MDF|IDF|TPS|EPS|통신/i.test(nm) ? '통신실' : /전산|서버/.test(nm) ? '전산실' : /방재|관제|상황/.test(nm) ? '방재실' : '사무실', x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) });
    savePend(o); toast('「' + nm + '」 실을 추가했습니다 (저장 대기) · 다 그린 뒤 「저장」을 누르세요', 'success');
  }
  function pendRooms(c) { return pend().rooms.filter(function (r) { return !c || r.floor === c; }); }
  function roomAtPt(p) {
    var c = code(), best = null;
    (TX.model && TX.model.rooms || []).concat(pendRooms(c)).forEach(function (r) { if (r.floor !== c || r.w == null || r.placeholder || /UNASSIGNED$/.test(r.id)) return; if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h && (!best || r.w * r.h < best.w * best.h)) best = r; });
    return best;
  }

  /* 저장 대기 표시 (2D 위 초록 점선 실 · 초록 점 설비) */
  var ov = null, raf = 0, okey = '';
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop() {
    raf = 0; var h = host(), c = code(), o = pend(), rs = o.rooms.filter(function (r) { return r.floor === c; }), as = o.assets.filter(function (a) { return a.floor === c; });
    var show = h && TX.state.open && TX.state.view === '2d' && (rs.length || as.length) && !quick();
    if (!show) { if (ov) { ov.remove(); ov = null; okey = ''; } return; }
    if (!ov || ov.parentNode !== h) { if (ov) ov.remove(); ov = U.svg('svg', { class: 'tx-tl-pend' }); h.appendChild(ov); okey = ''; }
    var hr = h.getBoundingClientRect(), parts = [], key = [];
    rs.forEach(function (r) { var a = TX.cad2d.mmToScreen(r.x, r.y), b = TX.cad2d.mmToScreen(r.x + r.w, r.y + r.h); if (!a || !b) return; var x = Math.min(a.x, b.x) - hr.left, y = Math.min(a.y, b.y) - hr.top, w = Math.abs(b.x - a.x), hh = Math.abs(b.y - a.y); key.push(Math.round(x), Math.round(y), Math.round(w)); parts.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" fill="#22c55e" fill-opacity=".10" stroke="#22c55e" stroke-width="2" stroke-dasharray="7 4"/><text x="' + (x + w / 2) + '" y="' + (y + hh / 2) + '" text-anchor="middle" fill="#dcfce7" font-size="12" font-weight="800" style="paint-order:stroke;stroke:#0b1220;stroke-width:3px">' + esc(r.name) + ' · 저장 대기</text>'); });
    as.forEach(function (a) { var p = TX.cad2d.mmToScreen(a.x, a.y); if (!p) return; var x = p.x - hr.left, y = p.y - hr.top; key.push(Math.round(x), Math.round(y)); parts.push('<circle cx="' + x + '" cy="' + y + '" r="7" fill="#22c55e" stroke="#fff" stroke-width="2"/><text x="' + (x + 10) + '" y="' + (y + 4) + '" fill="#dcfce7" font-size="11" font-weight="700" style="paint-order:stroke;stroke:#0b1220;stroke-width:3px">' + esc(a.name) + '</text>'); });
    var k = key.join(',') + '|' + rs.length + '|' + as.length; if (k !== okey) { ov.innerHTML = parts.join(''); okey = k; }
    raf = requestAnimationFrame(loop);
  }

  /* ---------- 실·층 삭제 ---------- */
  function delRoom(id) {
    if (quick() && TX.quick.delRoom) return TX.quick.delRoom(id);
    var o = pend(), pr = o.rooms.find(function (r) { return r.id === id; });
    if (pr) { if (!confirm('저장 대기 중인 「' + pr.name + '」 실을 지울까요?')) return; o.rooms = o.rooms.filter(function (r) { return r.id !== id; }); o.assets = o.assets.filter(function (a) { return a.room !== id; }); savePend(o); return; }
    var r = TX.room(id); if (!r) return;
    var na = (TX.model.assets || []).filter(function (a) { return a.room === id; }).length;
    if (!confirm('「' + r.name + '」 실을 삭제할까요?' + (na ? '\n실 안 설비 ' + na + '대와 그 연결·점검이력도 함께 삭제됩니다.' : '') + '\n(「저장」을 눌러야 최종 반영 · 그 전에는 「취소」로 되돌릴 수 있음)')) return;
    if (TX.roomEdit && TX.roomEdit.close) TX.roomEdit.close();
    if (TX.state.room === id) TX.setState({ room: null });
    o.delRooms.push(id); o.assets = o.assets.filter(function (a) { return a.room !== id; }); savePend(o); TX.setModel(TX.model);
    toast('「' + r.name + '」 실 삭제 (저장 대기) · 「저장」으로 반영', 'success');
  }
  function delFloor(c) {
    if (quick() && TX.quick.delFloor) return TX.quick.delFloor(c);
    var f = TX.floor(c); if (!f) return;
    var nr = TX.roomsOf(c).length, na = TX.assetsOf(c).length, hasUl = TX.underlay && TX.underlay.get(c);
    if (!confirm('「' + (f.building ? f.building + ' ' : '') + f.name + '」 층을 삭제할까요?\n실 ' + nr + '개 · 설비 ' + na + '대' + (hasUl ? ' · 도면 이미지' : '') + '가 함께 삭제됩니다.\n(「저장」을 눌러야 최종 반영)')) return;
    var o = pend(); o.delFloors.push(c); o.rooms = o.rooms.filter(function (r) { return r.floor !== c; }); o.assets = o.assets.filter(function (a) { return a.floor !== c; }); o.delRooms = o.delRooms.filter(function (id) { var r = TX.room(id); return !r || r.floor !== c; });
    savePend(o); TX.setModel(TX.model);
    toast('「' + f.name + '」 층 삭제 (저장 대기) · 「저장」으로 반영', 'success');
  }
  /** 저장 대기(추가·삭제)를 표 t 에 반영 (모든 저장에 함께 실림) */
  function applyPending(t, o) {
    o = o || pend(); var S = TX.adminSync;
    var s = function (v) { return v == null ? '' : String(v).trim(); }, fx = {};
    if (o.delRooms.length || o.delFloors.length) {
      var dF = {}, dR = {}, dA = {}, before = {}; o.delFloors.forEach(function (c) { dF[c] = 1; }); o.delRooms.forEach(function (id) { dR[id] = 1; });
      t.rooms.forEach(function (r) { before[s(r.층코드)] = r; if (dF[s(r.층코드)]) dR[s(r.실코드)] = 1; });
      t.rooms = t.rooms.filter(function (r) { return !dR[s(r.실코드)]; });
      t.assets = t.assets.filter(function (a) { if (dR[s(a.소속실)]) { dA[s(a.설비ID)] = 1; return false; } return true; });
      t.links = t.links.filter(function (l) { return !dA[s(l.출발설비ID)] && !dA[s(l.도착설비ID)]; });
      t.history = t.history.filter(function (h) { return !dA[s(h.설비ID)]; });
      // 실만 지워 비게 된 층은 「실 미지정」 자리표시로 층 유지 (층 삭제를 고른 층만 사라짐)
      Object.keys(before).forEach(function (c) { if (dF[c] || t.rooms.some(function (r) { return s(r.층코드) === c; }) || o.rooms.some(function (r) { return r.floor === c; })) return; var b0 = before[c]; t.rooms.push(S.placeholder ? S.placeholder(t, c, { 건물코드: b0.건물코드, 건물명: b0.건물명, 층명: b0.층명 }) : { 실코드: c + '-UNASSIGNED', 건물코드: b0.건물코드, 건물명: b0.건물명, 층코드: c, 층명: b0.층명, 실명: '실 미지정', 실유형: '미지정', X: 10, Y: 10, W: 100, H: 100 }); });
      t.maps = t.maps.filter(function (m) { return !dF[s(m.층코드)]; });
    }
    var ext = function (f, x, y) { var e = fx[f] = fx[f] || [0, 0]; e[0] = Math.max(e[0], x + 1000); e[1] = Math.max(e[1], y + 1000); };
    o.rooms.forEach(function (r) {
      if (t.rooms.some(function (x) { return s(x.실코드) === r.id; })) return;
      var info = t.rooms.find(function (x) { return s(x.층코드) === r.floor; }) || {}, f = TX.floor(r.floor);
      t.rooms.push({ 실코드: r.id, 건물코드: info.건물코드 || '', 건물명: info.건물명 || (f && f.building) || '', 층코드: r.floor, 층명: info.층명 || (f && f.name) || r.floor, 실명: r.name, 실유형: r.kind, X: r.x, Y: r.y, W: r.w, H: r.h }); ext(r.floor, r.x + r.w, r.y + r.h);
    });
    o.assets.forEach(function (a) {
      if (t.assets.some(function (x) { return s(x.설비ID) === a.id; })) return;
      t.assets.push({ 설비ID: a.id, 소속실: a.room, 설비명: a.name, 설비구분: a.category || a.name, 모델명: '', 제조사: '', 규격: '', 사진URL: '', X: a.x, Y: a.y, 상태: '정상', 설치일: '', '교체주기(개월)': '' }); ext(a.floor, a.x, a.y);
    });
    (t.maps || []).forEach(function (row) { var f = fx[s(row.층코드)]; if (!f) return; var sc_ = +row.축척 || 10, need = function (mm) { return Math.ceil(mm / sc_); }; if (+row.도면너비 < need(f[0])) row.도면너비 = need(f[0]); if (+row.도면높이 < need(f[1])) row.도면높이 = need(f[1]); });
    return t;
  }
  function pendParts(o) { var p = []; if (o.rooms.length) p.push('실 추가 ' + o.rooms.length); if (o.assets.length) p.push('설비 추가 ' + o.assets.length); if (o.delRooms.length) p.push('실 삭제 ' + o.delRooms.length); if (o.delFloors.length) p.push('층 삭제 ' + o.delFloors.length); return p; }
  function afterSaved(o) { wr(PK, { rooms: [], assets: [], delRooms: [], delFloors: [] }); (o.delFloors || []).forEach(function (c) { if (TX.underlay && TX.underlay.get(c)) TX.underlay.remove(c); }); kick(); paintRibbon(); }
  function saveAdmin() {
    var S = TX.adminSync, o = pend(); if (!S || !S.raw) { toast('저장 모듈이 없습니다', 'error'); return; }
    var t = S.raw(); if (!t || !t.rooms) { toast('등록 자료를 읽지 못했습니다', 'error'); return; }
    var msg0 = pendParts(o).join(' · '); t = applyPending(t, o);
    var go = function () { S.push(t, '도면 도구 저장 중…', { autoApply: true, keepQuick: true, pendDone: true, onDone: function (ok) { if (ok) { afterSaved(o); toast('저장했습니다 · ' + msg0, 'success'); } } }); };
    (S.backup ? S.backup('도면 도구 저장 전') : Promise.resolve()).then(go, go);
  }


  /* ---------- 5) 점검 설비 배치: 점검앱 측정 자료(점검 위치 · 설비)로만 ---------- */
  function nm(s) { return String(s || '').toLowerCase().replace(/\s+/g, '').replace(/실/g, ''); }
  function lv(s) { s = String(s || ''); var m = /(?:B|지하)\s*(\d+)/i.exec(s); if (m) return 'B' + m[1]; m = /(\d+)\s*(?:F|층)/i.exec(s) || /^(\d+)$/.exec(s.trim()); return m ? String(+m[1]) : null; }
  function floorByText(t, bldg) {
    var L = lv(t); if (!L) return null;
    var fs = (TX.model && TX.model.floors || []).filter(function (f) { return lv(f.name) === L || lv(f.code) === L; });
    if (fs.length > 1 && bldg) { var b = fs.filter(function (f) { return f.building && (String(bldg).indexOf(f.building) >= 0 || String(f.building).indexOf(bldg) >= 0); }); if (b.length) fs = b; }
    return fs.length ? fs[0].code : null;
  }
  function roomByText(loc, fc) {
    var L = nm(loc), best = null, bl = 0; if (!L) return null;
    (TX.model && TX.model.rooms || []).concat(pendRooms(fc)).forEach(function (r) {
      if ((fc && r.floor !== fc) || r.placeholder || /UNASSIGNED$/.test(r.id) || r.w == null) return;
      var R = nm(r.name); if (R.length < 2 || /^\d+$/.test(R)) return;
      var hit = L.indexOf(R) >= 0 ? R.length : R.indexOf(L) >= 0 && L.length >= 2 ? L.length : 0;
      if (hit > bl) { bl = hit; best = r; }
    });
    return best;
  }
  function assign() { return rd(AK, {}); }
  function setAssign(k, id) { var a = assign(); a[k] = id; wr(AK, a); }
  function groups() {
    var d = null; try { d = TX.report2 && TX.report2.data ? TX.report2.data() : null; } catch (e) { d = null; }
    if (!d || !d.rows) return [];
    var g = {}, out = [], A = assign(), o = pend(), M = TX.model || { assets: [] };
    d.rows.forEach(function (r) {
      var raw = r.m && r.m.raw, eqn = r.equip;
      if ((eqn === '설비 미매칭' || eqn === '실 환경') && Array.isArray(raw) && raw[3]) eqn = String(raw[3]); // 단독판 결과서 변환 행(배열 원본: 건물·층·위치·설비…)
      if (!r.loc && !r.a) return;
      if (eqn === '설비 미매칭' || eqn === '실 환경' || !eqn) return;
      r = Object.assign({}, r, { equip: eqn });
      var L = lv(r.floor) || lv(r.loc), ft = floorByText(r.floor, r.bldg) || floorByText(r.loc, r.bldg);
      var rr = r.r && (!L || ft === r.r.floor) ? r.r : null; // 적힌 층과 다른 층 실로 잘못 묶인 경우 무시
      var fc = (L ? ft : null) || (rr && rr.floor) || (r.a && r.a.floor) || (!L ? r.floorCode : null), k = (r.bldg || '') + '|' + (fc || r.floor || '') + '|' + r.loc + '|' + r.equip;
      var x = g[k]; if (!x) { x = g[k] = { k: k, floor: fc, lvKnown: !!(lv(r.floor) || lv(r.loc)), floorText: r.floor, bldg: r.bldg, loc: r.loc, equip: r.equip, n: 0, bad: 0, a: null, r: null }; out.push(x); }
      x.n++; if (r.judge === 'bad') x.bad++; if (r.a && !x.a) x.a = r.a; if (rr && !x.r) x.r = rr;
    });
    out.forEach(function (x) {
      if (A[x.k]) x.r = TX.room(A[x.k]) || pendRooms().find(function (r) { return r.id === A[x.k]; }) || x.r;
      if (!x.r && (x.floor || !x.lvKnown)) x.r = roomByText(x.loc, x.floor); // 층이 적혀 있는데 그 층이 트윈에 없으면 다른 층 실로 잘못 가지 않게
      if (x.r && !x.floor) x.floor = x.r.floor;
      if (!x.a && x.r) x.a = (M.assets || []).find(function (a) { return a.room === x.r.id && nm(a.name) === nm(x.equip); }) || null;
      x.p = o.assets.find(function (a) { return a.key === x.k; }) || null;
      x.state = x.a ? 'done' : x.p ? 'pend' : x.r ? 'ready' : 'none';
    });
    var c = code(), ord = { none: 0, ready: 1, pend: 2, done: 3 };
    out.sort(function (a, b) { return ((b.floor === c) - (a.floor === c)) || (ord[a.state] - ord[b.state]) || String(a.loc).localeCompare(String(b.loc)); });
    return out;
  }
  function eqTodo() { try { return groups().filter(function (x) { return x.state === 'ready'; }).length; } catch (e) { return 0; } } // 실이 정해져 바로 놓을 수 있는 측정 위치 수 (설비 개수 아님)
  function placeGroups(list) {
    list = list.filter(function (x) { return x.r && !x.a && !x.p; }); if (!list.length) return 0;
    if (quick() && TX.quick.addEquip) {
      var n = TX.quick.addEquip(list.map(function (x) { return { room: x.r.id, name: x.equip, category: x.equip, loc: x.loc }; }));
      toast(n ? '점검 설비 ' + n + '개를 측정 위치의 실에 배치했습니다' : '배치할 설비가 없습니다', n ? 'success' : 'info'); if (eq) renderEquip(); paintRibbon(); return n;
    }
    var o = pend(), u = usedIds(), M = TX.model || { assets: [] };
    list.forEach(function (x) {
      var r = x.r, i = (M.assets || []).filter(function (a) { return a.room === r.id; }).length + o.assets.filter(function (a) { return a.room === r.id; }).length, n = 1;
      while (u[r.id + '-E' + pad2(n)]) n++; var id = r.id + '-E' + pad2(n); u[id] = 1;
      var cols = Math.max(2, Math.min(5, Math.floor(r.w / 1200))), col = i % cols, row = Math.floor(i / cols);
      o.assets.push({ key: x.k, id: id, room: r.id, floor: r.floor, name: x.equip, category: x.equip, loc: x.loc, x: Math.round(r.x + r.w * (col + 0.5) / cols), y: Math.round(Math.min(r.y + r.h - 300, r.y + 600 + row * 900)) });
    });
    savePend(o); toast('점검 설비 ' + list.length + '개를 측정 위치의 실에 놓았습니다 (저장 대기) · 「저장」으로 반영', 'success');
    return list.length;
  }
  var eq = null, eqAll = false;
  function openEquip() { var v = vp(); if (!v) return; if (document.querySelector('.tx-qk') && TX.quick && TX.quick.close) TX.quick.close(true); ['.tx-wb-geom', '.tx-wb-panel:not(.tx-eqp)'].forEach(function (q) { var x = document.querySelector(q); if (x && TX.workbench) { if (q === '.tx-wb-geom') TX.workbench.toggleGeomPanel(false); else TX.workbench.toggleUnderlayPanel(false); } }); if (!eq) { eq = U.el('div', 'tx-wb-panel tx-eqp'); TX.ui.root.appendChild(eq); eq.addEventListener('click', onEquip); } renderEquip(); paintRibbon(); }
  function closeEquip() { if (eq) { eq.remove(); eq = null; } if (tool && tool.k === 'assign') stopTool(); paintRibbon(); }
  function renderEquip() {
    if (!eq) return;
    var gs = groups(), c = code(), here = gs.filter(function (x) { return x.floor === c; }), list = eqAll ? gs : here.concat(gs.filter(function (x) { return !x.floor; }));
    var cnt = function (st) { return list.filter(function (x) { return x.state === st; }).length; }, f = TX.floor(c);
    var rowH = function (x) {
      var st = x.state === 'done' ? '<span class="ok">✔ 배치됨</span>' : x.state === 'pend' ? '<span class="pd">⏳ 저장 대기</span>' : x.state === 'ready' ? '<span class="rd">→ ' + esc(x.r.name) + '</span>' : '<span class="no">실 못 찾음</span>';
      var act = x.state === 'ready' ? '<button type="button" class="tx-wb-btn tx-wb-pri" data-eq="place" data-k="' + esc(x.k) + '">배치</button>' : x.state === 'none' ? '<button type="button" class="tx-wb-btn" data-eq="assign" data-k="' + esc(x.k) + '">도면에서 실 지정</button>' : x.state === 'done' ? '<button type="button" class="tx-wb-link" data-eq="show" data-k="' + esc(x.k) + '">보기</button>' : '';
      return '<li><span><b>' + esc(x.equip) + '</b><small>' + esc(x.loc || '위치 없음') + ' · 측정 ' + x.n + '건' + (x.bad ? ' · <em>불량 ' + x.bad + '</em>' : '') + (eqAll && x.floor !== c ? ' · ' + esc((TX.floor(x.floor) || {}).name || x.floorText || '층 미상') : '') + '</small>' + st + '</span>' + act + '</li>';
    };
    eq.innerHTML = '<div class="tx-wb-hd"><div><small>점검앱 측정 위치 기준 · 설비만 배치</small><b>' + esc(f ? f.name : c || '') + ' 점검 설비</b></div><button type="button" class="tx-wb-x" data-eq="close" aria-label="닫기">✕</button></div>' +
      '<div class="tx-wb-body">' +
      (gs.length ? '<p class="tx-wb-guide">점검 결과서의 <b>점검 위치</b>와 실 이름을 맞춰 그 실에 설비를 놓습니다. 실을 못 찾으면 「도면에서 실 지정」 후 도면의 실을 클릭하세요(다음부터 같은 위치는 자동).</p>' +
        '<div class="tx-eqp-sum"><span>배치됨 ' + cnt('done') + '</span><span>대기 ' + cnt('pend') + '</span><span>배치 가능 ' + cnt('ready') + '</span><span>실 못 찾음 ' + cnt('none') + '</span></div>' +
        '<div class="tx-wb-acts"><button type="button" class="tx-wb-btn tx-wb-pri" data-eq="all"' + (cnt('ready') ? '' : ' disabled') + '>배치 가능 ' + cnt('ready') + '개 모두 배치</button><label class="tx-wb-chk"><input type="checkbox" data-eq="scope"' + (eqAll ? ' checked' : '') + '> 모든 층 보기</label></div>' +
        (list.length ? '<ul class="tx-wb-list tx-eqp-list">' + list.map(rowH).join('') + '</ul>' : '<p class="tx-wb-empty">이 층의 측정 자료가 없습니다 · 「모든 층 보기」를 켜 보세요</p>')
        : '<p class="tx-wb-empty">점검 결과가 없습니다.<br>점검앱 결과서를 먼저 등록하세요' + (window.TWINX_STANDALONE ? '' : ' (측정 대시보드 → 측정 엑셀 등록)') + '.</p>' + (window.TWINX_STANDALONE && TX.pipe && TX.pipe.report ? '<div class="tx-wb-acts"><button type="button" class="tx-wb-btn tx-wb-pri" data-eq="report">점검 결과서 올리기</button></div>' : '')) +
      '</div>';
  }
  function onEquip(e) {
    var b = e.target.closest('[data-eq]'); if (!b) return; var a = b.getAttribute('data-eq'), k = b.getAttribute('data-k');
    if (a === 'scope') { eqAll = b.checked; renderEquip(); return; }
    if (a === 'close') { closeEquip(); return; }
    if (a === 'report') { closeEquip(); TX.pipe.report.open(); return; }
    var gs = groups(), x = k && gs.find(function (q) { return q.k === k; });
    if (a === 'all') placeGroups(gs.filter(function (q) { return q.state === 'ready' && (eqAll || q.floor === code() || !q.floor); }));
    else if (a === 'place' && x) placeGroups([x]);
    else if (a === 'show' && x && x.a) TX.select(x.a.id);
    else if (a === 'assign' && x) { if (TX.state.view !== '2d') TX.setState({ view: '2d' }); stopTool(); startTool('assign', { group: x, label: x.equip }); toast('「' + x.equip + '」(' + (x.loc || '') + ') 이 있는 실을 도면에서 클릭하세요', 'info'); }
    renderEquip();
  }

  /* Esc: 그리던 도구 끝내기 → 설비 패널 닫기 → 도구 리본 닫기 (뷰어가 바로 닫히지 않게) */
  (TX.escHooks = TX.escHooks || []).push(function (e) {
    if (!TX.state.open) return false;
    if (TX.report2 && TX.report2.active && TX.report2.active()) { var md = document.querySelector('.tx-rp-modal'); if (md) md.remove(); else TX.report2.close(); return true; } // 대시보드 창 먼저 닫기
    if (tool) { stopTool(); return true; }
    var gb = document.querySelector('.tx-wb-gbar [data-gb="off"]'); if (gb) { gb.click(); return true; } // 문·트레이·라이저 지정 중지
    var cc = document.querySelector('[data-wb="calcancel"]'); if (cc) { cc.click(); return true; } // 2점 맞춤 취소
    if (document.querySelector('.tx-view-2d .tx-wb-calbar') && quick() && TX.quick.tool) { TX.quick.tool('stop'); return true; }
    if (eq) { closeEquip(); return true; }
    if (rb) { toggle(false); return true; }
    return false;
  });
  if (TX.state.open) setTimeout(function () { fixView(); ensureBtn(); }, 50);
  TX.tools = { applyPending: function (t) { return applyPending(wipeFloors(t)); }, afterSaved: function () { afterSaved(pend()); }, hasPending: function () { return nPend() > 0 || !!(pend().wipe || []).length; }, assign: function (g) { if (TX.state.view !== '2d') TX.setState({ view: '2d' }); stopTool(); startTool('assign', { group: g, label: g.equip }); toast('「' + g.equip + '」(' + (g.loc || '') + ') 이 있는 실을 도면에서 클릭하세요', 'info'); }, clearPending: clearPending, delRoom: delRoom, delFloor: delFloor, open: function () { toggle(true); }, close: function () { toggle(false); }, run: run, groups: groups, pending: pend, place: placeGroups };
})();
