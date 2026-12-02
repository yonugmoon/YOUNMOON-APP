# TwinX 통합 계약서 (5개 팀 공용)

ADMIN_5(`base/ICT_Twin_ADMIN_5.html`)는 **빌드된 React 번들 + 덧붙인 레이어(fs/role/v14)** 구조입니다.
번들은 절대 수정하지 않고, ADMIN_5와 같은 방식으로 **TwinX 레이어**를 `</body>` 앞에 덧붙여
`ICT_Twin_ADMIN_6.html`을 만듭니다 (`python3 twin-admin/build.py`).

목표: ADMIN의 「디지털 트윈」 메뉴에 **전체화면 2D/3D 통합 도면 뷰어**를 추가.
사용자 불만 = "구성이 너무 많아 도면 창이 좁다" → **도면(뷰포트)이 화면의 대부분**을 차지하고,
시안 4종·돌하우스 제어·레이어 등 컨트롤은 상단 툴바 팝오버/서랍으로 접어 넣습니다.

## 1. 파일 소유권 (자기 파일만 수정)
| 팀 | 파일 | 전역 API |
|---|---|---|
| 통합 리드 | `src/00-core.js`, `build.py`, `CONTRACT.md` | `TwinX` (코어) |
| T1 데이터·연동 | `src/10-data.js` | `TwinX.data` |
| T2 UX·셸 | `src/20-shell.js`, `src/20-shell.css` | `TwinX.ui`, `TwinX.shell` |
| T3 2D CAD | `src/30-cad2d.js`, `src/30-cad2d.css`(선택) | `TwinX.cad2d` |
| T4 3D 엔진 | `src/40-scene3d.js`, `src/40-scene3d.css`(선택) | `TwinX.scene3d` |
| T5 분석·QA | `src/50-analysis.js`, `test/*` | `TwinX.analysis` |

- 다른 팀 파일·`base/`·`vendor/`는 수정 금지. 계약 변경이 필요하면 최종 보고에 "계약 변경 요청"으로 적으세요.
- 빌드 순서: CSS 전부(파일명순) → three r128(인라인, 전역 `THREE`) → JS 파일명순(00→50). 
  로드 순서와 무관하게 동작하도록 **이벤트로 결합**하고, 다른 팀 API는 호출 시점에 존재 여부를 확인(`TwinX.analysis && ...`).
- 모든 CSS 클래스·id는 `tx-` 접두어 (ADMIN CSS와 충돌 방지). 전역 변수 추가 금지(IIFE).
- 자동 수집(센서) 값은 없습니다. 측정값은 ADMIN에 등록된 **정기점검 실측 자료**만 사용하고, 화면에 "실측/정기점검" 등 출처를 정직하게 표기.

## 2. 정규화 모델 `TwinX.model` (T1이 생성, 모두 읽기 전용)
좌표 단위 **mm**, 층 평면 좌상단 원점, x→동(오른쪽), y→남(아래). 예시는 `TwinX.demoModel()`.
```
{
  source: 'admin' | 'demo',
  site: { name, building },
  floors: [{ code:'F04', name:'4층', level:4, building, elevation:12.6 /*m: 지상 (level-1)×4.2, 지하 level×4.2*/, bounds:{x0,y0,x1,y1} /*mm*/,
             trays:[{a:[x,y], b:[x,y], main:true}] /*추정 케이블트레이 경로 mm*/ }],   // 위층→아래층 순
  rooms:  [{ id:'F04-R1', floor:'F04', building, name:'MDF실', type /*C.ROOM 키*/, x,y,w,h /*mm*/,
             door?: 'N'|'S'|'E'|'W', measures:[Measure], raw }],
  assets: [{ id:'A001', room:'F04-R1', floor:'F04', name, category /*설비구분*/, kind, model, maker, spec,
             x,y /*mm, 층 평면 절대좌표*/, status:'정상'|'주의'|'이상'|..., grade:'GREEN'|'YELLOW'|'ORANGE'|'RED'|'NONE',
             measures:[Measure], rack?:{name, u /*표시용 '20U~24U'*/, u0, u1 /*숫자*/}, gradeReason?, raw }],
  links:  [{ id, from /*asset id*/, to, type:'data'|'optical'|'power'|'ground'|'path', label, cable }],
  risers: [{ id, name, x, y /*mm*/, floors:[floorCode...] }],         // 층간 수직 간선(TPS/EPS 기반 추정)
  measurements: [Measure],                                           // 전체 실측 행
  updatedAt
}
Measure = { std:'gnd'|'heat'|'pwr'|'sig'|'env'|null, item, value, unit?, judge:'good'|'bad'|'na'|'none', warn?:boolean,
            date /*없으면 null*/, assetId?, roomId?, match? /*매칭 근거: 'asset'|'room'|... 추정 여부 표시용*/, source? /*'row'|'history'|'v14-snapshot'*/, raw }
```
- (v1.1, T1 요청 승인) floors.building, rack.u0/u1, Measure.warn/match/source 공식화. 측정 매칭은 추정일 수 있으므로 화면에 `match`·`source` 근거를 함께 표기.
- `kind`: `'rack'|'server'|'power'|'ap'|'cctv'|'video'|'ground'|'tray'|'panel'` (3D 모델·2D 심볼 결정).
- `grade` 규칙(T1): 상태 '이상'/'불량' 또는 실측 bad → RED, '주의' → ORANGE, 실측 경고성(주의) → YELLOW, 그 외 GREEN, 자료 없음 NONE.
- 링크 방향 `from → to` = 상위(공급) → 하위(의존). ADMIN `연결유형` 매핑: 케이블→data, 광→optical, 전원→power, 접지→ground.

## 3. 공유 상태 `TwinX.state` (코어 정의, `TwinX.setState(patch)`로만 변경)
`open, view('2d'|'3d'|'split'), concept('A'|'B'|'C'|'D'), floor, stack, ghost, riser, labels, explode(1.0~2.4), walk,
layers{tray,links,thermal,ground,measure}, selected, room, fault{active,source}, panel{inspector,floors,legend}`

## 4. 이벤트 (TwinX.on / emit)
| 이벤트 | payload | 발행 | 구독 |
|---|---|---|---|
| `model` | model | T1 (`TwinX.setModel`) | 모두 |
| `state` | `{state, changed:[keys]}` | 코어 | 모두 |
| `select` | assetId\|null | 코어 `TwinX.select(id)` | T2 인스펙터, T3, T4 |
| `open` / `close` | state | 코어 `TwinX.open()/close()` | T2가 DOM 생성 후 `ui-ready` 발행 |
| `ui-ready` | TwinX.ui | T2 | T3·T4는 이때 자기 컨테이너에 mount |
| `resize` | `{view}` | T2 (레이아웃·패널 변경, 창 크기) | T3·T4 |
| `camera` | `{preset}` | 코어 `TwinX.camera(p)` | T4 ('iso','front','top','reset','focus') |
| `fault` | `{source, impact:Map}` | T5 (state.fault 변경 시 계산) | T2·T3·T4 |
| `toast` | `{msg, kind}` | 누구나 | T2가 표시 |

