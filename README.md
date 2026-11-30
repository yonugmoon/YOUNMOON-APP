# kt MOS-APP
정보통신설비

## 도면 등록 · 벽체 자동 인식 (`도면_벽체자동인식.html`)
2D 도면 이미지를 올리면 벽체·실·문(개구부)을 자동으로 그려 주는 현행화용 등록 화면입니다.

1. **도면 올리기** — 종이 도면 사진, 흰 바탕 CAD 캡처, 어두운 바탕 CAD 모두 가능 (종류 자동 판별). 이미지 또는 PDF 첫 장.
2. **자동 인식 확인** — 틀린 벽은 눌러서 지우고, 빠진 벽은 끌어서 그립니다(수평·수직, 기존 벽 끝에 자동 스냅). 바깥벽을 이어 준 뒤 「실 다시 찾기」로 실을 다시 나눕니다.
3. **축척 · 저장** — 길이를 아는 두 점을 찍어 축척을 맞추면 벽 길이·실 면적(㎡)이 계산됩니다.

- 엔진: `lib/wallDetect.js` (외부 라이브러리 없음, 오프라인 동작, Web Worker 지원)
  - `WallDetect.detect(imageData, opts)` → `{ walls, rooms, openings, mode }`
  - `WallDetect.rooms(walls, openings, width, height)` → 편집한 벽으로 실 다시 찾기
- 저장: `localStorage['ktmos.floorplans.v1'][층이름]` (형식 `ktmos-floorplan` v1, 배경 이미지 포함)
- 현행화 앱에 iframe 으로 넣으면 저장 시 부모 창에 `postMessage({ type: 'ktmos:floorplan', floor, data })` 를 보냅니다.
