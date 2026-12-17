#!/usr/bin/env python3
"""사진 속 글자 읽기(국소명·건물명)에 쓰는 Tesseract 파일을 lib/ 로 묶습니다.

    npm pack tesseract.js@6.0.1 tesseract.js-core@6.1.2 @tesseract.js-data/kor@1.0.0   # 아무 폴더에서
    (압축을 푼 뒤)
    python3 tools/make_ocr_assets.py <tesseract.js 폴더> <tesseract.js-core 폴더> <kor 데이터 폴더>

만들어지는 파일
  lib/tesseract.min.js   — Tesseract.js (Apache-2.0)
  lib/ocr-assets.js      — 작업 스크립트·엔진(wasm 포함)·한국어 학습 데이터(4.0.0_best_int)를 문자열로 담음
인터넷 없이 브라우저 안에서만 돌아갑니다.
"""
import base64, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def js_str(s: str) -> str:
    # <script> 안에 그대로 넣어도 안전하게: '<' 는 \u003c 로
    return json.dumps(s, ensure_ascii=True).replace('<', '\\u003c')


def main() -> int:
    if len(sys.argv) != 4:
        print(__doc__, file=sys.stderr); return 1
    tj, core, kor = (pathlib.Path(a) for a in sys.argv[1:])
    main_js = (tj / 'dist/tesseract.min.js').read_text(encoding='utf-8')
    worker = (tj / 'dist/worker.min.js').read_text(encoding='utf-8')
    core_js = (core / 'tesseract-core-simd-lstm.wasm.js').read_text(encoding='utf-8')
    kor_gz = next(kor.rglob('4.0.0_best_int/kor.traineddata.gz')).read_bytes()
    if '<script' in main_js.lower() or '<!--' in main_js:
        print('tesseract.min.js 에 <script / <!-- 가 있어 묶을 수 없습니다', file=sys.stderr); return 1
    (ROOT / 'lib/tesseract.min.js').write_text(main_js, encoding='utf-8')
    out = ('/* 사진 속 글자 읽기용 Tesseract 자료 — tools/make_ocr_assets.py 로 생성 (Apache-2.0, lib/OCR_LICENSES.txt) */\n'
           'window.KTQA_OCR_ASSETS = {\n'
           f'  worker: {js_str(worker)},\n'
           f'  core: {js_str(core_js)},\n'
           f'  kor: "{base64.b64encode(kor_gz).decode()}"\n'
           '};\n')
    (ROOT / 'lib/ocr-assets.js').write_text(out, encoding='utf-8')
    print('lib/ocr-assets.js', round(len(out) / 1048576, 1), 'MB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