## 5. T2가 만드는 컨테이너 `TwinX.ui`
```
TwinX.ui = { root, toolbar, viewport, view2d, view3d, floorRail, inspector, statusbar,
             toast(msg, kind), isVisible('2d'|'3d') }
```
- `view2d`, `view3d`는 `position:relative; overflow:hidden`인 div. 렌더러는 그 안에만 그림(오버레이 라벨 포함).
- 뷰어는 `position:fixed; inset:0` 전체화면 오버레이. **뷰포트 면적 ≥ 화면의 80%** (1600×900 기준).
  인스펙터·층 레일은 뷰포트 위에 떠 있는 접이식 패널(뷰포트를 줄이지 않음), 툴바 ≤ 52px, 상태바 ≤ 28px.
- (v1.2, T2) `TwinX.ui.safeArea(view?) → {x,y,w,h}`(px): 떠 있는 레일·인스펙터·범례·시트를 뺀 빈 영역(view 지정 시 그 뷰 기준 좌표).
  `resize` payload `{view, size2d, size3d, safe2d, safe3d}`. 숨은 뷰는 `display:none`(크기 0) → `isVisible` 확인 후 렌더.
  `ui-ready`는 DOM 최초 생성 시 **1회만**, 이후 열기는 `resize`만 발행. 뷰 내부 오버레이(줌 버튼·미니맵·힌트)는 safeArea 안에 배치.
- 내보내기 메뉴는 `TwinX.cad2d.exportSvg()/exportPng()`, `TwinX.scene3d.snapshot()`(PNG Blob 다운로드)을 호출.

## 6. 진입점
- ADMIN 「디지털 트윈」 화면(`.work-area > .canvas-panel .panel-heading`)에 T2가 **"2D·3D 통합 뷰어"** 버튼 주입,
  ADMIN의 현재 층(`select.floor-select` 값 = 층코드)으로 열기. 홈/어디서나 단축키 `Shift+T`(입력창 포커스 제외).
- `TwinX.open({floor:'F04', view:'3d'})` 코드 호출로도 열림.

## 7. 디자인 토큰
- 크롬(툴바·패널): ADMIN 톤 — 네이비 `#14293f`, 블루 `#3e63db`, 텍스트 `#22374d`, 보더 `#e1e7ee`, 폰트 `Arial,"Noto Sans KR","Malgun Gothic",sans-serif`.
- 뷰포트 캔버스: 다크 블루프린트 `#06101f`(2D 도면 용지) / 3D 배경 `#070c18`.
- 등급·링크·실 유형 색은 반드시 `TwinX.C.GRADE / C.LINK / C.ROOM` 사용.

## 8. 참고 구현 (포팅 원본)
`/home/user/YOUNMOON-APP/ICT_Twin.html` — 이미 시연 품질로 검증된 단독판. 함수 위치:
- 2D CAD: `render2DCadBlueprint`, `cadSymbol`, `cadDefs`, `initCadInteractions` (구조 그리드, 치수선, 해치, 문, 트레이, 라이저, 심볼, 인출 태그, 범례, 표제란, 팬/줌, SVG/PNG)
- 3D: `buildDollhouse3DScene`, `floorPlanTexture`, `addDollhouseRoomWallWithDoor`, `addLadderTray`, `addEquipmentModel`, `addRelationArcs3D`,
  `addImpactRing3D`, `renderProjectedRoomLabels`, `renderMinimap`, `initThreeScene`(포인터·핀치·워크·fly-to), 시안 B/C/D 는 `build3DFloorObjects`
- 분석: `computeImpact`, `computeRisk`, `RELATIONS`
단독판은 고정 데이터(DOLLHOUSE_ROOMS 단위 2.5m)를 쓰지만, ADMIN판은 **임의 개수의 층·실·설비(mm 좌표)** 를 받아야 합니다.

## 9. 시험 방법
- 빌드: `python3 twin-admin/build.py --out /tmp/claude-0/-home-user-YOUNMOON-APP/8ea51f00-feb0-54ed-8321-7e2e1600c56e/scratchpad/<팀>/admin6.html`
  (팀별 출력 경로를 써서 서로 덮어쓰지 않게)
- 브라우저: Playwright(`require('playwright')`, `chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']})`).
  ADMIN은 외부 리소스가 없어 `file://`로 바로 열림. `await page.evaluate(()=>TwinX.open({view:'3d'}))`.
- 공용 헬퍼: `node twin-admin/test/shot.js <html> <outDir> [view] [concept]` (T5가 확장 가능) — 콘솔 오류 출력 + 스크린샷.
- 스크린샷은 직접 열어 눈으로 품질을 확인하세요 (Read 도구로 PNG 확인).
- git 커밋·푸시는 하지 마세요 (통합 리드가 함).

## 10. v1.3 현행화 도구 (`src/60-workbench.js`, 통합 리드)
- **랙·U 입력** `TwinX.rack = {get,set,remove,all,exportJSON,importJSON}` — localStorage `twinx_rack_v1` `{설비ID:{name,size,u0,u1,face,at}}`.
  T1(10-data)이 v14 시범값보다 우선 적용(`asset.rack.source:'user'`), 빈 name은 랙 정보 삭제. 인스펙터 「랙 · U」 행의 `[data-act="rack-edit"]` 버튼으로 편집.
- **CAD 배경** `TwinX.underlay = {get(floor), image(floor), update, remove, fitToFloor, load(floor,File), list}` — IndexedDB `twinx_underlay_v1`.
  레코드 `{floor, name, w, h /*px*/, tf:{s /*mm/px*/, rot /*rad*/, tx, ty /*mm*/}, opacity, show, invert}`; 이미지 px→평면 mm = R(rot)·s·p + t.
  변경 시 `underlay` 이벤트. T3는 실 바닥 위·열화상 아래에 `<image>`(내보내기 시 dataURL), T4는 층 텍스처에 곱하기 합성. `state.layers.underlay`로 일괄 숨김.
- T3 추가 API: `TwinX.cad2d.screenToMm(clientX, clientY)`, `mmToScreen(x, y)` (2점 맞춤용).
- **구조 편집(v1.4)** `TwinX.geom = {all,setDoor,clearDoor,addTrayPath,removeTrayPath,clearTrays,addRiser,updateRiser,removeRiser,exportJSON,importJSON}` —
  localStorage `twinx_geom_v1` `{doors:{실ID:{side:'N'|'S'|'E'|'W'|'none', at /*벽 방향 mm(N/S=x, E/W=y)*/, w /*mm*/}}, trays:{층코드:[{a,b,main,path}]}, risers:[{id,name,x,y,floors}]}`.
  T1 적용: `room.door/doorAt/doorW/doorSrc:'user'` (`door:'none'` = 문 없음), 층에 등록 트레이가 있으면 `floor.trays` 교체(`source:'user'`),
  등록 라이저가 하나라도 있으면 `model.risers` 전체 교체(`source:'user'`, `estimated:false`). T3·T4는 `doorAt`/`doorW`가 있으면 그 위치·폭으로 그림.
