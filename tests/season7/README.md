# 시즌 7 전략맵 Playwright 검사

통합 시트에서 전체 맵을 열고 선택한 구역의 전략 편집 화면으로 들어가는 경로를 검사합니다. 테스트 코드, 의존성, 브라우저, 결과물은 이 폴더에 분리되어 있습니다. 저장소 루트의 웹 페이지는 이 폴더를 불러오지 않습니다.

## 설치와 실행

Node.js 22 이상과 npm이 필요합니다. 기준 실행 환경은 Node.js 24와 Linux입니다. 저장소 루트에서 실행합니다.

```sh
cd tests/season7
npm ci --ignore-scripts
npm run install:browser
npm test
```

Linux에서 Chromium 시스템 라이브러리도 필요하면 `npm run install:browser -- --with-deps`를 사용합니다. 최초 설치 때 npm과 Playwright 다운로드 서버에 접근합니다. 기본 브라우저 경로는 이 폴더의 `.browsers/`입니다. 브라우저를 따로 관리하는 환경에서는 `PLAYWRIGHT_BROWSERS_PATH` 또는 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`를 지정할 수 있습니다.

| 목적 | 명령 |
| --- | --- |
| 전체 회귀 검사 | `npm test` |
| 좌표 관련 검사 | `npm run test:coords` |
| PC 또는 모바일만 실행 | `npm test -- --project=desktop` / `npm test -- --project=mobile` |
| 좌표 정합성 집중 검사 | `npm test -- coordinates.spec.js` |
| PNG만 검사 | `npm test -- export.spec.js` |
| AST 공용지도, 권한, 연맹별 배치 게시와 날짜별 점령 기록 | `npm test -- public.spec.js` |
| 공용지도 무응답과 저장 결과 대조, 원본 보관, 복사본 열기 | `npm test -- public.spec.js --grep '공용지도.*응답'` |
| 점령지 가운데 연맹명, 시설 복원, 작전 마커와 글자 크기 | `npm test -- display.spec.js --grep '건물 가리기'` |
| 점령 날짜와 도형 이동, 크기 조절, 기기 저장 실패와 복사본 복원 | `npm test -- display.spec.js --grep '점령 날짜 배치\|공유 미연결'` |
| 대각선 양쪽 반 칸 점령, 교차점의 상회와 크리스털 크기 | `npm test -- placement.spec.js --grep '수로 양안\|관문 교차점'` |
| 상회 크기, 겹친 건물과 일반 건물 분리 적용 | `npm test -- placement.spec.js --grep '상회 표식'` |
| 워터마크 1% 저장, 제작자 PIN, 같은 색 6개와 4개 연맹의 무늬 선택 및 복원 | `npm test -- display.spec.js` |
| 2진영 색상과 점령 칸별 약자, 초소 주변과 전체 400칸의 PNG 위치 | `npm test -- display.spec.js --grep '2진영\|약자'` |
| 크리스털 150%와 160%, 같은 종류의 시설 크기 일괄 변경 및 복구 | `npm test -- placement.spec.js --grep '일괄'` |
| 모바일 상단 두 줄과 하단 도구의 간격, 터치 영역 및 메뉴 | `npm test -- ui.spec.js` |
| 마지막 실패 항목 재실행 | `npm test -- --last-failed` |
| 같은 조건으로 3회 반복 | `npm test -- --repeat-each=3` |
| HTML 결과 열기 | `npm run report` |

한 건이라도 실패하면 종료 코드는 0이 아닙니다. 이미 발견한 결함도 일반 단언으로 남겨 뒀습니다. 재시도, 예상 실패 처리, 오차가 난 칸을 허용하는 예외가 없습니다. 수정 후에는 실패한 항목부터 재현하고 전체 검사를 다시 실행합니다. 한 번 실행할 때마다 직전 결과를 덮어쓰므로 비교할 보고서는 먼저 복사합니다.

- `playwright-report/index.html`에서 항목별 실패 화면과 측정값을 확인합니다. `data/` 폴더도 함께 보관합니다.
- `test-results/results.json`은 자동 비교용입니다. `attachments`의 JSON에는 화면 배율, 검사 수, 실패 수와 앞쪽 실패 표본 최대 10개가 들어갑니다.
- 자세한 추적이 필요하면 `PW_TRACE=1 npm test -- coordinates.spec.js`로 실행합니다. 추적 파일에는 문서와 소스가 포함될 수 있으므로 공유 전 검토합니다.
- `.github/workflows/season7-playwright.yml`은 관련 파일을 변경하는 PR과 수동 실행용입니다. 체크아웃은 읽기 전용이며 배포 단계는 없습니다. 결과 보관 기간은 7일입니다. 워크플로 파일이 원격 저장소에 반영된 뒤 사용할 수 있습니다.

## 격리 방식

- `@creator` 검사에서만 테스트용 제작자 계정을 사용합니다. PIN의 승인과 거부는 브라우저 안의 모의 서버에서 처리합니다. 운영 PIN을 입력하거나 파일에 저장할 필요가 없습니다.
- `support/fixture.js`가 `https://season7.test/213-server/sheet.html` 요청에 로컬 파일로 응답합니다. 별도 웹 서버나 실계정 로그인이 필요 없습니다.
- 실제 `sheet.html`의 내장 편집기와 시즌 7 어댑터, 지도 정의, CSS를 실행합니다. 로그인과 작업공간 API는 `support/backend.js`에서 가상 관리자와 테스트용 공용지도로 응답합니다. Pretendard Variable은 고정된 로컬 패키지를 사용합니다.
- 테스트마다 새 브라우저 컨텍스트를 사용합니다. 저장과 복귀 검사는 그 컨텍스트의 임시 저장소만 사용합니다. 허용하지 않은 요청과 WebSocket은 차단하고 테스트를 실패시킵니다. 서비스 워커는 비활성화합니다.
- 브라우저 콘솔 오류, 처리되지 않은 예외와 Promise 거부, HTTP 오류, 예상 밖의 서버 호출은 어느 시나리오에서든 실패입니다. `browser-errors` 첨부에서 원인을 확인합니다.

