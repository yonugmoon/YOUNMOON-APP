/* ============================================================
   TwinX 78-datadel — ADMIN 「데이터 관리」 각 항목(시트) 상단에 「전체 삭제」 · 「시범 자료 삭제」
   · 01 건물층실: 실·층 전체 + 소속 설비·연결·이력·도면매핑(층이 없어지므로) + 트윈 도면 이미지
   · 02 설비마스터: 설비 전체 + 연결·점검이력(설비 ID 기준)          · 03 연결관계 / 04 점검이력 / 06 상태규칙: 그 시트만
   · 05 도면매핑: 「도면 전체 삭제」= 트윈 도면 이미지 전체 삭제 + 층별 도면 파일 경로·크기 초기화(ADMIN은 층마다 매핑 행 필수라 행은 유지)
   · 시범 자료 삭제: 건물 '시범 통신센터'(DEMO)·'시범 제조사' 설비와 그 연결·이력
   · 실행 전 확인창(대상 개수) → 복원용 백업 → ADMIN 「엑셀 등록 → 전체 교체 적용」 자동 진행 (71-reset adminSync.push)
   ============================================================ */
(function () {
  'use strict';
  var TX = window.TwinX;
  if (!TX || TX.dataDel || window.TWINX_STANDALONE) return;
  function toast(m, k) { TX.emit('toast', { msg: m, kind: k || 'info' }); }
  function s(v) { return v == null ? '' : String(v).trim(); }
  var KEYS = { '01': 'rooms', '02': 'assets', '03': 'links', '04': 'history', '05': 'maps', '06': 'rules' };
  var NAME = { rooms: '건물층실', assets: '설비마스터', links: '연결관계', history: '점검이력', maps: '도면매핑', rules: '상태규칙' };

  function tidy(t) {
    var ids = {}; t.assets.forEach(function (a) { ids[s(a.설비ID)] = 1; });
    t.links = t.links.filter(function (l) { return ids[s(l.출발설비ID)] && ids[s(l.도착설비ID)]; });
    t.history = t.history.filter(function (h) { return ids[s(h.설비ID)]; });
    var rooms = {}; t.rooms.forEach(function (r) { rooms[s(r.실코드)] = 1; });
    t.assets = t.assets.filter(function (a) { return rooms[s(a.소속실)]; });
    var used = {}; t.rooms.forEach(function (r) { used[s(r.층코드)] = 1; });
    t.maps = t.maps.filter(function (m) { return used[s(m.층코드)]; });
    return t;
  }
  function counts(t) { return { rooms: t.rooms.length, assets: t.assets.length, links: t.links.length, history: t.history.length, maps: t.maps.length, rules: (t.rules || []).length }; }
  function mapsChanged(a, b) { return JSON.stringify(a.maps) !== JSON.stringify(b.maps); }
  function diffText(a, b) { return Object.keys(NAME).filter(function (k) { return a[k] !== b[k]; }).map(function (k) { return NAME[k] + ' ' + (a[k] - b[k]) + '건'; }).join(' · '); }

  /** 시트 전체 삭제 계획 */
  function plan(key, t) {
    var o = JSON.parse(JSON.stringify(t));
    if (key === 'rooms') { o.rooms = []; o.assets = []; }
    else if (key === 'assets') o.assets = [];
    else if (key === 'maps') { // ADMIN은 실이 있는 층마다 매핑 행이 필요 → 행은 두고 도면 파일·크기만 초기화(실 범위에 맞춤)
      var ext = {}; o.rooms.forEach(function (r) { var c = s(r.층코드), e = ext[c] = ext[c] || [0, 0]; e[0] = Math.max(e[0], (+r.X || 0) + (+r.W || 0) + 1000); e[1] = Math.max(e[1], (+r.Y || 0) + (+r.H || 0) + 1000); });
      o.maps.forEach(function (m) { var e = ext[s(m.층코드)] || [10000, 8000]; m.도면파일경로 = ''; m.기준점X = 0; m.기준점Y = 0; m.축척 = 10; m.도면너비 = Math.max(100, Math.ceil(e[0] / 10)); m.도면높이 = Math.max(100, Math.ceil(e[1] / 10)); });
    }
    else o[key] = [];
    if (key !== 'rules') tidy(o);
    return o;
  }
  function isDemoRoom(r) { return /^DEMO$/i.test(s(r.건물코드)) || s(r.건물명) === '시범 통신센터'; }
  function planDemo(t) {
    var o = JSON.parse(JSON.stringify(t)), dr = {};
    o.rooms.forEach(function (r) { if (isDemoRoom(r)) dr[s(r.실코드)] = 1; });
    o.rooms = o.rooms.filter(function (r) { return !dr[s(r.실코드)]; });
    o.assets = o.assets.filter(function (a) { return !dr[s(a.소속실)] && s(a.제조사) !== '시범 제조사'; });
    return tidy(o);
  }
  function run(label, next, opt) {
    var S = TX.adminSync; if (!S || !S.raw || !S.push) { toast('저장 모듈이 없습니다', 'error'); return; }
    var t = S.raw(); if (!t) { toast('등록 자료를 읽지 못했습니다', 'error'); return; }
    var o = next(t), a = counts(t), b = counts(o), txt = diffText(a, b);
    if (!txt && opt && opt.maps && mapsChanged(t, o)) txt = '도면매핑 ' + o.maps.length + '개 층의 도면 파일·크기 초기화';
    var ul = opt && opt.drawings && TX.underlay ? TX.underlay.list().length : 0;
    if (!txt && !ul) { toast('삭제할 자료가 없습니다', 'info'); return; }
    if (!confirm(label + (opt && opt.note ? '\n' + opt.note : '') + '\n\n삭제 대상: ' + (txt || '없음') + (ul ? (txt ? ' · ' : '') + '트윈 도면 이미지 ' + ul + '장' : '') + '\n\n실행 전 복원용 백업을 이 브라우저에 보관합니다. 진행할까요?')) return;
    var dropImgs = function () { if (ul && TX.underlay && TX.underlay.clearAll) TX.underlay.clearAll(); };
    if (!txt) { dropImgs(); toast('트윈 도면 이미지 ' + ul + '장을 삭제했습니다', 'success'); return; }
    var go = function () { S.push(o, label + ' 중…', { autoApply: true, noPend: true, onDone: function (ok, err) { if (ok) { dropImgs(); if (opt && opt.clear && TX.tools && TX.tools.clearPending) TX.tools.clearPending(opt.clear); toast(label + ' 완료 · ' + txt + (ul ? ' · 도면 이미지 ' + ul + '장' : ''), 'success'); } else toast(label + ' 실패: ' + (err || '반영 오류'), 'error'); } }); };
    (S.backup ? S.backup(label + ' 전') : Promise.resolve()).then(go, go);
  }
  function delSheet(key) {
    var lab = key === 'maps' ? '도면 전체 삭제' : NAME[key] + ' 전체 삭제';
    var note = { rooms: '(실이 없어지므로 소속 설비·연결·점검이력·도면매핑과 트윈 도면 이미지도 함께 삭제)', assets: '(설비에 딸린 연결관계·점검이력도 함께 삭제)', maps: '(트윈에 올린 도면 이미지 삭제 · 층별 도면 파일 경로를 지우고 도면 크기를 실 범위에 맞춰 초기화 — 층마다 매핑 행이 필요해 행 자체는 남깁니다)' }[key] || '';
    run(lab, function (t) { return plan(key, t); }, { drawings: key === 'rooms' || key === 'maps', maps: key === 'maps', note: note, clear: key === 'rooms' ? 'all' : key === 'assets' ? 'assets' : null });
  }

  /* ---------- 「데이터 관리」 항목 상단 버튼 ---------- */
  function keyOf(head) { var st = head.querySelector('strong'); var m = st && /^(0[1-6])_/.exec(s(st.textContent)); return m ? KEYS[m[1]] : null; }
  function place() {
    var heads = document.querySelectorAll('main .content-panel > .panel-heading');
    Array.prototype.forEach.call(heads, function (h) {
      var key = keyOf(h), box = h.querySelector(':scope > .tx-dd');
      if (!key) { if (box) box.remove(); return; }
      if (box && box.getAttribute('data-k') === key) return;
      if (box) box.remove();
      box = document.createElement('div'); box.className = 'tx-dd'; box.setAttribute('data-k', key);
      var t = TX.adminSync && TX.adminSync.raw ? TX.adminSync.raw() : null;
      var demo = t && (t.rooms.some(isDemoRoom) || t.assets.some(function (a) { return s(a.제조사) === '시범 제조사'; }));
      box.innerHTML = (demo ? '<button type="button" class="tx-dd-btn tx-dd-demo" data-dd="demo" title="시범 통신센터(DEMO) 실·설비와 그 연결·이력만 삭제">시범 자료 삭제</button>' : '') +
        '<button type="button" class="tx-dd-btn" data-dd="sheet" title="' + NAME[key] + ' 시트의 모든 행 삭제">🗑 ' + NAME[key] + ' 전체 삭제</button>';
      box.addEventListener('click', function (e) { var b = e.target.closest('[data-dd]'); if (!b) return; e.stopPropagation(); if (b.getAttribute('data-dd') === 'demo') run('시범 자료 삭제 (시범 통신센터 실·설비·연결·이력)', planDemo, { clear: 'assets' }); else delSheet(key); });
      h.appendChild(box);
    });
  }
  var busy = false;
  new MutationObserver(function (ms) {
    if (busy) return; if (ms.every(function (m) { return m.target.closest && m.target.closest('.tx-dd,.tx-root'); })) return;
    busy = true; setTimeout(function () { busy = false; try { place(); } catch (e) { } }, 250);
  }).observe(document.body, { childList: true, subtree: true });
  setTimeout(place, 1500);

  TX.dataDel = { sheet: delSheet, demo: function () { run('시범 자료 삭제 (시범 통신센터 실·설비·연결·이력)', planDemo); }, plan: plan, planDemo: planDemo };
})();
