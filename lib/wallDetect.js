/*!
 * wallDetect.js — 2D 도면 이미지에서 벽체·실(room)·개구부를 자동 인식하는 엔진
 * 외부 라이브러리 없이 동작 (오프라인 PWA 대응). 브라우저 메인 스레드 / Web Worker / Node 모두 사용 가능.
 *
 *   const r = WallDetect.detect(imageData, { mode: 'auto' });
 *   r.walls    → [{ id, x1, y1, x2, y2, t }]            (원본 이미지 픽셀 좌표, t = 벽 두께 px)
 *   r.rooms    → [{ id, poly:[[x,y],...], area, cx, cy }]
 *   r.openings → [{ id, x1, y1, x2, y2 }]               (문·통로로 보이는 벽 끊김)
 *   r.mode     → 'paper' | 'light' | 'dark'             (자동 판별된 도면 종류)
 *
 * 처리 순서: 흑백 변환 → 바탕 판별(어두운 CAD는 반전) → 조명·그림자 보정 → 선 추출
 *          → 이중선 벽 병합(closing) → 얇은 선·글자 제거(opening) → 골격선 → 직선화
 *          → 수평·수직 정렬과 모서리 연결 → 실 영역 분할 → 개구부 후보
 */
(function (root) {
  'use strict';

  var DEFAULTS = {
    workSide: 1400,     // 내부 처리 해상도(긴 변 px)
    mode: 'auto',       // 'auto' | 'paper' | 'light' | 'dark'
    ink: 0.74,          // 선 감도 (바탕 대비 밝기 비율, 높을수록 흐린 선까지 잡음)
    merge: 'auto',      // 이중선 병합 반경(px, workSide 기준)
    minThick: 'auto',   // 벽으로 인정할 최소 두께 반경(px)
    colorReject: 70,    // 채도가 높은 색(빨간 표시, 소화기 아이콘 등)은 벽에서 제외
    snapDeg: 6,         // 이 각도 이내면 수평/수직으로 맞춤
    rooms: true,
    openings: true
  };

  /* ------------------------------------------------------------ 기본 연산 */

  // van Herk / Gil-Werman 1D max/min 필터 (O(n)). 양 끝 r개는 직접 계산
  function runFilter1D(src, dst, n, stride, offset, r, isMax, buf1, buf2) {
    var k = 2 * r + 1, i, j, v, a, b;
    for (i = 0; i < n; i++) {
      v = src[offset + i * stride];
      buf1[i] = (i % k === 0) ? v : (isMax ? (v > buf1[i - 1] ? v : buf1[i - 1]) : (v < buf1[i - 1] ? v : buf1[i - 1]));
    }
    for (i = n - 1; i >= 0; i--) {
      v = src[offset + i * stride];
      buf2[i] = (i === n - 1 || (i + 1) % k === 0) ? v : (isMax ? (v > buf2[i + 1] ? v : buf2[i + 1]) : (v < buf2[i + 1] ? v : buf2[i + 1]));
    }
    for (i = 0; i < n; i++) {
      if (i - r >= 0 && i + r < n) {
        a = buf2[i - r]; b = buf1[i + r];
        dst[offset + i * stride] = isMax ? (a > b ? a : b) : (a < b ? a : b);
      } else {
        var s0 = Math.max(0, i - r), e0 = Math.min(n - 1, i + r), m = src[offset + s0 * stride];
        for (j = s0 + 1; j <= e0; j++) { v = src[offset + j * stride]; if (isMax ? v > m : v < m) m = v; }
        dst[offset + i * stride] = m;
      }
    }
  }

  function filter2D(src, W, H, r, isMax, Ctor) {
    if (r <= 0) return new Ctor(src);
    var tmp = new Ctor(W * H), out = new Ctor(W * H);
    var bufLen = Math.max(W, H), b1 = new Float32Array(bufLen), b2 = new Float32Array(bufLen), y, x;
    for (y = 0; y < H; y++) runFilter1D(src, tmp, W, 1, y * W, r, isMax, b1, b2);
    for (x = 0; x < W; x++) runFilter1D(tmp, out, H, W, x, r, isMax, b1, b2);
    return out;
  }
  function dilate(m, W, H, r) { return filter2D(m, W, H, r, true, Uint8Array); }
  function erode(m, W, H, r) { return filter2D(m, W, H, r, false, Uint8Array); }

  function boxBlur(src, W, H, r) {
    // 적분 영상 기반 평균 필터
    var I = new Float64Array((W + 1) * (H + 1)), x, y;
    for (y = 0; y < H; y++) {
      var row = 0;
      for (x = 0; x < W; x++) { row += src[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + row; }
    }
    var out = new Float32Array(W * H);
    for (y = 0; y < H; y++) {
      var y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
      for (x = 0; x < W; x++) {
        var x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1);
        var s = I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0];
        out[y * W + x] = s / ((x1 - x0) * (y1 - y0));
      }
    }
    return out;
  }

  // 체임퍼(3-4) 거리 변환: 전경 픽셀에서 가장 가까운 배경까지 거리(px)
  function distance(m, W, H) {
    var INF = 1e9, d = new Float32Array(W * H), x, y, i, v;
    for (i = 0; i < W * H; i++) d[i] = m[i] ? INF : 0;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x; if (!d[i]) continue; v = d[i];
      if (x > 0) v = Math.min(v, d[i - 1] + 3); else v = Math.min(v, 3);
      if (y > 0) {
        v = Math.min(v, d[i - W] + 3);
        if (x > 0) v = Math.min(v, d[i - W - 1] + 4);
        if (x < W - 1) v = Math.min(v, d[i - W + 1] + 4);
      } else v = Math.min(v, 3);
      d[i] = v;
    }
    for (y = H - 1; y >= 0; y--) for (x = W - 1; x >= 0; x--) {
      i = y * W + x; if (!d[i]) continue; v = d[i];
      if (x < W - 1) v = Math.min(v, d[i + 1] + 3); else v = Math.min(v, 3);
      if (y < H - 1) {
        v = Math.min(v, d[i + W] + 3);
        if (x < W - 1) v = Math.min(v, d[i + W + 1] + 4);
        if (x > 0) v = Math.min(v, d[i + W - 1] + 4);
      } else v = Math.min(v, 3);
      d[i] = v;
    }
    for (i = 0; i < W * H; i++) d[i] /= 3;
    return d;
  }

  // 연결 요소 라벨링 (8방향), 각 요소의 면적·외접 사각형 반환
  function label(m, W, H, conn8) {
    var lab = new Int32Array(W * H), comps = [], stack = new Int32Array(W * H), n = 0, i;
    for (i = 0; i < W * H; i++) {
      if (!m[i] || lab[i]) continue;
      n++;
      var c = { id: n, area: 0, x0: W, y0: H, x1: 0, y1: 0, border: false, sx: 0, sy: 0 };
      var sp = 0; stack[sp++] = i; lab[i] = n;
      while (sp) {
        var p = stack[--sp], px = p % W, py = (p - px) / W;
        c.area++; c.sx += px; c.sy += py;
        if (px < c.x0) c.x0 = px; if (px > c.x1) c.x1 = px; if (py < c.y0) c.y0 = py; if (py > c.y1) c.y1 = py;
        if (px === 0 || py === 0 || px === W - 1 || py === H - 1) c.border = true;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue; if (!conn8 && dx && dy) continue;
          var qx = px + dx, qy = py + dy; if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue;
          var q = qy * W + qx; if (m[q] && !lab[q]) { lab[q] = n; stack[sp++] = q; }
        }
      }
      comps.push(c);
    }
    return { lab: lab, comps: comps };
  }

  // Zhang-Suen 세선화
  function thin(m, W, H) {
    var s = new Uint8Array(m), changed = true, del = [], x, y, i;
    for (x = 0; x < W; x++) { s[x] = 0; s[(H - 1) * W + x] = 0; }
    for (y = 0; y < H; y++) { s[y * W] = 0; s[y * W + W - 1] = 0; }
    while (changed) {
      changed = false;
      for (var pass = 0; pass < 2; pass++) {
        del.length = 0;
        for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
          i = y * W + x; if (!s[i]) continue;
          var p2 = s[i - W], p3 = s[i - W + 1], p4 = s[i + 1], p5 = s[i + W + 1], p6 = s[i + W], p7 = s[i + W - 1], p8 = s[i - 1], p9 = s[i - W - 1];
          var B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9; if (B < 2 || B > 6) continue;
          var A = (!p2 && p3) + (!p3 && p4) + (!p4 && p5) + (!p5 && p6) + (!p6 && p7) + (!p7 && p8) + (!p8 && p9) + (!p9 && p2);
          if (A !== 1) continue;
          if (pass === 0) { if (p2 && p4 && p6) continue; if (p4 && p6 && p8) continue; }
          else { if (p2 && p4 && p8) continue; if (p2 && p6 && p8) continue; }
          del.push(i);
        }
        for (var k = 0; k < del.length; k++) s[del[k]] = 0;
        if (del.length) changed = true;
      }
    }
    return s;
  }

  function dp(pts, eps) {
    if (pts.length < 3) return pts.slice();
    var keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
    var st = [[0, pts.length - 1]];
    while (st.length) {
      var seg = st.pop(), a = seg[0], b = seg[1], ax = pts[a][0], ay = pts[a][1], bx = pts[b][0], by = pts[b][1];
      var dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, best = -1, bi = -1;
      for (var i = a + 1; i < b; i++) {
        var d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / L;
        if (d > best) { best = d; bi = i; }
      }
      if (best > eps) { keep[bi] = 1; st.push([a, bi], [bi, b]); }
    }
    var out = []; for (var j = 0; j < pts.length; j++) if (keep[j]) out.push(pts[j]);
    return out;
  }

  // 닫힌 경계선 단순화: 시작점에서 가장 먼 점으로 둘로 나눠 각각 DP
  function dpClosed(pts, eps) {
    if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts = pts.slice(0, -1);
    if (pts.length < 4) return pts;
    var far = 0, fd = -1;
    for (var i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]); if (d > fd) { fd = d; far = i; } }
    var a = dp(pts.slice(0, far + 1), eps), b = dp(pts.slice(far).concat([pts[0]]), eps);
    return a.concat(b.slice(1, -1));
  }

  var N8 = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]]; // 4방향 우선

  // 골격선을 경로(polyline)들로 추적
  function trace(sk, W, H) {
    var x, y, i, k;
    function on(px, py) { return px >= 0 && py >= 0 && px < W && py < H && sk[py * W + px]; }
    // crossing number 로 끝점(1)/분기점(>=3) 판별
    var node = new Uint8Array(W * H);
    var ring = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
    for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
      i = y * W + x; if (!sk[i]) continue;
      var cn = 0, cnt = 0;
      for (k = 0; k < 8; k++) {
        var a = on(x + ring[k][0], y + ring[k][1]), b = on(x + ring[(k + 1) % 8][0], y + ring[(k + 1) % 8][1]);
        if (!a && b) cn++; if (a) cnt++;
      }
      if (cn !== 2 || cnt === 1) node[i] = 1;
    }
    var used = new Uint8Array(W * H), paths = [];
    function walk(sx, sy, nx, ny) {
      var path = [[sx, sy]], px = sx, py = sy, cx = nx, cy = ny, guard = 0;
      while (guard++ < 200000) {
        path.push([cx, cy]);
        var ci = cy * W + cx;
        if (node[ci] && !(cx === sx && cy === sy && path.length < 3)) break;
        used[ci] = 1;
        var found = false;
        for (k = 0; k < 8; k++) {
          var qx = cx + N8[k][0], qy = cy + N8[k][1];
          if (!on(qx, qy) || (qx === px && qy === py)) continue;
          var qi = qy * W + qx;
          if (node[qi] && path.length > 2 && !(qx === path[path.length - 2][0] && qy === path[path.length - 2][1])) { px = cx; py = cy; cx = qx; cy = qy; found = true; break; }
          if (!used[qi] && !node[qi]) { px = cx; py = cy; cx = qx; cy = qy; found = true; break; }
        }
        if (!found) break;
        if (cx === sx && cy === sy) { path.push([cx, cy]); break; }
      }
      return path;
    }
    for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
      i = y * W + x; if (!sk[i] || !node[i]) continue;
      for (k = 0; k < 8; k++) {
        var qx = x + N8[k][0], qy = y + N8[k][1], qi = qy * W + qx;
        if (!on(qx, qy) || used[qi] || node[qi]) continue;
        paths.push(walk(x, y, qx, qy));
      }
    }
    // 노드 없이 닫힌 고리
    for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
      i = y * W + x; if (!sk[i] || used[i] || node[i]) continue;
      used[i] = 1;
      for (k = 0; k < 8; k++) {
        var rx = x + N8[k][0], ry = y + N8[k][1];
        if (on(rx, ry) && !used[ry * W + rx]) { paths.push(walk(x, y, rx, ry)); break; }
      }
    }
    return paths;
  }

  /* ------------------------------------------------------------ 기하 후처리 */

  function segLen(s) { return Math.hypot(s.x2 - s.x1, s.y2 - s.y1); }
  function angleOf(s) { var a = Math.atan2(s.y2 - s.y1, s.x2 - s.x1) * 180 / Math.PI; if (a < 0) a += 180; if (a >= 180) a -= 180; return a; }

  function snapAxis(segs, deg) {
    segs.forEach(function (s) {
      var a = angleOf(s);
      if (a < deg || a > 180 - deg) { var y = (s.y1 + s.y2) / 2; s.y1 = s.y2 = y; if (s.x1 > s.x2) { var t = s.x1; s.x1 = s.x2; s.x2 = t; } s.o = 'h'; }
      else if (Math.abs(a - 90) < deg) { var x = (s.x1 + s.x2) / 2; s.x1 = s.x2 = x; if (s.y1 > s.y2) { var u = s.y1; s.y1 = s.y2; s.y2 = u; } s.o = 'v'; }
      else s.o = 'd';
    });
    return segs;
  }

  // 같은 선 위에서 겹치거나 가까운 수평/수직 선분 병합
  function mergeCollinear(segs, gapTol) {
    var out = segs.filter(function (s) { return s.o === 'd'; });
    ['h', 'v'].forEach(function (o) {
      var list = segs.filter(function (s) { return s.o === o; }).map(function (s) {
        return o === 'h' ? { c: s.y1, a: s.x1, b: s.x2, t: s.t, w: segLen(s) } : { c: s.x1, a: s.y1, b: s.y2, t: s.t, w: segLen(s) };
      });
      list.sort(function (p, q) { return p.c - q.c; });
      var groups = [];
      list.forEach(function (s) {
        var g = groups.length ? groups[groups.length - 1] : null;
        var tol = Math.max(2, s.t * 0.6);
        if (g && Math.abs(s.c - g.c) <= tol) { g.items.push(s); g.c = (g.c * g.w + s.c * s.w) / (g.w + s.w); g.w += s.w; }
        else groups.push({ c: s.c, w: s.w, items: [s] });
      });
      groups.forEach(function (g) {
        g.items.sort(function (p, q) { return p.a - q.a; });
        var cur = null;
        g.items.forEach(function (s) {
          if (cur && s.a <= cur.b + Math.max(gapTol, s.t)) { cur.b = Math.max(cur.b, s.b); cur.tw += s.t * s.w; cur.w += s.w; }
          else { if (cur) push(cur); cur = { a: s.a, b: s.b, tw: s.t * s.w, w: s.w }; }
        });
        if (cur) push(cur);
        function push(c) {
          var t = c.tw / (c.w || 1);
          out.push(o === 'h' ? { x1: c.a, y1: g.c, x2: c.b, y2: g.c, t: t, o: 'h' } : { x1: g.c, y1: c.a, x2: g.c, y2: c.b, t: t, o: 'v' });
        }
      });
    });
    return out;
  }

  function lineIntersect(a, b) {
    var x1 = a.x1, y1 = a.y1, x2 = a.x2, y2 = a.y2, x3 = b.x1, y3 = b.y1, x4 = b.x2, y4 = b.y2;
    var den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(den) < 1e-9) return null;
    var t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
    var u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / den;
    return { x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1), t: t, u: u };
  }

  // 끝점을 다른 벽과의 교차점(L·T 모서리)으로 연장/절단
  function joinEnds(segs, tolBase) {
    for (var pass = 0; pass < 2; pass++) {
      segs.forEach(function (s, i) {
        [0, 1].forEach(function (end) {
          var ex = end ? s.x2 : s.x1, ey = end ? s.y2 : s.y1, L = segLen(s), best = null;
          segs.forEach(function (o, j) {
            if (i === j) return;
            var p = lineIntersect(s, o); if (!p) return;
            var tol = Math.max(tolBase, (s.t + o.t) * 0.9);
            var oL = segLen(o) || 1;
            if (p.u < -tol / oL || p.u > 1 + tol / oL) return;           // 상대 벽 범위 밖
            var d = Math.hypot(p.x - ex, p.y - ey);
            if (d > tol) return;
            var tt = end ? p.t : 1 - p.t;                                   // 너무 많이 잘라먹지 않기
            if (tt < 0.5) return;
            if (!best || d < best.d) best = { d: d, x: p.x, y: p.y };
          });
          if (best) { if (end) { s.x2 = best.x; s.y2 = best.y; } else { s.x1 = best.x; s.y1 = best.y; } }
        });
      });
    }
    // 남은 가까운 끝점끼리 하나로 모으기
    var ends = [];
    segs.forEach(function (s) { ends.push({ s: s, e: 0 }, { s: s, e: 1 }); });
    function gx(p) { return p.e ? p.s.x2 : p.s.x1; } function gy(p) { return p.e ? p.s.y2 : p.s.y1; }
    for (var a = 0; a < ends.length; a++) for (var b = a + 1; b < ends.length; b++) {
      var A = ends[a], B = ends[b]; if (A.s === B.s) continue;
      var tol = Math.max(tolBase * 0.6, (A.s.t + B.s.t) * 0.5);
      if (Math.hypot(gx(A) - gx(B), gy(A) - gy(B)) > tol) continue;
      var mx = (gx(A) + gx(B)) / 2, my = (gy(A) + gy(B)) / 2;
      [A, B].forEach(function (P) {
        var s = P.s;
        if (s.o === 'h') my = s.y1; if (s.o === 'v') mx = s.x1;
      });
      [A, B].forEach(function (P) { if (P.e) { P.s.x2 = P.s.o === 'v' ? P.s.x2 : mx; P.s.y2 = P.s.o === 'h' ? P.s.y2 : my; } else { P.s.x1 = P.s.o === 'v' ? P.s.x1 : mx; P.s.y1 = P.s.o === 'h' ? P.s.y1 : my; } });
    }
    return segs;
  }

  function rasterSegs(segs, W, H, extra) {
    var m = new Uint8Array(W * H);
    segs.forEach(function (s) {
      var r = Math.max(1, s.t / 2 + (extra || 0)), L = segLen(s), n = Math.max(1, Math.ceil(L)), k;
      var x0 = Math.floor(Math.min(s.x1, s.x2) - r), x1 = Math.ceil(Math.max(s.x1, s.x2) + r);
      var y0 = Math.floor(Math.min(s.y1, s.y2) - r), y1 = Math.ceil(Math.max(s.y1, s.y2) + r);
      var dx = s.x2 - s.x1, dy = s.y2 - s.y1, LL = dx * dx + dy * dy || 1;
      for (var y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (var x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
        var t = ((x - s.x1) * dx + (y - s.y1) * dy) / LL; t = t < 0 ? 0 : t > 1 ? 1 : t;
        var ex = s.x1 + t * dx - x, ey = s.y1 + t * dy - y;
        if (ex * ex + ey * ey <= r * r) m[y * W + x] = 1;
      }
    });
    return m;
  }

  // 라벨 영역의 바깥 경계선을 따라가 다각형으로
  function contour(lab, W, H, id, sx, sy) {
    var dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
    function inside(x, y) { return x >= 0 && y >= 0 && x < W && y < H && lab[y * W + x] === id; }
    var pts = [[sx, sy]], cx = sx, cy = sy, dir = 7, guard = 0;
    do {
      var found = false;
      for (var k = 0; k < 8; k++) {
        var d = (dir + 6 + k) % 8, nx = cx + dirs[d][0], ny = cy + dirs[d][1];
        if (inside(nx, ny)) { cx = nx; cy = ny; dir = d; found = true; break; }
      }
      if (!found) break;
      pts.push([cx, cy]);
    } while ((cx !== sx || cy !== sy) && guard++ < W * H);
    return pts;
  }

  function polyArea(p) { var a = 0; for (var i = 0; i < p.length; i++) { var j = (i + 1) % p.length; a += p[i][0] * p[j][1] - p[j][0] * p[i][1]; } return Math.abs(a) / 2; }

  /* ------------------------------------------------------------ 실(room) 분할: 벽 + 개구부를 막은 뒤 빈 공간을 영역으로 */
    // 7) 실(room) 분할: 벽 + 개구부를 막은 뒤 빈 공간을 영역으로
  function roomsFrom(segs, openings, W, H, L) {
    var rooms = [], k, x, y;
    if (segs.length) {
      var closeR = Math.round(L * 0.03);
      var barrier = rasterSegs(segs.concat(openings.map(function (q) { return { x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2, t: q.t }; })), W, H, 0);
      var fat = dilate(barrier, W, H, closeR);
      var freeM = new Uint8Array(W * H);
      for (k = 0; k < W * H; k++) freeM[k] = fat[k] ? 0 : 1;
      var rl = label(freeM, W, H, false), minRoom = L * L * 0.0018;
      var lab = rl.lab, valid = {};
      rl.comps.forEach(function (c) { if (c.area >= minRoom * 0.4) valid[c.id] = c; });
      for (k = 0; k < W * H; k++) if (lab[k] && !valid[lab[k]]) lab[k] = 0;
      // 벽 쪽으로 다시 확장(벽에 닿을 때까지)
      var q2 = [], dist2 = new Int32Array(W * H).fill(-1);
      for (k = 0; k < W * H; k++) if (lab[k]) { q2.push(k); dist2[k] = 0; }
      for (var h = 0; h < q2.length; h++) {
        var pi = q2[h], pxx = pi % W, pyy = (pi - pxx) / W;
        if (dist2[pi] >= closeR) continue;
        var nb = [pi - 1, pi + 1, pi - W, pi + W], okx = [pxx > 0, pxx < W - 1, pyy > 0, pyy < H - 1];
        for (var z = 0; z < 4; z++) {
          if (!okx[z]) continue; var qq = nb[z];
          if (lab[qq] || barrier[qq]) continue;
          lab[qq] = lab[pi]; dist2[qq] = dist2[pi] + 1; q2.push(qq);
        }
      }
      // 외곽(건물 밖) 영역 제거: 경계선 중 이미지 테두리에 닿는 비율이 큰 영역
      var perim = {}, edge = {};
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        var li = lab[y * W + x]; if (!li) continue;
        var onEdge = x === 0 || y === 0 || x === W - 1 || y === H - 1;
        if (onEdge || lab[y * W + x - 1] !== li || lab[y * W + x + 1] !== li || lab[(y - 1) * W + x] !== li || lab[(y + 1) * W + x] !== li) {
          perim[li] = (perim[li] || 0) + 1; if (onEdge) edge[li] = (edge[li] || 0) + 1;
        }
      }
      var touch = {};
      Object.keys(perim).forEach(function (id) { if ((edge[id] || 0) / perim[id] > 0.12) touch[id] = 1; });
      Object.keys(valid).forEach(function (id) {
        id = +id; if (touch[id]) return;
        var c = valid[id], area = 0, sx = 0, sy = 0, fx = -1, fy = -1;
        for (var yy2 = c.y0 - closeR; yy2 <= c.y1 + closeR; yy2++) {
          if (yy2 < 0 || yy2 >= H) continue;
          for (var xx2 = c.x0 - closeR; xx2 <= c.x1 + closeR; xx2++) {
            if (xx2 < 0 || xx2 >= W) continue;
            if (lab[yy2 * W + xx2] === id) { area++; sx += xx2; sy += yy2; if (fx < 0) { fx = xx2; fy = yy2; } }
          }
        }
        if (area < minRoom || fx < 0) return;
        var poly = dpClosed(contour(lab, W, H, id, fx, fy), Math.max(2, L * 0.003));
        if (poly.length < 3) return;
        // 비어 있는 공간이 넓게 퍼진 경우(건물 바깥이 막혀 생긴 영역) 제외: 면적이 전체의 60% 초과
        if (area > W * H * 0.6) return;
        rooms.push({ poly: poly, area: area, cx: sx / area, cy: sy / area });
      });
      rooms.sort(function (a, b) { return a.cy - b.cy || a.cx - b.cx; });
    }
    return rooms;
  }

  /* ------------------------------------------------------------ 메인 */

  function detect(img, opts) {
    var o = {}, k;
    for (k in DEFAULTS) o[k] = DEFAULTS[k];
    for (k in (opts || {})) if (opts[k] !== undefined && opts[k] !== null && opts[k] !== '') o[k] = opts[k];
    var t0 = Date.now();
    var SW = img.width, SH = img.height, src = img.data;
    var sc = o.workSide / Math.max(SW, SH);
    var W = Math.max(8, Math.round(SW * sc)), H = Math.max(8, Math.round(SH * sc));
    var L = Math.max(W, H);

    // 1) 리샘플 + 흑백 + 색 표시 제외 마스크
    var gray = new Float32Array(W * H), colored = new Uint8Array(W * H), hist = new Uint32Array(256);
    for (var y = 0; y < H; y++) {
      var syf = (y + 0.5) / sc - 0.5;
      for (var x = 0; x < W; x++) {
        var sxf = (x + 0.5) / sc - 0.5;
        var xi = Math.min(SW - 1, Math.max(0, Math.round(sxf))), yi = Math.min(SH - 1, Math.max(0, Math.round(syf)));
        var p = (yi * SW + xi) * 4, r = src[p], g = src[p + 1], b = src[p + 2];
        var gv = 0.299 * r + 0.587 * g + 0.114 * b;
        var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        gray[y * W + x] = gv; hist[gv | 0]++;
        if (mx - mn > o.colorReject) colored[y * W + x] = 1;
      }
    }
    // 2) 도면 종류 판별: 바탕 밝기 + 밝기 균일도
    var acc = 0, med = 0; for (k = 0; k < 256; k++) { acc += hist[k]; if (acc >= W * H / 2) { med = k; break; } }
    var mode = o.mode;
    if (mode === 'auto') {
      if (med < 110) mode = 'dark';
      else {
        // 사진은 바탕 밝기가 고르지 않음(조명·그림자): 큰 블록 평균의 편차로 판별
        var bl = boxBlur(gray, W, H, Math.round(L / 12)), mn2 = 255, mx2 = 0;
        for (var yy = Math.round(H * 0.1); yy < H * 0.9; yy += 7) for (var xx = Math.round(W * 0.1); xx < W * 0.9; xx += 7) { var v = bl[yy * W + xx]; if (v < mn2) mn2 = v; if (v > mx2) mx2 = v; }
        mode = (mx2 - mn2 > 22 || med < 225) ? 'paper' : 'light';
      }
    }
    if (mode === 'dark') for (k = 0; k < W * H; k++) gray[k] = 255 - gray[k];

    // 3) 조명 보정: 국소 최대 밝기(=종이 바탕)로 나눔
    var R = Math.max(6, Math.round(L / 45));
    var bg = boxBlur(filter2D(gray, W, H, R, true, Float32Array), W, H, R);
    var ink = new Uint8Array(W * H), inkLevel = +o.ink;
    var near = boxBlur(gray, W, H, Math.max(3, Math.round(L / 160)));   // 가까운 주변 평균
    var mg = Math.max(2, Math.round(L * 0.006));                         // 사진 테두리·액자선 제외
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      k = y * W + x;
      if (x < mg || y < mg || x >= W - mg || y >= H - mg || colored[k]) continue;
      var nv = gray[k] / Math.max(1, bg[k]);
      // 바탕보다 어둡고, (가까운 주변보다도 어둡거나 = 선) 또는 (매우 어두움 = 채워진 벽)
      if (nv < inkLevel && (bg[k] - gray[k]) > 18 && (gray[k] < near[k] * 0.93 || nv < inkLevel - 0.3)) ink[k] = 1;
    }
    // 글자·점선 같은 작은 조각 제거
    var il = label(ink, W, H, true), smallSide = L * 0.02, keepI = new Uint8Array(il.comps.length + 1);
    il.comps.forEach(function (c) { if (Math.max(c.x1 - c.x0, c.y1 - c.y0) >= smallSide) keepI[c.id] = 1; });
    for (k = 0; k < W * H; k++) if (ink[k] && !keepI[il.lab[k]]) ink[k] = 0;

    // 4) 이중선 벽 병합 + 얇은 선·글자 제거
    var merge = o.merge === 'auto' ? Math.max(2, Math.round(L * (mode === 'paper' ? 0.0045 : 0.004))) : Math.max(0, +o.merge);
    var minT = o.minThick === 'auto' ? Math.max(2, Math.round(merge * 0.75)) : Math.max(1, +o.minThick);
    var closed = erode(dilate(ink, W, H, merge), W, H, merge);
    var wallM = dilate(erode(closed, W, H, minT), W, H, minT);

    // 작은 덩어리(글자·기호) 제거
    var lb = label(wallM, W, H, true), minSpan = L * 0.035, minArea = (L * 0.012) * (L * 0.012);
    var keep = new Uint8Array(lb.comps.length + 1), big = null;
    lb.comps.forEach(function (c) { c.span = Math.max(c.x1 - c.x0, c.y1 - c.y0); if (!big || c.span > big.span) big = c; });
    // 기준 벽 두께: 가장 큰 벽 덩어리의 평균 두께(면적/길이 근사)
    var dt0 = distance(wallM, W, H), tsum = 0, tn = 0;
    if (big) for (k = 0; k < W * H; k++) if (lb.lab[k] === big.id && dt0[k] >= 1) { tsum += dt0[k]; tn++; }
    var halfT = tn ? Math.max(2, (tsum / tn) * 1.7) : merge + minT;
    lb.comps.forEach(function (c) {
      if (c.span < minSpan || c.area < minArea) return;
      if (c !== big && c.span < L * 0.25) {
        // 고립된 뭉툭한 덩어리(글자 묶음, 빛 반사, 기호)는 벽이 아님
        var mx = 0; for (var yy3 = c.y0; yy3 <= c.y1; yy3++) for (var xx3 = c.x0; xx3 <= c.x1; xx3++) { var ii = yy3 * W + xx3; if (lb.lab[ii] === c.id && dt0[ii] > mx) mx = dt0[ii]; }
        var fill = c.area / ((c.x1 - c.x0 + 1) * (c.y1 - c.y0 + 1));
        if (fill > 0.5 && (mx > halfT * 1.6 || c.area / c.span > halfT * 3.2)) return;
      }
      keep[c.id] = 1;
    });
    for (k = 0; k < W * H; k++) wallM[k] = keep[lb.lab[k]] ? 1 : 0;

    // 5) 골격선 → 선분
    var dt = distance(wallM, W, H);
    var sk = thin(wallM, W, H);
    var paths = trace(sk, W, H);
    var eps = Math.max(1.6, L * 0.0016), segs = [];
    paths.forEach(function (path) {
      if (path.length < 3) return;
      var simp = dp(path, eps);
      for (var i = 0; i < simp.length - 1; i++) {
        var a = simp[i], b = simp[i + 1];
        var s = { x1: a[0], y1: a[1], x2: b[0], y2: b[1] };
        // 두께: 경로 위 거리값 중앙값 ×2
        var ds = [], n = Math.max(2, Math.round(segLen(s)));
        for (var q = 0; q <= n; q++) { var px = Math.round(a[0] + (b[0] - a[0]) * q / n), py = Math.round(a[1] + (b[1] - a[1]) * q / n); ds.push(dt[py * W + px]); }
        ds.sort(function (u, v) { return u - v; });
        s.t = Math.max(2, ds[ds.length >> 1] * 2);
        segs.push(s);
      }
    });
    var minLen = Math.max(L * 0.012, 6);
    segs = segs.filter(function (s) { return segLen(s) >= Math.max(minLen * 0.6, s.t * 0.8); });
    snapAxis(segs, o.snapDeg);
    segs = mergeCollinear(segs, L * 0.006);
    segs = joinEnds(segs, L * 0.01);
    segs = segs.filter(function (s) { return segLen(s) >= Math.max(minLen, s.t * 1.2); });
    segs = mergeCollinear(segs, L * 0.004);
    // 다른 벽과 이어지지 않은 짧은 토막 제거
    function touches(s, end) {
      var ex = end ? s.x2 : s.x1, ey = end ? s.y2 : s.y1;
      return segs.some(function (o2) {
        if (o2 === s) return false;
        var dx = o2.x2 - o2.x1, dy = o2.y2 - o2.y1, LL = dx * dx + dy * dy || 1;
        var t = ((ex - o2.x1) * dx + (ey - o2.y1) * dy) / LL; t = t < 0 ? 0 : t > 1 ? 1 : t;
        return Math.hypot(o2.x1 + t * dx - ex, o2.y1 + t * dy - ey) < (o2.t + s.t) * 0.8 + 2;
      });
    }
    segs = segs.filter(function (s) { return segLen(s) >= L * 0.09 || touches(s, 0) || touches(s, 1); });

    // 6) 개구부(문) 후보: 같은 선 위에서 마주보는 끝점 사이 간격
    var openings = [];
    if (o.openings) {
      var gMin = L * 0.012, gMax = L * 0.17, ends = [];
      segs.forEach(function (s, i) { ends.push({ i: i, x: s.x1, y: s.y1, s: s }, { i: i, x: s.x2, y: s.y2, s: s }); });
      function free(e) {
        return !segs.some(function (o2) {
          if (o2 === e.s) return false;
          var dx = o2.x2 - o2.x1, dy = o2.y2 - o2.y1, LL = dx * dx + dy * dy || 1;
          var t = ((e.x - o2.x1) * dx + (e.y - o2.y1) * dy) / LL; t = t < 0 ? 0 : t > 1 ? 1 : t;
          return Math.hypot(o2.x1 + t * dx - e.x, o2.y1 + t * dy - e.y) < (o2.t + e.s.t) * 0.7;
        });
      }
      var fe = ends.filter(free), usedE = new Set();
      fe.forEach(function (a, ia) {
        var best = null;
        fe.forEach(function (b, ib) {
          if (ia === ib || a.i === b.i || a.s.o !== b.s.o || a.s.o === 'd') return;
          var d = Math.hypot(a.x - b.x, a.y - b.y); if (d < gMin || d > gMax) return;
          if (a.s.o === 'h' && Math.abs(a.y - b.y) > Math.max(a.s.t, 3)) return;
          if (a.s.o === 'v' && Math.abs(a.x - b.x) > Math.max(a.s.t, 3)) return;
          if (!best || d < best.d) best = { d: d, b: b, ib: ib };
        });
        if (best && !usedE.has(ia) && !usedE.has(best.ib)) {
          usedE.add(ia); usedE.add(best.ib);
          openings.push({ x1: a.x, y1: a.y, x2: best.b.x, y2: best.b.y, t: (a.s.t + best.b.s.t) / 2 });
        }
      });
    }

    // 7) 실(room) 분할
    var rooms = o.rooms ? roomsFrom(segs, openings, W, H, L) : [];

    // 8) 원본 좌표로 변환
    var inv = 1 / sc;
    function r2(v) { return Math.round(v * inv * 10) / 10; }
    var walls = segs.map(function (s, i) { return { id: 'w' + (i + 1), x1: r2(s.x1), y1: r2(s.y1), x2: r2(s.x2), y2: r2(s.y2), t: r2(s.t) }; });
    var outRooms = rooms.map(function (rm, i) {
      return { id: 'r' + (i + 1), name: '', poly: rm.poly.map(function (p) { return [r2(p[0]), r2(p[1])]; }), area: Math.round(rm.area * inv * inv), cx: r2(rm.cx), cy: r2(rm.cy) };
    });
    var outOpen = openings.map(function (q, i) { return { id: 'd' + (i + 1), x1: r2(q.x1), y1: r2(q.y1), x2: r2(q.x2), y2: r2(q.y2) }; });

    var res = {
      width: SW, height: SH, mode: mode,
      params: { ink: inkLevel, merge: merge, minThick: minT, workSide: o.workSide },
      walls: walls, rooms: outRooms, openings: outOpen,
      ms: Date.now() - t0
    };
    if (o.debug) res.debug = { W: W, H: H, ink: ink, wall: wallM, skel: sk };
    return res;
  }

  // 편집된 벽으로 실을 다시 찾기 (원본 좌표 입력/출력)
  function rooms(walls, openings, width, height, workSide) {
    var sc = (workSide || DEFAULTS.workSide) / Math.max(width, height);
    var W = Math.round(width * sc), H = Math.round(height * sc), L = Math.max(W, H), inv = 1 / sc;
    function s(w) { return { x1: w.x1 * sc, y1: w.y1 * sc, x2: w.x2 * sc, y2: w.y2 * sc, t: Math.max(2, (w.t || 4) * sc) }; }
    var r = roomsFrom((walls || []).map(s), (openings || []).map(s), W, H, L);
    return r.map(function (rm, i) {
      return { id: 'r' + (i + 1), name: '', poly: rm.poly.map(function (p) { return [Math.round(p[0] * inv * 10) / 10, Math.round(p[1] * inv * 10) / 10]; }),
        area: Math.round(rm.area * inv * inv), cx: Math.round(rm.cx * inv * 10) / 10, cy: Math.round(rm.cy * inv * 10) / 10 };
    });
  }

  var API = { detect: detect, rooms: rooms, DEFAULTS: DEFAULTS, version: '1.0.0' };

  // Web Worker 로 실행된 경우: postMessage({imageData, opts}) → {result}
  if (typeof self !== 'undefined' && typeof window === 'undefined' && typeof importScripts === 'function') {
    self.onmessage = function (e) {
      try { var d = e.data; self.postMessage({ id: d.id, result: d.cmd === 'rooms' ? rooms(d.walls, d.openings, d.width, d.height) : detect(d.imageData, d.opts) }); }
      catch (err) { self.postMessage({ id: e.data.id, error: String(err && err.stack || err) }); }
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.WallDetect = API;
})(typeof self !== 'undefined' ? self : this);