## 좌표 판정 기준

- 전체 맵은 20×20구역입니다. 화면의 열과 행은 1부터, 저장 키는 0부터 시작합니다. 게임 좌표는 X와 Y 모두 1~1599이고 Y는 위로 증가합니다. 전체 맵의 왼쪽 위에서 오른쪽 아래로 가는 정규화 좌표를 u, v라고 하면 화면 표시는 `1 + floor(1599 × u)`, `1599 − floor(1599 × v)`입니다.
- 전략맵의 X와 Y는 각각 오른쪽, 아래로 증가합니다. 구조물의 x, y는 점유 영역의 왼쪽 위 칸이고 경로 화살표는 칸 중심으로 저장됩니다. 전체 맵 게임 좌표와 혼용하지 않습니다.
- 내부 경계에서는 현재 코드가 사용하는 내림 연산을 기준으로 왼쪽과 위쪽 변을 포함합니다. 정확한 선은 오른쪽 또는 아래쪽 칸에 속합니다. 이 기준은 프로젝트 코드에서 해석한 규칙입니다.
- 조작은 Playwright 마우스와 터치, 두 손가락 동작은 Chromium 터치 이벤트로 검사합니다. 실제 픽셀보다 더 작은 간격으로 비교할 때는 편집기의 포인터 이동 처리기에 좌표를 전달해 표시 문자열과 비교합니다. 크기별 전수 검사는 빈 테스트 전장에 내장 크기 조절 명령 `__resizeBattle`를 호출합니다.
- 저장된 칸과 화면의 칸은 완전히 일치해야 합니다. 캔버스와 PNG의 마커 경계 검출에서만 픽셀 반올림으로 인한 중심 차이를 최대 1기기 픽셀까지 허용하고, 그 중심을 다시 칸으로 환산해 같은 위치임을 확인합니다.

## 검사 파일

| 파일 | 검사 대상 |
| --- | --- |
| `specs/display.spec.js` | 진하기 조절과 복원, 제작자 권한, PIN 오류와 승인, 숨김 만료, 같은 색의 영역과 화살표, 화면과 PNG의 칸별 약자 |
| `specs/coordinates.spec.js` | 기본 시설 17곳, 모든 칸 중심, 축별 게임 좌표, 내부 경계의 양옆과 선 위, 화면과 저장값 |
| `specs/public.spec.js` | AST 첫 화면, 내 작업본 복귀, 게시 취소와 권한 확인, 연맹별 전투 계획 분리, 날짜별 저장과 복원 |
| `specs/placement.spec.js` | 신전, 관문 7종과 방향, 쉘터, 방주 코어, 대각선 양쪽 초소, 교차점 추출지, 구간 확대와 맞춤 복귀, 개별 삭제와 복원 |
| `specs/gestures.spec.js` | 마커 위치, 이동과 확대, 영역 색칠과 지우기, 샛길과 수로 구분, 화살표 변경과 삭제, 다시 열기 |
| `specs/export.spec.js` | 실제 PNG 다운로드, 크기, 픽셀 위치, 정방향과 역방향 선택, 취소, 원본 보존 |
| `specs/ui.spec.js` | 한글 글꼴, 도구 가림과 넘침, 가로와 세로 화면의 메뉴 위치, 지우기 5종과 관문 버튼 정렬, 시설 삭제 잠금, 연맹 색과 방향 선택 |

검사 범위와 재현 방법은 [검증 보고서](REPORT.md)를 참고하세요.
