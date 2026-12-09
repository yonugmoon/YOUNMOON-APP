#!/usr/bin/env python3
"""결과서_자동검수.html + lib/*.js 를 파일 하나로 묶습니다 (메일·USB로 나눠 줄 때).

    python3 tools/build_single.py            # → dist/결과서_자동검수.html

인터넷 연결 없이 이 파일 하나만 크롬·엣지에서 열면 됩니다.
엔진(lib/ktqa-core.js)이나 화면을 고친 뒤에는 다시 실행하세요.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / '결과서_자동검수.html'
OUT = ROOT / 'dist' / '결과서_자동검수.html'


def inline_js(code: str, rel: str) -> str:
    # 인라인 <script> 안에서 HTML 파서를 끊을 수 있는 글자열: '</script' 는 '<\/script' 로 (JS 문자열·정규식에서 같은 뜻)
    if re.search(r'<!--|<script', code, re.I):
        raise SystemExit(f'{rel}: "<!--" 또는 "<script" 가 있어 그대로 묶을 수 없습니다')
    return code.replace('</script', '<\\/script')


def main() -> int:
    html = SRC.read_text(encoding='utf-8')
    found = re.findall(r'<script src="(lib/[^"]+\.js)"></script>', html)
    if not found:
        print('lib/*.js 를 불러오는 <script src> 가 없습니다', file=sys.stderr)
        return 1
    for rel in found:
        code = (ROOT / rel).read_text(encoding='utf-8')
        html = html.replace(f'<script src="{rel}"></script>',
                            f'<script>/* {rel} */\n{inline_js(code, rel)}\n</script>', 1)
    if re.search(r'<script src=', html):
        print('묶지 못한 외부 스크립트가 남아 있습니다', file=sys.stderr)
        return 1
    ver = re.search(r"const VERSION = '([^']+)'", (ROOT / 'lib/ktqa-core.js').read_text(encoding='utf-8'))
    html = html.replace('<title>', f'<!-- 단일 파일 배포판 v{ver.group(1) if ver else "?"} — tools/build_single.py 로 생성 -->\n<title>', 1)
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(html, encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}  {OUT.stat().st_size / 1024:.0f} KB  (v{ver.group(1) if ver else "?"})')
    return 0


if __name__ == '__main__':
    sys.exit(main())