- 툴바 「현행화 ▾」(`data-act="wb-menu"`) → 도면 배경 / 구조 편집 / 랙·U 입력.
- **측정 매칭 확인(v1.5)** `TwinX.matching = {open, groups, stats, set, exportCSV}` — localStorage `twinx_match_v1`
  `{그룹키 "건물|층|점검 위치|설비": {assetId}|{roomId}|{ignore:true}}`. T1이 자동 매칭보다 먼저 적용(`Measure.match:'manual'|'ignored'`, `Measure.groupKey`).
  측정 행 서명이 바뀌면(업로드) ADMIN 화면 우하단에 확인 알림(`twinx_match_seen_v1`로 1회 표시), 툴바 「현행화 ▾ → 측정 매칭 확인」.
- **간이 현행화 모드(v1.6)** `TwinX.quick = {active, open, close, draft, parseTable, parseLoc, buildXlsx, model}` (`src/65-quick.js`) —
  현장 자료(설비 현행화표 + 대피소/종이 도면 사진)만으로 초안 모델을 만든다. localStorage `twinx_quick_v1`
  `{active, site, buildings[{code,name}], floors[{code,building,bcode,name,level,w,h}], rooms[{id,floor,name,kind,x,y,w,h}], assets[{id,tag,name,model,maker,year,note,floor,room,x,y,status,category,srcLoc}], links, autoLinks, source[]}`.
  5단계: ① 현행화표 붙여넣기(TSV, 수량 → #1·#2 전개, 「확인불가」→빈칸) ② 도면 사진(`TwinX.underlay.load`) + 2점 치수 축척 ③ 실 사각형 그리기(100mm 스냅)
  ④ 클릭 배치(실 내부만) ⑤ 같은 층 OFD→중계기/RU 광 자동연결 · 점검 · ADMIN 엑셀(01~06 + 측정값 데이터 + 현행화표_원본) 내보내기.
  작업 중(`TwinX.quick.active()`)에는 T1 `refresh()`가 ADMIN 데이터로 덮어쓰지 않고 `source:'quick'` 초안 모델을 유지. 메뉴 「현행화 ▾ → 간이 현행화 모드」.
- **제작 파이프라인(v1.7)** `TwinX.pipe` (`src/66-pipeline.js`) —
  `pdfToImage(file,page)` · `pdfTables(file)` (pdf.js 3.11.174 + 한글 CMap, 빌드 시 `text/plain`/JSON 인라인 → 필요할 때 Blob 로딩),
  `readAny/readXlsx/readDocx/unzip` (DecompressionStream, 외부 라이브러리 없음),
  `photos = {open,count,add,all,exportZip}` — IndexedDB `twinx_photo_v1` `{key:"설비ID|full|plate|module|n", asset, slot, n, blob(JPEG), w, h, at}`,
  `diagrams = {open, riser(), topo()}` (현재 `TwinX.model` 기준 SVG), `report = {open, load, sheets, send}` — 결과서 → 9열 측정 + 트윈연결 + 변환검증,
  `send()`는 ADMIN 「측정 엑셀 등록」의 파일 선택을 가로채 변환 파일을 전달(실패 시 다운로드).
  `TwinX.quick` 추가: `autoDraw(codes, all)`, 초안 설비 필드 `serial`, `plateOk`, 링크 `type: optical|data|power`(수동 층간 연결), 내부 접근점 `TwinX.quick._`.
- **화면 융합(v1.8)** `TwinX.fusion = {dock, undock, expand, setMode('full'|'side'), docked, mode}` (`src/68-fusion.js`) —
  ADMIN 「설비 디지털 트윈」 상단 탭에 `[data-dtmode="twin"]` 「4. 입체 트윈」 추가. 선택 시 `#tx-root`를 `.canvas-panel > .tx-dock-host`로 옮겨 `.tx-docked`(position:absolute)로 표시,
  `side` 모드는 `.drawing-wrap` 폭을 줄여 ADMIN 토폴로지와 나란히. 동기화: `select.floor-select` ↔ `state.floor`, `g.equipment` 클릭 ↔ `TwinX.select`(ADMIN 상세 패널 갱신, 카드 강조 `.tx-fuse-sel`).
  도킹 중 뷰어 단축키는 뷰어 안에 초점이 있을 때만(20-shell), 뷰어 ✕/ESC → 탭 1 복귀, 「⛶ 크게」 → 기존 전체화면. 너비는 컨테이너 기준 클래스 `tx-cq-m/s/xs`. localStorage `twinx_fusion_mode_v1`.
- **설비 묶음(v1.9)** 00-core `applyBundles(model)`(setModel 시 자동) — `a.rack.bundle` (랙 입력 `bundle:true`, 간이 현행화 `bundle`) 또는 ADMIN 규격 태그 `[묶음:이름]`·`[묶음:이름:U03-04]` →
  같은 실·같은 이름이면 `a.bundle = {key,name,lead,ids,n}`. `TwinX.bundleLead(id)`, `TwinX.bundleView(a)`(이름=묶음, 등급=최악, kind=rack, 실측 합산).
  T3 2D·T4 3D(A·D)는 대표 1개만 배치하고 모듈은 같은 위치로 별칭(선택 링·연결·카메라), 묶음 내부 연결은 생략. 시안 B는 기존 랙 실장으로 모듈 표시. 인스펙터 「묶음 슬롯」.
  편집 `TwinX.bundleEdit = {open,save,auto,suggestions}` (`src/67-bundle.js`), `TwinX.rack.setMany`.
- **구조 편집 v2** 클릭 모드는 버튼으로 시작(`tool.active`), 문·라이저는 1회 지정 후 종료, 트레이는 도면 위 바 「✔ 경로 완료 / ↶ 점 취소 / ✖ 취소」, 하단 「✔ 저장됨 시각 · 편집 완료」.
- **간이 현행화 완료** 단계 ✔ 표시, 「✔ 현행화 완료 · 저장」(점검→엑셀) → 「ADMIN에 등록(적용)하기」(`TwinX.pipe.adminUpload`로 데이터 관리 엑셀 등록에 전달). 초안 `savedAt`, `done{at,file,summary,dirty}`.
- **꿈꾸기 현행화 점검(v2.0)** `TwinX.dream = {run, open, last, calibrate, cases, memory}` (`src/69-dream.js`) — 4층 기억 구조:
  1층 원본(측정 행·설비 원본, 수정 없음) · 2층 변경 노트(`twinx_dream_v1.notes`, 설비당 20건) · 3층 토폴로지 점검(끊긴 연결·고립 설비·랙 U 중복) · 4층 MEMORY.md(≤200줄/25KB).
  자료 변경 시(디바운스 2.5s, demo 제외) 자동 실행 → 스냅샷 대조로 변경 노트, 불일치 `fixes[{id,lv,t,d,act}]`(자동 수정 없음), 중요도(Salience) 기반 승격/해소. 이벤트 `dream`.
  위험도 국소 보정: `TwinX.analysis.WEIGHTS` 중 1개만 ±5/10 변경해 놓침(불량인데 <40)·과대(양호인데 ≥60) 최소화 → 승인 시 `twinx_riskw_v1` 저장.
- **데이터 관리·계통도·정합(v2.1)**
  - `src/71-reset.js` `TwinX.adminSync = {raw, sheets, push(t,msg,{keepQuick}), merge(t,draftSheets), plan:{demo,rebuild,unplace,all}, backup, restore}` · `TwinX.dataCenter.open()`.
    ADMIN 변경은 항상 ADMIN 엑셀 등록 검증·적용 창 경유. 빈 층은 자리표시 실 `<층코드>-UNASSIGNED`(실유형 '미지정') — 10-data 는 그리지 않고 소속 설비를 `unplaced:'room'`.
    ADMIN 은 설비 X·Y 필수 + 소속 실 범위 검증 → 배치 해제는 자리표시 실로 이동 + 규격 `[원위치:실코드]`.
  - 10-data: 등록 자료가 비면 빈 모델(`empty:true`, 데모로 대체 안 함), 좌표 없는 설비 `unplaced:'pos'`(임의 격자 배치 안 함), `TwinX.data.raw()`.
    **ADMIN IndexedDB 를 직접 열지 않음**(동시 접근 시 ADMIN 저장 자료 불러오기 실패 재현) — 기대 실 개수 `twinx_admin_expect_v1` 로 새로고침 직후 시범 자료 오인 방지, 60·66 IndexedDB 초기 읽기 1.5~1.8s 지연.
  - `src/70-topo.js` 보기 `view:'topo'` (단축키 4) · 노드 배치 `twinx_topo_layout_v1`(설치 좌표와 별개) · 연결 추가/삭제 → 초안 즉시 / ADMIN 대기 후 반영.
  - 65-quick: `startFloors`, `loadFromAdmin(codes)`(ID 유지), 등록 시 `adminSync.merge` 로 **초안 층만 교체**, 4점 정합(A→A′, B→B′ 이동+축척, 트레이·라이저 동반), 미배치 설비도 대장에 보존.
  - 표시: 기본 간단 라벨(`layers.tagDetail` 켬 = 상세), 상태 색 기준 `layers.gradeAdmin`(ADMIN 등록 상태만, `twinx_grade_basis`), 원래 값 `asset.gradeMeas`.
- **설비 표 등록 · 한 번에 저장(v2.2)** 65-quick ①: 표 붙여넣기 → 미리보기(`tool.pv`) — 「이 장비들은 같은 랙 설비인가요?」 하나의 랙(묶음)/같은 장비끼리/묶지 않음,
  설치 위치 열이 없으면 층·실 선택(실 선택 시 바로 배치). `importTable(rows, {loc, floor, room, group, bname})`.
  ⑤ 「✔ 검증 후 ADMIN에 저장」 = 점검 → 백업 → 층 단위 병합 → `adminUpload(..., {autoApply, onDone})` 가 ADMIN 「검증 완료」 시 「전체 교체 적용」 자동 → 뷰어 재열기.
- **관제 대시보드(v2.3)** `TwinX.dash = {open, close, toggle, active, data}` (`src/72-dash.js`) — 툴바 「관제」: `state.dash=true` + view 3d·전층 적층,
  우측 차트 패널(정상률 도넛·연결 계통·층별 설비·측정 추이·기술기준 적합률·조치 우선 설비), 3D 위 지표 카드 6개(실제 설비·실로 연결선 = `TwinX.scene3d.project(id)`),
  3D 표현 전환(히트맵 D / 투시 A+ghost / 돌하우스 A / 계통 C), 하단 바로가기. 수치는 등록·점검 자료 기준(실시간 센서 아님 명시).
  T4: `state.dash` 일 때 시안 D 가 실 바닥 기본색 + 위험도 지점 히트맵, 슬래브 어두운 색, 이상·주의 설비만 라벨.

## v2.4 — 점검 결과 대시보드 (73-report)
- 툴바 「점검결과」 → `TwinX.report2.open(view?)` (1 종합 · 2 측정목록 · 3 현장 증빙·조치), `close()`, `active()`, `data()`.
- 데이터: `TwinX.model.measurements` + 설비/실 `measures` 를 매번 집계(하드코딩 없음). 판정은 측정의 `judge`(bad/good/na/none)·`warn` 그대로.
- 측정 행 → 설비·실 연결 시 「2D/3D에서 보기」로 대시보드를 닫고 해당 층·설비 선택.
- 조치 상태(접수→조치 계획→조치 중→조치 완료→재측정 확인)·메모: localStorage `twinx_action_v1` (키 = `설비ID|측정ID`). 화면 설정: `twinx_rp_pref_v1` {theme, mode}.
- 증빙 사진 첨부는 `TX.pipe.photos.add(assetId, 'full', [file])` (설비 사진과 같은 저장소).

## v2.5 — ADMIN 측정 대시보드 교체 (74-msdash)
- `TwinX.report2.create(opts)` — 점검결과 화면 인스턴스. opts: `inline`(내장), `source`('inspection' = ADMIN 측정 시트 행만), `meta()`({site, date} 머리 줄), `onLegacy()`.
- 74-msdash: ADMIN `section.measurement-workspace`(대시보드 탭)에서 `.ms-filters/.ms-source/.ms-kpis/.ms-charts` 를 숨기고 그 자리에 내장(`.tx-rp-inline`).
  머리 줄·탭·하단 분석(①② 분석·요약 = `data-fs-sec`)은 ADMIN 그대로. fs-on 격자에서는 행 2~5 차지.
  `TwinX.msdash = {on, off, active, sync}` · 설정 `localStorage twinx_msx_v1` ('off' 이면 기존 화면, 화면 하단 알약 버튼으로 복귀).
- 건물·층·위치·설비는 원본 측정 행 값을 우선(ADMIN 묶음과 일치), 트윈 매칭 값은 보조. 행 점검일이 없으면 ADMIN 머리 줄 점검일 사용.
- 운영 지표 카드: ADMIN v14 와 같은 `localStorage ict_twin_v14_ops` 를 읽고 엔지니어 모드에서 같은 형식으로 추가.

## v2.6 — 도면 사진 자동 인식 (75-autoplan)
- `TwinX.autoplan = {autoCrop(file), detectPins(rec), roomAt(rec, ix, iy), roomAtWorld(floor, mm), pinRooms(floor), PINS}` — 브라우저 픽셀 분석(외부 전송 없음).
- 현장수집 앱 「실 위치」 핀: 색 = 실 유형 (MDF #2563EB · IDF #0891B2 · TPS #7C3AED · EPS #EA580C · 통신 #16A34A · 전산 #0F766E), 세로 물방울 + 머리 흰 구멍 조건.
  핀마다 실 생성(닫힌 벽 윤곽이면 윤곽, 아니면 표준 3×3m). 같은 유형 실이 핀을 덮고 있으면 건너뜀.
- `TX.quick.attachPlan(file, floor)` — 사진/PDF/캡처 → 앱 화면 테두리 자르기 → 배경 도면 → 핀 인식. ② 도면 올리기와 「점검 결과서 변환」(이미지 동시 선택, 워드 안의 큰 그림)에서 사용.
- ③ 실 그리기: 실 유형 칩(MDF·IDF·TPS·EPS·통신·전산), 「◎ 클릭으로 실 인식」(cap mode 'autoroom'), 「📍 실 위치 핀 인식」. ROOM_TYPES 에 '전산실'(server) 추가.

## v2.7 — ADMIN 화면 정리 (74-msdash.css)
- 상단 표시줄 숨김(표시만, 기능·권한 유지): 「설비별 34종」(E 단축키는 동작), 「시범 자료」, 「사용 안내」 글자 버튼(ⓘ 아이콘은 유지), 「관리」 아바타, 「관리자용 · 전체 권한」.
- 측정 대시보드 내장판: 「기존 화면」 전환·알약 제거(콘솔 `TwinX.msdash.off()` 만). 별도 머리 줄 제거 → 도구 막대(`.tx-rp-tbar`)를 ADMIN 제목 줄 빈 칸(격자 1행 2열, 「웹뷰 전용 화면」 왼쪽)에 배치.
  넓이 부족 시 줄임(is-compact: 짧은 글자·CSV 숨김) → 그래도 부족하면 본문 맨 위(is-inbody). 풀스크린 해제 시 기존 머리 줄.

## v2.8 — 측정 대시보드 화면 상단 최소화
- 측정 대시보드가 보이는 동안 `html.tx-msx-page` (74-msdash 가 설정·해제). 이 화면에서만 숨김:
  상단 아이콘(ⓘ·메뉴 고정·브라우저 전체화면)과 구분선, 「관제 화면」, 「설비 이력」, 관리자용 안내 띠(이관 ZIP 복원·데이터 관리·설비 이력 승인·더 보기),
  ADMIN 대시보드/측정목록 탭·웹뷰 전용 화면, 「목록 내보내기」·새로고침. 남김: 「풀스크린 관제」, 「측정 엑셀 등록」 — 등록 버튼은 상단 줄 `.tx-msx-up`(풀스크린 관제 왼쪽)로 옮김: 원래 `.ms-btn.primary`(숨김)를 대신 눌러 같은 동작.
- 내장 점검결과 화면은 도구 막대·머리 줄 없음(`noHeader`), 발주처 보고·화이트 고정(`pref`). 전체 기능은 트윈 뷰어 「점검결과」에서.
- (v2.8+) 측정 대시보드 제목 줄(.ms-heading) 숨김 → 사업장/파일명·점검일을 상단 줄 이동 경로 옆 `.tx-msx-info` 로 표시(ADMIN 머리 줄 값 그대로).
- 알려진 문제(기존): 「불러온 뒤 브라우저 저장공간 삭제 → 바로 새로고침」 순서에서 약 10% 확률로 ADMIN 측정 행이 0건으로 시작 (트윈 레이어 포함 빌드만, 일반 새로고침은 정상). 시작 시 저장소 동시 접근 의심 — 별도 조사 필요.

## v2.9 — 「📊 통합 · 🗂 항목별」 (점검앱 측정 대시보드 방식)
- 측정 대시보드 하단 ADMIN 도크(개요·①·②·요약·연동) 숨김 → `.tx-msx-dock` 「📊 통합」(view 1) · 「🗂 항목별」(view 4). 인스턴스 API `setView(v)`, `view()`.
- 항목 묶음 `groupItems(rows)`: 숫자 측정값을 항목(접지저항·조도·습도·온도·이상 소음·입력 전원·열화상 ΔT/최고온도·신호 레벨 등) + 단위로 묶음.
  AC 기준(220V±10%) 항목의 150V 미만 값은 「입력 전원 (DC)」로 분리(기준 미적용, 점검앱과 같은 규칙).
  대표값: 상한 기준=최고값(게이지), 하한=최저값, 범위=평균(범위 막대+추이), 기준 없음=추이선. 상태: 부적합(판정 불량) > 참고범위 밖(환경 편차) > 범위 이내 > 기준 없음.
- 통합: 「측정 항목 한눈에 보기」 표(위치별 추이·대표값·최소~최대·기준 대비 분포·상태). 항목별: 카드 격자, 카드/줄 → 항목 상세(위치별 추이·표 → 측정 상세·트윈 이동).
- 트윈 「점검결과」 오버레이 탭에도 「🗂 항목별」 추가.

## v3.0 — 모든 ADMIN 화면 상단 정리 (`html.tx-adm-clean`, 74-msdash 가 시작 시 설정)
- 숨김(표시만): 상단 아이콘(34종·사용 안내·상태 지표·메뉴 고정·전체화면)·구분선, 「관제 화면」, 남색 「관리자용」 안내 띠(이관 ZIP 복원·데이터 관리·설비 이력 승인·더 보기),
  `.demo-banner`(시범 데이터·시범 자료 저장·브라우저 저장 안내), 측정목록 제목 줄의 대시보드/측정목록 탭·웹뷰 전용 화면·새로고침. 본문 위쪽 여백 4px.
- 남김: 「풀스크린 관제」, 「설비 이력」(교체 이력 신고·승인 — 측정 대시보드 화면에서는 숨김), 각 화면 검색·필터·등록·내보내기.
- 대체 경로: 데이터 관리 = 왼쪽 메뉴, 이관 ZIP 복원 = 데이터 관리 화면, 설비 이력 승인 = 상단 「설비 이력」. 띠의 「더 보기 → 승인 설정·표준 양식」은 현재 화면에서 직접 경로 없음(필요 시 복구).
- (v3.1) 측정목록 한 줄 방식 `html.tx-msl-page`: 제목 줄(.ms-heading)·건수 줄(.ms-source)·표 머리(.ms-panel-title) 숨김 →
  상단 줄에 파일명·점검일·「원본 n건 / 현재 n건」과 「＋ 측정 추가」(.tx-msx-add)·「측정 엑셀 등록」(.tx-msx-up)·「목록 내보내기」(.tx-msx-exp) 대리 버튼(원래 버튼을 대신 누름). 본문은 필터 줄부터.

## v3.2 — 왼쪽 메뉴 「설비 트윈」 / 「2D·3D 도면」 분리 (74-msdash `navFix`)
- ADMIN 「디지털 트윈 [2D][3D]」 메뉴 → 「설비 트윈」(표시명·이동 경로·화면 제목만 변경, `data-tx-nav="twin"`), 배지 숨김.
- 바로 아래 새 메뉴 `.tx-nav-dwg` 「2D·3D 도면」 → `TwinX.open({view:'2d'})` (트윈 뷰어 전체화면).
- 설비 트윈 화면: 「2D·3D 통합 뷰어」 버튼(.tx-entry-btn)·「1. 층별 CAD·토폴로지 / 2. 입체 트윈」 탭(.dt-mode-tabs) 숨김, 층 선택은 유지.
  예전에 2D·3D 를 화면에 끼워 둔(dock) 상태면 자동 해제(`TX.fusion.undock`).
- test/smoke.js 18_admin_regression: 메뉴 순회에서 `.tx-nav-dwg` 제외 + 「2D·3D 도면」이 뷰어를 여는지 별도 확인.

## v3.3 — 목록 화면 한 줄 방식 · 2D 실 크기 조절
- `html.tx-pg-compact` (`.page-heading` 이 있는 ADMIN 화면: 설비 목록·설비 트윈·점검 이력·QR 자산·데이터 관리):
  제목 줄(.page-heading)·현황 카드(section.metrics) 숨김 → 상단 줄에 현황 칩 `.tx-top-met`(등록·정상·주의·이상, 누르면 원래 필터) +
  화면 버튼 `.tx-top-acts`(엑셀 내보내기·등록 등, 원래 버튼을 대신 누름). 화면 안 「2D·3D 통합 뷰어」 버튼(.tx-entry-btn) 모두 숨김.
- 76-roomedit `TwinX.roomEdit = {open, close, pending, toAdmin, overrides}`: 2D 에서 실 선택 → 손잡이 8개(크기)·✥(이동).
  초안 실 = `TX.quick.setRoomGeom(id, g)`(③ 단계에서는 패널 편집기 사용), ADMIN 실 = localStorage `twinx_room_ov_v1` 보정(모델 훅으로 2D·3D 반영)
  → 「ADMIN에 저장」: adminSync.raw 의 01_건물층실 X·Y·W·H, 02_설비마스터 X·Y, 05_도면매핑 범위 갱신 → 백업 후 push(autoApply), 성공 시 보정 비움.

## v3.4 — 2D 실 크기 마우스 직접 조절
- 76-roomedit: 2D 도면에서 실의 변/모서리에 마우스를 올리면 커서가 ↔ ↕ ⤡ 로 바뀌고, 실을 먼저 선택하지 않아도 바로 끌어서 크기 조절(캡처 단계 pointerdown). 실 내부 드래그는 기존대로 화면 이동.
- 보정 캘리브레이션·벽 그리기·빠른등록 편집 중에는 비활성.

## v3.5 — 도면 등록 시 벽 자동 인식 → 실 자동 구성
- 75-autoplan `detectRooms/autoRooms/isClean`: 도면 전체에서 벽(어둡고 무채색)으로 닫힌 영역을 모두 찾음. 문틈은 팽창 단계(1~20px)로 막고, 작은 실부터 채택(합쳐진 큰 영역·건물 전체 제외). 바깥·이중벽 틈·글자·빗금 영역은 크기/종횡비/채움률로 제외. Otsu 임계 `<=` 로 수정(순흑백 도면에서 벽 0 인식 버그).
- autoCrop: 잘라낼 바깥이 실제 어두운 앱 화면일 때만 자름(깨끗한 도면 외벽 안쪽으로 잘리던 문제).
- 65-quick: ② 도면 올리기 → (실 없는 층·핀 없음·깨끗한 도면이면) 자동으로 실 생성 후 ③으로 이동. ②·③에 「🧱 벽 자동 인식」, ③에 「자동 인식 실 지우기」. 실 `auto:'wall'`. 장변/단변>4 는 복도. ② 안내를 3단계 요약으로 단순화.
- 60-workbench/76-roomedit (ADMIN 2D 도면 배경): 업로드 후 깨끗한 도면이면 확인창 → 인식 실을 ADMIN 01_건물층실에 `층코드-Ann` 으로 추가(백업 후 push). 패널에 「벽 자동 인식 → 실 만들기」.
- 사진 도면(isClean=false)은 자동 생성하지 않고 버튼으로만.

## v3.6 — 화면 정리 + 「🛠 도면 도구」 리본 + 점검 설비만 배치 (77-tools)
- 상단 툴바: 분할·계통도·장애 시뮬레이션·내보내기·「현행화▾」 숨김(CSS), 단축키 3·4 끔(`TX.simpleViews`), 상태바 시뮬레이션 표시 숨김. 저장된 분할·계통도 보기로 열리면 2D. (코드상 split/topo 는 유지 → 스모크 테스트 호환)
- 「도면 도구」 버튼 → 2D 위 리본: 도면(올리기·자동 스캔/벽 인식/축척/바로잡기/배경) · 실(그리기/클릭 인식/크기 조절) · 구조(문/트레이/라이저) · 설비(점검 설비) · 자료(더보기 = 기존 현행화 메뉴: 등록 패널·결과서 변환·백업 등).
  - 간이 현행화 초안이면 `TX.quick.tool(name)`(65)로, ADMIN 자료면 77 자체 도구. 문·트레이·라이저는 `TX.workbench.geomTool(kind)`(60).
  - ADMIN: 그린 실(`층-Nnn`)·배치 설비(`실-Enn`)는 localStorage `twinx_tools_pending_v1` 저장 대기 → 2D 초록 점선 표시 → 「ADMIN에 저장」(백업 후 push).
- 점검 설비: `TX.report2.data()` 행을 (건물·층·점검 위치·설비)로 묶고, 점검 위치 글자 ↔ 실 이름으로 실을 찾아 배치. 적힌 층이 트윈에 없으면 다른 층 실로 보내지 않음. 못 찾으면 「도면에서 실 지정」(기억: `twinx_tools_assign_v1`). 단독판은 `TX.quick.addEquip`.
- 66: 단독판 결과서 변환 측정에 equip·location·building·floorText 저장(대시보드 설비 묶음 개선).
- 20-shell: Esc 처리에 `TwinX.escHooks` → 그리기 도구·2점 맞춤·문/트레이 지정·리본이 먼저 Esc 처리(이전엔 뷰어가 닫힘).

## v3.7 — 데이터 관리 항목별 전체 삭제 · 시범 자료 삭제 · 도면 삭제 (78-datadel, ADMIN 전용)
- ADMIN 「데이터 관리」 각 시트 머리(.panel-heading, `0N_시트명`)에 「🗑 ○○ 전체 삭제」, 시범 자료가 있으면 「시범 자료 삭제」. 확인창(대상 개수) → 백업 → adminSync.push(autoApply).
  - 건물층실: 실·설비 전체 + 연결·이력·매핑(정리) + 트윈 도면 이미지 · 설비마스터: 설비 + 연결·이력 · 연결/이력/규칙: 그 시트만.
  - 도면매핑 → 「도면 전체 삭제」: ADMIN 검증이 실 있는 층마다 매핑 행을 요구하므로 행은 두고 도면파일경로 비움·기준점 0·크기를 실 범위+1m 로 초기화, 트윈 도면 이미지 전체 삭제.
- 77 도면 도구 리본 「🗑 도면 삭제」: 현재 층 도면 이미지만 삭제(실·설비 유지).
- 빈 ADMIN 자료는 시범 자료로 대체되지 않음(10-data 기존 동작) — 삭제 후 새로고침해도 빈 상태 유지 확인.

## v3.8 — 실·층 삭제 (77-tools · 76-roomedit · 65-quick)
- 도면 도구 리본: 실 「🗑 실 삭제」(도면에서 실 클릭, 여러 개) · 층 「🗑 층 삭제」(현재 층). 2D 실 편집 막대에도 「🗑 삭제」.
- ADMIN: 삭제는 저장 대기(`twinx_tools_pending_v1` delRooms/delFloors) → 모델 훅이 저장 전까지 2D·3D 에서 숨김 → 「ADMIN에 저장」 시 실·소속 설비·연결·이력 제거, 층 삭제는 매핑·도면 이미지까지. 실만 지워 빈 층은 「실 미지정」 자리표시로 층 유지. 「취소」는 대기 비우고 ADMIN 자료 다시 읽기.
- 초안(단독판): `TX.quick.delRoom`(설비는 미배치로) · `TX.quick.delFloor`(실·설비·연결·도면 삭제) 즉시 반영.
- 리본이 열리면 실 편집 막대·2점 맞춤 막대·패널을 리본 높이(`--tx-tl-h`)만큼 아래로.

## v3.9 — 삭제 후 남는 설비 정리
- 77: ADMIN 자료가 바뀔 때마다 저장 대기(`twinx_tools_pending_v1`)를 ADMIN 실·층과 대조해, 없어진 실의 대기 설비·실·삭제 표시를 버림(cleanPend). `TX.tools.clearPending('assets'|'all')`.
- 78: 설비마스터·시범 자료 삭제 성공 시 대기 설비, 건물층실 삭제 시 대기 전체·실 지정 기억까지 비움 → 다음 「ADMIN에 저장」 때 지운 설비가 되살아나지 않음.
- 「점검 설비」 배지: 실이 정해져 바로 놓을 수 있는 측정 위치 수만 표시(실 못 찾은 항목 제외), 설명 툴팁 추가 — 기존 설비 개수가 아님.

## v3.10 — 층이 없어도 「도면 올리기」로 바로 등록 · 「층 추가」
- 77: 층이 없을 때 「📄 도면 올리기」 → 건물·층 입력(예: 본관 1층, 별관 B1) → 도면 선택 → (깨끗한 도면이면) 벽 인식 실 → 확인 → ADMIN 저장(층코드 `BDnn-Fnn`/`BDnn-Bnn`, 같은 건물명이면 기존 건물코드, 매핑 행 추가, 실이 없으면 자리표시) → 저장 후 그 층 2D 로 다시 열고 리본 유지. 층 묶음에 「➕ 층 추가」(같은 흐름, 이미 있는 층이면 그 층에 올리기).
- 65: `TX.quick.tool('upload')` 층이 없으면 건물·층 입력 후 층 생성, `'upload_new'` 는 항상 새 층.
- 60: `TX.underlay.get` — 층이 새로 생겨 저장 키(건물명|층코드)가 바뀐 도면을 같은 층코드로 다시 연결(층코드가 한 건물에만 있을 때).

## v3.11 — 단독 프로그램(ICT_Twin_Standalone.html)을 기본으로: ADMIN 저장·문구 제거
- 단독판은 모든 도구가 이 PC 초안(65-quick)으로만 동작: 77 `quick()` 은 단독판에서 항상 true, 76 `wallsToAdmin` 도 단독판이면 초안 벽 인식 → ADMIN 저장 확인창·백업 다운로드·화면 이동 없음.
- 「검증 후 저장」 때마다 묻던 백업 다운로드 확인창 제거(백업은 「더보기 → 백업 저장」에서만).
- 단독판 화면의 ADMIN 문구 제거/대체(2D 도면 주석, 실측 배지 설명, 결과서 변환 안내·메뉴, 대시보드 출처). 단독판 사업장 기본 이름 「우리 사업장」.
- 단독판 툴바: 「점검결과」 → 「대시보드」(통합 보기) + 「측정목록」 버튼.
- 단독판 측정: 결과서 원본의 설비·위치·건물·층을 모델 측정에 유지(측정목록 설비 구분, 점검 설비 배치에 사용).
- Esc: 대시보드 창이 떠 있으면 먼저 닫음(이전엔 도구 리본이 Esc 를 가져감).
- ICT_Twin_ADMIN_6.html 은 그대로 유지(추후 ADMIN 연동 시 사용).

## v3.12 — 시각화 레이어 ON/OFF 정리 + 트레이 즉시 표시
- 20-shell 「레이어」 팝업: 칩 → ON/OFF 스위치 목록(이름·설명·ON/OFF 글자), 「모두 켜기/모두 끄기」, 안내문 줄바꿈 깨짐 수정(본문 span), 단독판은 「등록 상태 기준 색」.
- 77 모델 훅: 층에 트레이(그린 경로·추정)가 하나도 없고 실이 2개 이상이면 실 배치로 경로 추정(복도 중심선 간선 + 실 중심 지선, 복도 없으면 실 중심 연결) → 단독판에서도 「케이블 트레이」를 켜면 2D·3D 에 바로 보임. 그린 경로가 있으면 그 경로만 사용. `f.traysEst`.
- 트레이를 켰는데 그 층에 경로가 없으면 「도면 도구 → 트레이」 안내 토스트.
- 리본이 열려 있으면 구조 편집·도면 배경 패널을 오른쪽에 둠(도면 가림 방지).

## v3.13 — 단독판 간편 등록 4단계 + 3D 트레이(시안 B·D)
- 65 (단독판만): 등록 패널을 ① 사업장·층 ② 도면 등록 ③ 실 이름 ④ 설비 연동 으로 재구성(기존 5단계·현행화표 붙여넣기는 ADMIN판에만).
  - ① 사업장 이름 · 「본관 1층」식 층 추가 · 결과서에 적힌 층 한 번에 추가 · 층 삭제 · 결과서 올리기(먼저 올리면 층·실 이름 제안). 층이 아직 없어도 결과서 위치·층을 `D.measurements` 에서 읽음.
  - ② 층마다 「도면 올리기」(벽 자동 인식 → ③으로) · 「벽 다시 인식」 · 현재 층 축척/바로잡기/90° 회전.
  - ③ 실 이름 입력에 점검 위치 목록(datalist) · 「아직 실이 없는 점검 위치」 칩을 누르고 도면의 실을 클릭하면 그 이름으로 바뀜 · 일치 표시 · 실 그리기/클릭 인식/위치 편집/삭제.
  - ④ `TX.tools.groups()` 기준 연동됨/연동 가능/실 못 찾음 · 「모두 연동」(`TX.tools.place`) · 「실 지정」(`TX.tools.assign`) · 대시보드/측정목록/3D 바로가기.
  - 단계 완료 표시(ezDone), `TX.quick.tool()` 의 단계 번호가 새 구성과 일치(올리기=②, 실 그리기=③).
- 40-scene3d: 케이블 트레이 레이어를 시안 D(바닥 위 0.45m)·시안 B(보는 실 범위로 잘라 천장 아래)에도 표시. 레이어 안내문에 「3D 트레이: 시안 A·B·D」.

## v3.14 — 좌측 메뉴가 있는 통합 앱(ICT_Twin_ADMIN_6.html)을 단독 운영처럼: 조용한 저장
- 기본 사용 파일: ICT_Twin_ADMIN_6.html (좌측 측정 대시보드·측정목록·설비 트윈·2D·3D 도면·설비 목록·점검 이력·QR 자산·데이터 관리). 모든 자료는 이 PC 브라우저에 저장(서버 없음).
- 71 `push(autoApply)` → `quiet()`: 저장 중 전체 화면 「저장 중」 표시, 끝나면 원래 좌측 메뉴 · 도면(2D/3D·층) · 도면 도구 리본으로 자동 복귀(실패 시엔 검증 화면 그대로). 화면이 「설비 트윈」 등으로 넘어가던 현상 해소.
- 71 `backup(reason)`: 저장 직전 자동 백업(사유가 「… 전」, 삭제·초기화 제외)은 파일 저장 창 없이 IndexedDB `twinx_autobak_v1` 에 최근 5개 보관. 삭제·초기화·수동 백업만 파일로.
- 확인창 제거: 벽 인식 실 저장, 새 층 저장, 도면 도구 「저장」, 실 크기 「저장」(삭제 확인은 유지). 화면 문구의 「ADMIN에 저장/ADMIN 자료」 → 「저장/등록 자료」, 불러오기 알림 문구 정리.

## v3.15 — 점검앱 결과서 자동 인식·자동 등록 + 화면의 ADMIN 문구 일괄 제거
- 66 `parseAppReport(file)`: 점검앱이 만든 결과서(docx)의 「(n-m) OO설비 점검표」 + 표(설치위치 / 점검항목·점검내용 / 점검결과 / 비고)를 그대로 읽음(점검앱 자체 파서와 같은 규칙). 점검결과 ○/X/ㅡ → 양호/불량/해당없음, 비고의 숫자+단위 → 측정값·단위, 설치위치(「본관 7층 TPS」) → 건물·층·점검 위치, 현장 명칭·점검 기간 → 사업장·점검일. 「표 50」 같은 요약표는 무시.
  - 인식되면 열 맞춤 화면 없이 요약표만 보여 주고 바로 자동 등록: 통합 앱은 측정 엑셀 등록 → 확인창의 점검일 입력 → 「검증된 측정자료로 교체」 자동 클릭 → 모델 즉시 새로고침(대시보드·측정목록·도면), 단독판은 점검일 질문 없이 「트윈에 반영」.
  - ○/X 만 있고 비고에 숫자가 없는 점검 항목은 대시보드 측정에서 제외(요약에 개수 표시). 점검앱 형식이 아니면 기존 열 맞춤 화면 그대로.
- 화면 문구: 모든 JS 문자열의 「ADMIN …」 표현을 「등록 자료 / 저장 / 측정 / 등록 상태」 등으로 바꿈(코드 식별자·정규식은 그대로). 결과서 화면 단계 「④ 대시보드 등록」, 버튼 「대시보드에 등록」.

## v3.16 — 좌측 메뉴 정리
- 74-msdash.css: 좌측 「건물 탐색」 트리(.tree-title/.tree)와 하단 「PC 저장형 HTML」 안내(.sidebar-bottom) 숨김.

## v3.17 — 삭제 대기 중인 층을 다시 만들 때 도면 등록 안 되던 문제
- 원인: 「층 삭제」 후 저장하지 않은 층(저장 대기)은 화면에서 숨겨지는데, 같은 이름으로 「층 추가」하면 「이미 있는 층」으로 판단해 숨겨진 옛 층에 도면을 올림 → 화면엔 「층 없음」.
- 77: `applyPending(t)` 로 저장 대기(실·설비 추가, 실·층 삭제)를 표에 반영하는 공용 함수. 새 층 만들기에서 같은 층이 삭제 대기 중이면 옛 층 자료를 지우고(wipe) 새 층으로 만든 뒤 대기 중 변경과 함께 한 번에 저장.
- 71 `push`: 도면 도구 외 다른 저장(벽 인식·실 크기 등)도 저장 대기를 함께 실어 저장하고, 성공 시 대기 비움(데이터 관리 전체 삭제는 제외). 「현행화 ▾」 안내 문구 → 「도면 도구 → 더보기」.

## v3.18 — 새 층 도면이 아주 크게(빈 화면) 잡히던 문제 · 저장 중 화면 깜빡임
- 원인: 05_도면매핑의 도면너비·도면높이는 「축척(mm) 단위」(실제 mm = 도면너비 × 축척)인데 새 층 저장에서 mm 값을 축척 100 과 함께 넣어 층이 100배 커짐 → 도면·실이 점처럼 작아져 안 보임.
- 77 새 층: 축척 10 · 도면너비 = mm/10. 76(실 크기·벽 인식)·77(저장 대기) 의 도면 범위 확장도 `mm / 축척` 으로, 78 도면 초기화도 축척 10 기준.
- 10-data: 600m 를 넘는 매핑 값(이미 잘못 저장된 층)은 무시하고 실 범위·기본 크기로 표시 → 기존 파일도 바로 정상 표시.
- 「저장 중」 덮개를 불투명하게(#0b1220) → 저장하는 동안 데이터 관리·대시보드 화면이 비쳐 보이며 왔다갔다 하던 현상 제거.

## v3.19 — 벽 인식 후 층이 수십 km 로 커지던 문제
- 원인: 층 범위 = 실 범위 ∪ 도면 이미지 범위(60 모델 훅)인데, 「도면 올리기」가 새 이미지를 **현재 층 범위(이전 이미지 포함)** 에 맞춰 배율을 정함 → 이전 오류(v3.18 전 단위 문제)로 커진 이미지에 맞춰 다시 커지는 누적 → 89,794,000mm 층, 벽 인식 실은 구석에 아주 작게.
- 60 `fitToFloor`: 도면 이미지를 뺀 원래 층 범위(`_b0`) 기준, 600m 넘으면 기본 40m 배율. 층 범위 합치기에서 600m 넘는 이미지 배율은 제외. 저장소에서 읽을 때 600m 넘는 배율은 자동 복구(장변 40m, 원점) 후 저장.
- 75 `autoRooms`: 300m 넘는 실 후보 버림. 10-data: 600m 넘는(또는 좌표 2km 밖) 실은 도면에서 제외(invalid).

## v3.20 — 삭제 때 백업 저장 창 · 첫 화면의 예전 대시보드 깜빡임
- 71 `backup()`: 「수동 백업 / 단독 운영판 백업」(사용자가 누른 백업)만 파일로 내려받고, 저장·삭제·초기화 직전 자동 백업은 모두 IndexedDB(twinx_autobak_v1, 최근 5개)에 조용히 보관 → 삭제할 때마다 「다른 이름으로 저장」 창이 뜨고 그 창에 막혀 삭제가 진행되지 않던 현상 제거. 78 확인 문구도 「브라우저에 보관」으로.
- 74-msdash.css: 새 대시보드가 붙기 전(.tx-msx-on 전)에도 ADMIN 기본 대시보드 블록(.ms-kpis/.ms-charts 와 그 필터·건수 줄)을 숨김(visibility) → 처음 실행 때 예전 그래프가 잠깐 보이던 현상 제거. 예전 화면을 일부러 켠 경우(`tx-msx-off`)만 표시.
