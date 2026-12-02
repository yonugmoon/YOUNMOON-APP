/* ============================================================
   TwinX 74-msdash — ADMIN 「측정 대시보드」 상단을 점검결과 대시보드(73-report) 방식으로 교체
   · ADMIN 측정 대시보드 탭이 보일 때: 기존 필터·지표 카드·차트(.ms-filters/.ms-source/.ms-kpis/.ms-charts)를 숨기고
     같은 자리에 점검결과 대시보드를 내장(TX.report2.create({inline, source:'inspection'}))
   · 수치는 ADMIN 측정 시트 행(source='inspection')만 집계 → ADMIN 화면·측정목록과 건수 일치
   · 머리 줄(측정 엑셀 등록·목록 내보내기), 대시보드/측정목록 탭, 하단 분석(건물별 접지저항·층별 분포·요약·연동)은 그대로
   · 「기존 화면」으로 언제든 원래 대시보드로 전환(설정 저장: localStorage twinx_msx_v1)
   · 풀스크린 관제(fs-on) 격자에서는 개요 영역(행 2~5)을 채우고, 하단 도크의 ①② 분석·요약 섹션(data-fs-sec)에서는 숨김
   · ADMIN 자료는 읽기 전용(TwinX.data.raw/refresh) — ADMIN IndexedDB 접근 없음
   ============================================================ */
