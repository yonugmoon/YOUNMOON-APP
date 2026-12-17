/*
 * 점검표 현황사진 속 정보 상자(왼쪽 아래: 국소명/건물명/상세위치/설비명/적합·부적합/비고)의 글자 읽기
 * - 점검 앱이 사진에 직접 그려 넣은 글자라 결과서 본문에는 없음 → 사진에서 읽어야 함
 * - 브라우저 안에서만 실행 (Tesseract.js + lib/ocr-assets.js). 파일은 밖으로 나가지 않음
 * 사용: KTQA_OCR.read(bytes, name, {variants}) → { 국소명, 건물명 } | null(상자 없음)
 */
(function (root) {
  'use strict';
  let ready = null;

  function getWorker() {
    if (ready) return ready;
    ready = (async () => {
      const A = root.KTQA_OCR_ASSETS, T = root.Tesseract;
      if (!A || !T) throw new Error('사진 글자 읽기 구성요소가 없습니다');
      // file:// 로 연 화면에서는 작업 스크립트가 다른 blob 을 불러올 수 없으므로 한 덩어리로 만듦:
      // 학습 데이터(base64) → fetch 가로채기, 엔진(TesseractCore 전역), 작업 스크립트 순서
      const src = [`const KOR_B64=${JSON.stringify(A.kor)};`,
        'const F=self.fetch?self.fetch.bind(self):null;',
        "self.fetch=(u,o)=>{if(String(u).indexOf('kor.traineddata')>=0){const b=atob(KOR_B64),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return Promise.resolve(new Response(a));}return F(u,o);};",
        A.core, ';\n', A.worker];
      const wrap = URL.createObjectURL(new Blob(src, { type: 'text/javascript' }));
      const coreURL = 'tesseract-core-lstm.wasm.js';   // 이미 들어 있어 쓰이지 않음
      const w = await T.createWorker('kor', 1, { workerPath: wrap, workerBlobURL: false, corePath: coreURL,
        langPath: 'https://offline.invalid', gzip: true, cacheMethod: 'none', logger: () => {}, errorHandler: () => {} });
      await w.setParameters({ tessedit_pageseg_mode: T.PSM.SINGLE_LINE });
      return w;
    })();
    ready.catch(() => { ready = null; });
    return ready;
  }

  /** 정보 상자 찾기: 왼쪽 30% 폭을 가로지르는 진한 가로선 7개(같은 간격) + 세로선 2개(이름|값 경계, 오른쪽 끝) */
  function findBox(g, w, h) {
    const D = 100, dark = (x, y) => g[y * w + x] < D;
    const xe = Math.round(w * 0.3);
    const isH = (y) => { let n = 0; for (let x = 2; x < xe; x++) if (dark(x, y)) n++; return n > (xe - 2) * 0.9; };
    const hs = [];
    for (let y = h - 1, last = 1e9; y > h * 0.35; y--) if (isH(y)) { if (last - y > 2) hs.push(y); last = y; }
    let pick = null;
    for (let i = 0; i + 6 < hs.length && !pick; i++) {
      const seq = hs.slice(i, i + 7), gaps = seq.slice(1).map((v, k) => seq[k] - v);
      const mn = Math.min(...gaps), mx = Math.max(...gaps);
      if (mn >= h * 0.015 && mx - mn <= Math.max(3, mn * 0.12)) pick = seq;
    }
    if (!pick) return null;
    const bottom = pick[0], top = pick[6], rowH = (bottom - top) / 6;
    const isV = (x) => { let n = 0; for (let y = top + 2; y < bottom - 1; y++) if (dark(x, y)) n++; return n > (bottom - top - 3) * 0.9; };
    const vs = []; for (let x = Math.round(w * 0.05), last = -99; x < w; x++) if (isV(x)) { if (x - last > 2) vs.push(x); last = x; }
    if (vs.length < 2) return null;
    return { top, bottom, split: vs[0], right: vs[1], rowH };
  }

  function cropCanvas(g, w, c, height, thr) {
    const H = Math.max(height, c.h * 3), s = H / c.h, W = Math.round(c.w * s);
    let mn = 255, mx = 0;
    for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { const v = g[(c.y + y) * w + c.x + x]; if (v < mn) mn = v; if (v > mx) mx = v; }
    const k = mx > mn ? 255 / (mx - mn) : 1;
    const src = document.createElement('canvas'); src.width = c.w; src.height = c.h;
    const sx = src.getContext('2d'), im = sx.createImageData(c.w, c.h);
    for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
      let v = (g[(c.y + y) * w + c.x + x] - mn) * k;
      if (thr) v = v < thr ? 0 : 255;
      const o = (y * c.w + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = v; im.data[o + 3] = 255;
    }
    sx.putImageData(im, 0, 0);
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const ox = out.getContext('2d'); ox.imageSmoothingQuality = 'high'; ox.drawImage(src, 0, 0, W, H);
    return out;
  }
  /** 글자 모양 요약: 흑백으로 바꿔 글자 영역만 잘라 높이 24로 맞춘 비트맵 (JPEG 잡티·위치·배율 차이 무시) */
  const SH = 24;
  function textSig(g, w, c) {
    let mn = 255, mx = 0;
    for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { const v = g[(c.y + y) * w + c.x + x]; if (v < mn) mn = v; if (v > mx) mx = v; }
    if (mx - mn < 40) return { W: 0 };
    const t = (mn + mx) / 2, D = (x, y) => g[(c.y + y) * w + c.x + x] < t;
    let x0 = c.w, x1 = -1, y0 = c.h, y1 = -1;
    for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (D(x, y)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return { W: 0 };
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, W = Math.max(1, Math.round(bw * SH / bh));
    const bits = new Uint8Array(W * SH);
    for (let Y = 0; Y < SH; Y++) for (let X = 0; X < W; X++) {
      const sx0 = x0 + Math.floor(X * bw / W), sx1 = Math.max(sx0 + 1, x0 + Math.floor((X + 1) * bw / W));
      const sy0 = y0 + Math.floor(Y * bh / SH), sy1 = Math.max(sy0 + 1, y0 + Math.floor((Y + 1) * bh / SH));
      let n = 0, k = 0; for (let y = sy0; y < sy1; y++) for (let x = sx0; x < sx1; x++) { n++; if (D(x, y)) k++; }
      bits[Y * W + X] = k * 2 >= n ? 1 : 0;
    }
    return { W, bits };
  }
  /** 같은 글자인지: 폭이 거의 같고, 전체·부분(글자 하나 크기 창)마다 다른 점이 적어야 함 */
  function sameText(a, b) {
    if (!a.W || !b.W) return a.W === b.W;
    if (Math.abs(a.W - b.W) > Math.max(2, a.W * 0.04)) return false;
    let tot = 0, on = 0;
    const col = new Float32Array(a.W);
    for (let X = 0; X < a.W; X++) {
      const bx = Math.min(b.W - 1, Math.round(X * b.W / a.W));
      for (let Y = 0; Y < SH; Y++) { const p = a.bits[Y * a.W + X], q = b.bits[Y * b.W + bx]; if (p !== q) { col[X]++; tot++; } if (p || q) on++; }
    }
    if (tot > Math.max(4, on * 0.12)) return false;
    for (let s = 0; s < a.W; s += Math.ceil(SH / 2)) {
      let d = 0; for (let X = s; X < Math.min(a.W, s + SH); X++) d += col[X];
      if (d > SH * SH * 0.1) return false;
    }
    return true;
  }
  const reps = [];   // 이미 읽은 글자 모양과 결과 (모양이 같으면 다시 읽지 않음)
  async function ocr(canvas) {
    const wk = await getWorker();
    return (await wk.recognize(canvas)).data.text.replace(/\s+/g, ' ').trim();
  }

  async function read(bytes, name, opt) {
    opt = opt || {};
    let bmp;
    try { bmp = await createImageBitmap(new Blob([bytes])); } catch (e) { return null; }
    const w = bmp.width, h = bmp.height;
    if (w < 300 || h < 300) return null;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(bmp, 0, 0);
    if (bmp.close) bmp.close();
    const d = cx.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 299 + d[j + 1] * 587 + d[j + 2] * 114) / 1000;
    const box = findBox(g, w, h);
    if (!box) return null;
    const out = { rowH: Math.round(box.rowH) };
    for (const [row, key] of [[0, '국소명'], [1, '건물명']]) {
      const y1 = Math.round(box.top + row * box.rowH + 2), y2 = Math.round(box.top + (row + 1) * box.rowH - 1);
      const c = { x: box.split + 3, y: y1, w: box.right - box.split - 4, h: y2 - y1 };
      if (c.w < 10 || c.h < 6) { out[key] = ''; continue; }
      if (opt.variants) {
        // 다시 읽기: 크기·흑백 기준을 바꿔 여러 번 읽은 값 목록
        const vs = [];
        for (const [H, thr] of [[48, 0], [96, 0], [128, 0], [160, 0], [40, 0], [80, 0]]) vs.push(await ocr(cropCanvas(g, w, c, H, thr)));
        out[key] = vs;
        continue;
      }
      const sig = textSig(g, w, c);
      let rep = reps.find((r) => sameText(r.sig, sig));
      if (!rep) { rep = { sig, text: sig.W ? await ocr(cropCanvas(g, w, c, 64, 0)) : '' }; reps.push(rep); }
      out[key] = rep.text;
    }
    return out;
  }

  root.KTQA_OCR = { read, findBox, _internal: { textSig, sameText }, available: () => !!(root.KTQA_OCR_ASSETS && root.Tesseract) };
})(typeof window !== 'undefined' ? window : globalThis);