(function () {
  'use strict';
  var TX = window.TwinX;
  if (!TX || window.TWINX_STANDALONE || !TX.report2 || !TX.report2.create || TX.msdash) return;
  var KEY = 'twinx_msx_v1';
  var on = true; // 「기존 화면」 전환 제거 (요청) — 콘솔 TwinX.msdash.off() 로만 임시 해제
  /* ADMIN 머리 줄의 사업장명·점검일 (예: <p>안양시청 <span>2026-08-10</span></p>) */
  function meta() {
    var p = document.querySelector('section.measurement-workspace .ms-heading p'); if (!p) return {};
    var sp = p.querySelector('span'), date = sp ? sp.textContent.trim() : ((p.textContent.match(/\d{4}-\d{2}-\d{2}/) || [])[0] || '');
    var site = p.textContent.replace(date, '').trim();
    return { site: site || null, date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null };
  }
  var host = null, bar = null, pill = null, sig = '', timer = null, lastFs = null;
  /* 풀스크린 관제(fs-on) 격자: 제목 줄(1행) 가운데 빈 칸에 도구 막대 배치 → 별도 머리 줄 없이 공간 절약 */
  function barEl() {
    var w = ws(); if (!w || !document.documentElement.classList.contains('fs-on')) { if (bar) { bar.remove(); bar = null; } return null; }
    if (!bar) bar = document.createElement('div');
    if (bar.parentNode !== w && !bar.classList.contains('is-inbody')) w.appendChild(bar);
    var em = w.querySelector(':scope > .ms-tabs .ms-embed'); bar.style.marginRight = (em ? em.offsetWidth + 22 : 14) + 'px'; // 「웹뷰 전용 화면」 링크를 가리지 않게
    return bar;
  }
  /* 제목 줄 빈 칸에 맞추기: 그대로 → 줄임(짧은 글자·CSV 숨김) → 그래도 넘치면 대시보드 본문 맨 위로 */
  function barFit(b, hostEl) {
    var w = ws(); if (!w || !b) return;
    b.classList.remove('is-compact', 'is-inbody');
    if (b.parentNode !== w) w.appendChild(b);
    var btns = Array.prototype.filter.call(w.querySelectorAll(':scope > .ms-tabs button'), function (x) { return x.offsetWidth > 0 && !x.closest('.tx-rp-tbar'); }), last = btns[btns.length - 1], em = w.querySelector(':scope > .ms-tabs .ms-embed');
    if (!last) return;
    var avail = (em ? em.getBoundingClientRect().left : w.getBoundingClientRect().right) - last.getBoundingClientRect().right - 40;
    if (b.scrollWidth <= avail) return;
    b.classList.add('is-compact'); if (b.scrollWidth <= avail) return;
    b.classList.remove('is-compact'); b.classList.add('is-inbody'); b.style.marginRight = ''; hostEl.insertBefore(b, hostEl.firstChild);
  }
  /* 요청: 이 화면 상단은 「측정 엑셀 등록」·「풀스크린 관제」만 → 도구 막대·머리 줄 없이, 깔끔한 발주처 보고 모드로 고정 */
  var inst = TX.report2.create({ inline: true, source: 'inspection', meta: meta, noHeader: true, pref: { mode: 'client', theme: 'light' } });

  function ws() { return document.querySelector('section.measurement-workspace'); }
  function isDash(w) { return !!(w && !w.classList.contains('mini-view') && w.querySelector(':scope > .ms-kpis')); }
  function signature() {
    try { var r = TX.data && TX.data.raw && TX.data.raw(); if (!r || !r.rows) return ''; var n = 0; r.rows.forEach(function (x) { n += String(x.판정 || '').length + String(x.측정값 || '').length; }); return r.rows.length + ':' + n; } catch (e) { return ''; }
  }
  function setOn(v) { on = v; document.documentElement.classList.toggle('tx-msx-off', !v); sync(true); }
  /* 「측정 엑셀 등록」을 상단 줄(「풀스크린 관제」 옆)으로: 대리 버튼이 ADMIN 원래 버튼(숨김)을 그대로 눌러 같은 동작 */
  var upBtn = null;
  function placeUpload() {
    var tools = document.querySelector('header .fs-tools'), fsb = tools && tools.querySelector(':scope > button[title^="풀스크린 관제"]');
    if (!tools) return;
    if (!upBtn) {
      upBtn = document.createElement('button'); upBtn.type = 'button'; upBtn.className = 'tx-msx-up'; upBtn.title = '측정 엑셀 등록 (점검 결과 엑셀 파일 올리기)';
      upBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg><span>측정 엑셀 등록</span>';
      upBtn.addEventListener('click', function () { var o = document.querySelector('section.measurement-workspace .ms-heading .ms-actions .ms-btn.primary'); if (o) o.click(); });
    }
    if (upBtn.parentNode !== tools || upBtn.nextElementSibling !== fsb) tools.insertBefore(upBtn, fsb || null);
  }
  /* 하단 도크: ADMIN 「개요·①·②·요약」 대신 「📊 통합 · 🗂 항목별」 (점검앱 측정 대시보드 방식) */
  var dock = null;
  function placeDock() {
    if (!dock) {
      dock = document.createElement('div'); dock.className = 'tx-msx-dock'; dock.setAttribute('role', 'tablist');
      dock.innerHTML = '<button type="button" data-v="1">📊 통합</button><button type="button" data-v="4">🗂 항목별</button>';
      dock.addEventListener('click', function (e) { var b = e.target.closest('button[data-v]'); if (!b) return; inst.setView(+b.getAttribute('data-v')); paintDock(); var h = host; if (h) { h.scrollTop = 0; if (h.parentNode) h.parentNode.scrollTop = 0; } });
      document.body.appendChild(dock);
    }
    paintDock();
  }
  function paintDock() { if (!dock) return; var v = inst.view ? inst.view() : 1; Array.prototype.forEach.call(dock.querySelectorAll('button'), function (b) { var on = +b.getAttribute('data-v') === (v === 4 ? 4 : 1); b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); }); }
  /* 측정목록: 「목록 내보내기」도 상단 줄로 (원래 버튼을 대신 누름) */
  var expBtn = null;
  function placeExport() {
    var tools = document.querySelector('header .fs-tools'), fsb = tools && tools.querySelector(':scope > button[title^="풀스크린 관제"]'); if (!tools) return;
    if (!expBtn) {
      expBtn = document.createElement('button'); expBtn.type = 'button'; expBtn.className = 'tx-msx-up tx-msx-exp'; expBtn.title = '목록 내보내기 (현재 필터의 측정목록 엑셀)';
      expBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg><span>목록 내보내기</span>';
      expBtn.addEventListener('click', function () { var o = Array.prototype.find.call(document.querySelectorAll('section.measurement-workspace .ms-heading .ms-actions .ms-btn'), function (x) { return /목록\s*내보내기/.test(x.textContent); }); if (o) o.click(); });
    }
    if (expBtn.parentNode !== tools || expBtn.nextElementSibling !== fsb) tools.insertBefore(expBtn, fsb || null);
  }
  /* 측정목록 표 머리(「측정값 데이터 n건 · ＋ 측정 추가」) → 「＋ 측정 추가」만 상단 줄로 */
  var addBtn = null;
  function placeAdd() {
    var tools = document.querySelector('header .fs-tools'), first = upBtn || expBtn || (tools && tools.querySelector(':scope > button[title^="풀스크린 관제"]')); if (!tools) return;
    var orig = Array.prototype.find.call(document.querySelectorAll('section.measurement-workspace .ms-panel-title button'), function (x) { return /측정\s*추가/.test(x.textContent); });
    if (!orig) { if (addBtn) { addBtn.remove(); addBtn = null; } return; } // 권한상 버튼이 없는 화면이면 만들지 않음
    if (!addBtn) {
      addBtn = document.createElement('button'); addBtn.type = 'button'; addBtn.className = 'tx-msx-up tx-msx-add'; addBtn.title = '측정 추가 (한 건 직접 입력)';
      addBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg><span>측정 추가</span>';
      addBtn.addEventListener('click', function () { var o = Array.prototype.find.call(document.querySelectorAll('section.measurement-workspace .ms-panel-title button'), function (x) { return /측정\s*추가/.test(x.textContent); }); if (o) o.click(); });
    }
    if (addBtn.parentNode !== tools || addBtn.nextElementSibling !== first) tools.insertBefore(addBtn, first || null);
  }
  function removeTop() { if (addBtn) { addBtn.remove(); addBtn = null; } if (upBtn) { upBtn.remove(); upBtn = null; } if (expBtn) { expBtn.remove(); expBtn = null; } if (info) { info.remove(); info = null; } }
  function removeUpload() { if (dock) { dock.remove(); dock = null; } }
  /* 제목 줄(측정 대시보드 · 파일명 · 점검일)을 상단 줄 이동 경로 옆으로 올리고 본문 제목 줄은 숨김 */
  var info = null;
  function placeInfo(extra) {
    var crumb = document.querySelector('.main > header > .crumb'); if (!crumb) return;
    var m = meta(), txt = [m.site, m.date, extra].filter(Boolean);
    if (!info) { info = document.createElement('span'); info.className = 'tx-msx-info'; }
    var html = txt.map(function (t, i) { return '<span class="' + (i ? 'd' : 'f') + '">' + t.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }) + '</span>'; }).join('');
    if (info.innerHTML !== html) info.innerHTML = html;
    if (info.previousElementSibling !== crumb) crumb.parentNode.insertBefore(info, crumb.nextSibling);
  }
  function removeHost() { removeUpload(); document.documentElement.classList.remove('tx-msx-page'); if (bar) { bar.remove(); bar = null; } if (host) { inst.unmount(); host.remove(); host = null; } var w = ws(); if (w) w.classList.remove('tx-msx-on'); }
  function showPill(show) {
    if (show && !pill) {
      pill = document.createElement('div'); pill.className = 'tx-msx-pill';
      pill.innerHTML = '<button type="button">새 점검결과 대시보드로 보기</button>';
      pill.querySelector('button').addEventListener('click', function () { setOn(true); });
      document.body.appendChild(pill);
    } else if (!show && pill) { pill.remove(); pill = null; }
  }
  /* 왼쪽 메뉴: 「디지털 트윈」 → 「설비 트윈」(ADMIN 설비 트윈만) + 별도 「2D·3D 도면」(트윈 뷰어) */
  var dwgBtn = null;
  function navFix() {
    var nav = document.querySelector('aside.sidebar nav'); if (!nav) return;
    var tw = Array.prototype.find.call(nav.querySelectorAll(':scope > button'), function (b) { return b !== dwgBtn && (b.getAttribute('data-tx-nav') === 'twin' || /디지털\s*트윈/.test(b.textContent)); });
    if (!tw) return;
    if (tw.getAttribute('data-tx-nav') !== 'twin') { tw.setAttribute('data-tx-nav', 'twin'); tw.title = '설비 트윈 (설비·연결 관계)'; }
    if (!dwgBtn) {
      dwgBtn = document.createElement('button'); dwgBtn.type = 'button'; dwgBtn.className = 'tx-nav-dwg'; dwgBtn.title = '2D·3D 도면 (층별 CAD 도면 · 입체 트윈)';
      dwgBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15"/><path d="M15 6v15"/></svg><span>2D·3D 도면</span>';
      dwgBtn.addEventListener('click', function (e) { e.stopPropagation(); if (TX.fusion && TX.fusion.docked && TX.fusion.docked()) TX.fusion.undock(true); TX.open({ view: '2d' }); });
    }
    if (dwgBtn.parentNode !== nav || dwgBtn.previousElementSibling !== tw) nav.insertBefore(dwgBtn, tw.nextSibling);
    if (TX.fusion && TX.fusion.docked && TX.fusion.docked() && !document.documentElement.classList.contains('tx-allow-dock')) TX.fusion.undock(true);
    // 이동 경로·화면 제목도 「설비 트윈」으로 (글자 노드만 바꿈)
    [document.querySelector('.main > header > .crumb')].concat(Array.prototype.slice.call(document.querySelectorAll('.main > main h1, .main > main h2'))).forEach(function (root) {
      if (!root) return; var wk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
      while ((n = wk.nextNode())) { if (/^\s*(설비\s*)?디지털\s*트윈\s*$/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/(설비\s*)?디지털\s*트윈/, '설비 트윈'); }
    }); // 설비 트윈 화면에는 2D·3D 를 끼워 넣지 않음
  }
  /* 목록 화면(설비 목록·설비 트윈·점검 이력·QR 자산·데이터 관리): 제목 줄·현황 카드 → 상단 한 줄 (현황 칩 + 화면 버튼) */
  var topActs = null, topMet = null, topSig = '';
  function pageHeading() { var m = document.querySelector('.main > main'); return m && !m.querySelector('section.measurement-workspace') ? m.querySelector(':scope > .page-heading') : null; }
  function origActs() { return Array.prototype.slice.call(document.querySelectorAll('.main > main > .page-heading .heading-actions > button')); }
  function origMetrics() { return Array.prototype.slice.call(document.querySelectorAll('.main > main > section.metrics > button.metric')); }
  var MET_LAB = { green: '정상', amber: '주의', red: '이상' };
  function topFix() {
    var ph = pageHeading(), on = !!ph, html = document.documentElement;
    if (html.classList.contains('tx-pg-compact') !== on) html.classList.toggle('tx-pg-compact', on);
    if (!on) { if (topActs) { topActs.remove(); topActs = null; } if (topMet) { topMet.remove(); topMet = null; } topSig = ''; return; }
    var acts = origActs(), mets = origMetrics();
    var sig = acts.map(function (b) { return b.textContent.trim() + (b.className || ''); }).join('|') + '#' + mets.map(function (b) { return b.className + (b.textContent.match(/\d+/) || [''])[0]; }).join('|');
    var tools = document.querySelector('header .fs-tools'), crumb = document.querySelector('.main > header > .crumb'); if (!tools || !crumb) return;
    if (!topActs) { topActs = document.createElement('span'); topActs.className = 'tx-top-acts'; topActs.addEventListener('click', function (e) { var b = e.target.closest('button[data-i]'); if (!b) return; var o = origActs()[+b.getAttribute('data-i')]; if (o) o.click(); }); }
    if (!topMet) { topMet = document.createElement('span'); topMet.className = 'tx-top-met'; topMet.addEventListener('click', function (e) { var b = e.target.closest('button[data-i]'); if (!b) return; var o = origMetrics()[+b.getAttribute('data-i')]; if (o) o.click(); }); }
    if (sig !== topSig) {
      topSig = sig;
      topActs.innerHTML = acts.map(function (b, i) { return '<button type="button" data-i="' + i + '" class="tx-top-btn' + (/primary/.test(b.className) ? ' tx-top-pri' : '') + '" title="' + b.textContent.trim().replace(/"/g, '') + '">' + b.innerHTML + '</button>'; }).join('');
      topMet.innerHTML = mets.map(function (b, i) { var k = (b.className.match(/\b(green|amber|red)\b/) || [])[1], n = (b.textContent.match(/\d+/) || ['0'])[0]; return '<button type="button" data-i="' + i + '" class="tx-top-chip ' + (k || 'all') + (/\b(active|on|selected)\b/.test(b.className) ? ' on' : '') + '" title="' + b.textContent.trim().replace(/"/g, '').slice(0, 40) + '"><i></i>' + (MET_LAB[k] || '등록') + ' <b>' + n + '</b></button>'; }).join('');
    }
    var fsb = tools.querySelector(':scope > button[title^="풀스크린 관제"]');
    if (topActs.parentNode !== tools || topActs.nextElementSibling !== fsb) tools.insertBefore(topActs, fsb || null);
    if (topMet.previousElementSibling !== crumb) crumb.parentNode.insertBefore(topMet, crumb.nextSibling);
  }
  function sync(force) {
    navFix(); topFix();
    var w = ws(), dash = isDash(w), fsNow = document.documentElement.classList.contains('fs-on');
    if (fsNow !== lastFs) { lastFs = fsNow; force = true; } // 풀스크린 ↔ 기본 보기 전환 시 도구 막대 위치 다시 계산
    showPill(false);
    var listMode = !!(w && !dash && !w.classList.contains('mini-view') && w.querySelector(':scope > .ms-filters'));
    if (document.documentElement.classList.contains('tx-msl-page') !== listMode) document.documentElement.classList.toggle('tx-msl-page', listMode);
    if (listMode) { // 측정목록: 제목 줄·건수 줄 → 상단 한 줄
      removeHost(); placeUpload(); placeExport(); placeAdd();
      var src = w.querySelector(':scope > .ms-source'), cnt = src ? ((src.textContent.match(/원본\s*[\d,]+건\s*\/\s*현재\s*[\d,]+건/) || [])[0] || '') : '';
      placeInfo(cnt); return;
    }
    if (!dash || !on) { removeHost(); removeTop(); return; }
    if (expBtn) { expBtn.remove(); expBtn = null; } if (addBtn) { addBtn.remove(); addBtn = null; }
    w.classList.add('tx-msx-on'); document.documentElement.classList.add('tx-msx-page'); placeUpload(); placeInfo(); placeDock(); if (bar) { bar.remove(); bar = null; }
    var charts = w.querySelector(':scope > .ms-charts') || w.querySelector(':scope > .ms-kpis');
    if (!host) { host = document.createElement('div'); host.className = 'tx-rp tx-rp-inline'; }
    if (host.previousElementSibling !== charts) charts.parentNode.insertBefore(host, charts.nextSibling);
    var s = signature();
    if (force || s !== sig || !inst.active()) {
      if (s !== sig && sig && TX.data && TX.data.refresh) { try { TX.data.refresh(true); } catch (e) { } } // ADMIN 자료가 바뀌면 트윈 모델 갱신
      sig = s; inst.mountInline(host);
    }
  }
  function schedule() { if (timer) return; timer = setTimeout(function () { timer = null; sync(false); }, 250); } // 스로틀: 잦은 DOM 변경에도 주기적으로 실행

  function start() {
    document.documentElement.classList.add('tx-adm-clean'); // 모든 ADMIN 화면 상단 정리 (74-msdash.css)
    var root = document.body; // ADMIN 이 #root 를 다시 만들 수 있어 body 전체 관찰
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) { var t = list[i].target; if (host && (host === t || host.contains(t))) continue; if (bar && (bar === t || bar.contains(t))) continue; if (upBtn && (upBtn === t || upBtn.contains(t))) continue; if (expBtn && (expBtn === t || expBtn.contains(t))) continue; if (addBtn && (addBtn === t || addBtn.contains(t))) continue; if (dwgBtn && (dwgBtn === t || dwgBtn.contains(t))) continue; if (topActs && (topActs === t || topActs.contains(t))) continue; if (topMet && (topMet === t || topMet.contains(t))) continue; if (info && (info === t || info.contains(t))) continue; if (dock && (dock === t || dock.contains(t))) continue; if (pill && pill.contains(t)) continue; schedule(); return; } // 내 화면 변경은 무시
    }).observe(root, { childList: true, subtree: true });
    new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    TX.on('model', function () { if (host && inst.active()) inst.render(); });
    sync(true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else setTimeout(start, 0);

  TX.msdash = { on: function () { setOn(true); }, off: function () { setOn(false); }, active: function () { return !!host; }, sync: function () { sync(true); } };
})();
