# 빈티지 캘린더 무드보드 · 캘린더 디자인 레퍼런스

라이브: **https://newrangx.github.io/vintage-calendar-board/**

**2026-12-29 전면 개편** — ‘캘린더 디자인 자체가 주인공’인 레퍼런스만 남긴 **35건**(국내 8 · 일본 16 · 해외 4 · 아카이브 7) 무드보드. 눈이 편한 옅은 무채색 배경 + **3분류(✓ 확인 완료 · ♥ 좋아요 · ✕ 건너뛰기)** + 실제 판매 확인 **쇼핑몰 바로가기 22건** + **추가 이미지 67장(23건)**.

## 기능

- **옅은 무채색 UI** — 배경 `#F6F7F8`, 카드 `#FFFFFF` + 얇은 뉴트럴 테두리 `#E5E7EB` (진한 아이보리 `#f3ede2` 제거). 다크 모드 토글 유지(중립 다크 `#141518`).
- **3분류 + 상단 탭 1:1 연동** — `미확인`(기본) · `✓ 확인 완료` · `♥ 좋아요` · `✕ 건너뛰기` · `전체`(건너뛴 항목 제외). 항목마다 한 상태만 유지(다른 분류를 누르면 이동), 활성 버튼을 다시 누르면 해제. 모든 분류는 `localStorage` + Supabase DSync(`vintage_calendar_board`)로 폰·PC 동기화.
- **✕ 건너뛰기 사유 칩 12종** — 복수 선택 + 직접 메모 1줄. **누적 선택 횟수가 많은 사유가 앞쪽 자동 정렬**(배지로 횟수 표시). 저장하면 목록에서 즉시 숨겨지고, 토스트의 **실행 취소(Undo)** 로 되돌릴 수 있음. `✕ 건너뛰기` 탭에서 사유 확인·분류 해제.
- **제거된 버튼** — `★ 개편 후보`(+후보만 필터), `⇄ 비교 담기`(비교함 바·2개 비교 모달 전체), `✎ 메모` 기능 제거.
- **기존 저장 호환** — `vcb_state_v1`의 `likes`/`skips`/`skipReasons`(옛 단일 `reason` 문자열 → 사유 코드로 자동 변환) 및 DSync `likes`/`skips`/`skipReasons` 키 그대로 사용. 새 키는 `done`(✓ 확인 완료).
- **쇼핑몰 바로가기 ↗** — 상세 모달에서 **2026-12-29 실제 판매가 확인된 22건**에만 노출(`target="_blank" rel="noopener noreferrer"`). 품절·단종·비매품·미확인은 버튼 대신 사유 문구만 표시.
- **상세 모달 경량화** — 큰 대표 이미지 → 핵심 메타(가격·평점/리뷰·구매/순위·판매처·크기·용지·형태) → 3분류 버튼 + 쇼핑몰 바로가기 → **추가 이미지 2~3장 크게** → `판매·개편 아이디어`(배경·테두리 없는 일반 텍스트) → 원본 링크·이미지 출처·아카이브 라이선스. `타이포 · 색감 · 그리드`, `구성·디자인 포인트` 영역 제거.
- **필터** — 국가 · 시대 · 형태 · 가격대 · 판매처 · **🔥 인기 판매(베스트셀러 4건)** · 검색 · 정렬(큐레이션/가격/리뷰/시대). 0건인 필터 칩은 숨김.
- **상단 필터 접기·펼치기(2026-12-30)** — 탭 줄 오른쪽 `필터 ▾` 버튼으로 검색·정렬·필터 칩 패널을 접고 편다. 활성 필터(칩·검색·정렬) 개수는 버튼 배지로 표시. **모바일(≤768px)은 첫 진입 시 기본 접힘** — 상단은 탭 줄 한 줄(47px · 화면의 5.6%)만 고정되고, 펼친 패널은 스크롤하면 함께 지나가는 일반 흐름이라 스크롤 중에도 카드가 가려지지 않는다. 모바일에서는 취향 축·조회 요약도 패널 안으로 이동하고 헤더를 47px로 압축(첫 카드 위치 545→131px, 첫 화면 노출 카드 2→4장). PC는 기본 펼침 유지, 같은 버튼으로 접기 가능(접으면 탭 줄 59px만 고정). 상태는 `localStorage` `vcb_filter_collapsed_v1`에 저장.
- **모달 닫기** — `ESC` · 바깥(백드롭) 클릭 · 모바일 아래로 스와이프.
- 상단 핀터레스트 취향 축(접힘 기본) 유지.

## 큐레이션 재정비 — 75건 → 35건 (40건 제외)

기준: **숫자 타이포 · 그리드 분할 · 레이아웃 · 빈티지 인쇄/리소그래피 · 색 조합 · 특색 있는 구성 등 캘린더 디자인 자체가 주인공**인 레퍼런스만 유지.

### 제외 A — 사용자 `건너뛰기` 실데이터 (11건)
2026-12-29 Supabase `vintage_calendar_board`의 `skips`(읽기 전용 조회, 쓰기 없음): `ar10, et03, jp13, jp17, jp18, ov11, ov13, us03, us04, us05, us07` (사유 칩은 비어 있었음 · `likes` 활성 0건 · `notes` 0건).

| id | 사례 | 유형 |
|---|---|---|
| ar10 | 1950 Lehigh Portland Cement Calendar | 석유화+날짜 |
| et03 | Art Nouveau Perpetual Calendar — Vienna Secession (Heinrich Lefler, 1900) | 명화 복원+만년 |
| jp13 | Cynthia Hart's Victoriana Wall Calendar 2027 | 비토리안 콜라주 |
| jp17 | Cat Page-A-Day Gallery Calendar 2027 | 고양이 사진 365 |
| jp18 | Audubon Birds Page-A-Day Calendar 2027 | 조류 사진 365 |
| ov11 | Vintage Perpetual Desk Calendar 1960s | 황동 다이얼 기구물 |
| ov13 | Art Page-A-Day Gallery Calendar 2027 | 명화 365 |
| us03 | 2027 Japanese Woodblock Wall Calendar (Cavallini) | 하와세 하스이 목판 |
| us04 | 2027 Garden Flowers Wall Calendar (Cavallini) | 정원 꽃 일러스트 |
| us05 | 2027 Italia Wall Calendar (Cavallini) | 이탈리아 여행 포스터 |
| us07 | Art Nouveau 2027 Wall Calendar (Grupo Erik) | 아르누보 일러스트 |

### 제외 B — 입체 기구물·만년 기계식 (2건)
| id | 사례 | 사유 |
|---|---|---|
| ov12 | Perpetual desk/wall calendar c.1900 (City of Melbourne) | 원형 목재+황동 고리 만년 기구물 |
| ov14 | 1950s Vintage Perpetual Calendar · Made in Japan | 금속 플립식 만년 기구물 |

### 제외 C — 그림·사진·명화·도판·패턴 재현 중심, 달력은 부속 (26건)
| id | 사례 | 사유 |
|---|---|---|
| ov01 | Birdwatching 2026 Wall Calendar (Cavallini) | 자연사 도판 12점 (us03~05와 동일 시리즈) |
| ov02 | Herbarium 2026 Desk Calendar (Cavallini) | 식물 표본 도판 |
| us01 | 2027 Vintage Travel Wall Calendar (Cavallini) | 빈티지 여행 포스터 도판 |
| us02 | 2027 Flora and Fauna Wall Calendar (Cavallini) | 박물학 도판 |
| us06 | 2027 New York Wall Calendar (Cavallini) | 뉴욕 랜드마크 일러스트 도판 |
| us08 | The Collectible Teapot Wall Calendar 2027 (Workman) | 찻주전자 사진 12점 |
| jp14 | William Morris Gallery Mini Wall Calendar 2027 | 모리스 벽지 패턴 |
| jp15 | 2027 Car Collection NK8725 (新日本カレンダー) | 클래식카 일러스트 |
| jp22 | ほぼ日 weeksdays 日めくり 2027 | 폴라로이드 사진 365 |
| ov04 | England By Rail: Vintage Travel Posters 2026 (Tate) | 여행 포스터+미니 달력, 2026년판 |
| ov07 | MOOMIN 2026 Daily Tear-Off | 캐릭터 IP 일러스트, 2026년판 |
| ov08 | Garden Study Kitchen Calendar 2027 (Rifle Paper) | 정원 일러스트 |
| jp02 | 오비완 미니 벽걸이 (신일본카렌다) | 캐릭터 일러스트가 주인공 (jp01 LP형은 유지) |
| et05 | Wabi Sabi Black Cat Desk Calendar 2027 (ZenAndZany) | 수묵 흑고양이 일러스트(제작사 AI 보조 명시) |
| kr01 | 2027 레트로 빈티지 달력 (온기아틀리에) | 레트로 키친 일러스트가 주인공 |
| kr02 | 2026 빈티지 탄생화 일러스트 (열두달꽃다비) | 탄생화 일러스트 |
| kr03 | 2027 탁상달력 ‘꽃을 그리다’ (작은달 스튜디오) | 꽃 일러스트 |
| kr07 | 2027 A3 빈티지 포스터 달력 유럽 감성 사진 (근처문구점) | 유럽 사진+여백 |
| kr13 | 빈티지 패브릭 캘린더 (닷하우스) | 패브릭 공예·옛 일러스트 |
| ov10 | Free Printable Art Calendar 2026 (Picture Box Blue) | 퍼블릭 도메인 명화 모음 |
| et01 | Art Nouveau Butterfly Year Planner (Theo Nieuwenhuis 1911) | 명화 복원 연간 포스터 |
| et02 | William Morris Perpetual Calendar (EtoilePolaris) | 벽지 패턴 만년 달력 |
| ar05 | Japanese Calendar with Verses by Osman Edwards (1900) | 일본 목판화+영문시 |
| ar09 | Charley Patton 1930 Paramount promo calendar | 인물 사진+소형 달력 |
| ar11 | 1964 Freemans Dairy Calendar | 아기 사진+월력 |
| ar12 | Kalender 'Antwerpen' 1980 | 겨울 풍경화+연도 숫자 |

### 제외 D — 구판 중복 (1건)
| id | 사례 | 사유 |
|---|---|---|
| ov05 | HUMAN MADE 2026 WALL CALENDAR | jp11(HUMAN MADE 2027)과 동일 시리즈 2026년판 중복 |

## 남긴 35건 (큐레이션순)

jp03 레이와 대지부 일력 · jp08 뉴레트로 2027 탁상 · ar01 1881 Jacob's Oil 광고 달력 · jp01 오비완 LP 벽걸이 · ar02 1883 Clark's Mile-End · ov03 Stendig Calendar · ar07 Luther kalendari 1920 · jp09 레트로 카세트테이프형 · ar03 Kalender 1900 · jp04 달과 역 일력 · jp10 쇼와 레트로 명함 크기 미니 · ar04 Kalenderblad juli 1900 · ov06 Himekuri Daily Tear-Off No.6 · ar08 Soviet calendar 1930 · ar06 일본 컬러 목판 달력 1867 · jp06 2026 일력 B7 · jp05 크림색 3개월 벽걸이 · ov09 Vintage Calendars Printable · kr04 ‘어머! 이건 꼭 사야해’ · jp07 문자월표 캘린더 · jp11 HUMAN MADE 2027 · kr05 레트로·순우리말 리필용 · jp12 eric 일력 2027 · kr06 근처문구점 레트로 벽걸이 · kr08 무드선셋 컬러 포스터 A3 · kr09 221B Studio · kr10 퍼니즈 롤링레트로 · kr11 오첵 15개월 · kr12 아르누보 레트로 A2 · jp16 THE・文字 NK8163 · jp19 神宮館日めくり 大 · jp20 葛西薫 2027年カレンダー · jp21 にっぽんのいろ日めくり · jp23 めでたや 日めくり 2호 미니 · et04 2027 페이퍼룸 큰달력(제주 리소그래프)

## 쇼핑몰 바로가기 — 22건 (2026-12-29 확인)

실제 판매 페이지를 열어 구매 버튼·재고 표시를 확인한 곳만 링크했습니다.

| id | 쇼핑몰 | 확인값 |
|---|---|---|
| kr04 | 아이디어스 | 11,900원 · 구매하기/장바구니 |
| kr05 | 아이디어스 | 6,900원 · 구매하기/장바구니 |
| kr06 | 오늘의집 스토어 | 10,500원 · 바로구매 |
| kr08 | 오늘의집 스토어 | 16,000원 · 바로구매 |
| kr09 | 오늘의집 스토어 | 10,000원 · 바로구매 |
| kr10 | 오늘의집 스토어 | 13,900원 · 바로구매 |
| kr12 | 알라딘 | 9,800원(정가 18,000원) · 바로구매/장바구니 (북채널 16,200원) |
| jp01 | 暦生活(543life) | 2,530엔 · 2027년판 판매중 |
| jp03 | 暦生活(543life) | 990엔 · 2027년판 판매중 |
| jp04 | Yahoo!쇼핑 なごみ | 1,210엔 · 카트 Active |
| jp05 | Yahoo!쇼핑 トーダン | 1,595엔 · 카트 |
| jp07 | 모노타로 | 748엔(세금 포함) · 4일 이내 출하 |
| jp08 | HIGHTIDE 공식 | 1,078엔 · 카트 |
| jp09 | Amazon JP | 988엔 · 카트 |
| jp10 | 和敬静寂 온라인숍 | 165엔 · instock |
| jp16 | Amazon JP | 1,222엔 · 카트 |
| jp19 | 라쿠텐 神宮館縁堂 | 1,760엔 · InStock |
| jp20 | 라쿠텐 Shinwa Shop | 1,540엔 · InStock |
| jp23 | 라쿠텐 和紙の店めでたや | 770엔 · InStock |
| ov03 | Stendig 공식 스토어 | $96 · available |
| ov06 | Super Nook | $15.99 · Add to cart |
| et04 | 페이퍼룸 스토어(soseng.net) | 33,000원 · 2027년판 판매중 (Etsy 리스팅은 2026년판) |

**쇼핑몰 링크 미표시(검증 결과)**: kr11 하이모리 재고 0(구매 불가) · jp06 2026년판 요도바시 페이지 접속 불가(2027년판은 별도 상품 H2 日めくり B7, ISBN 9784522646526) · jp11 HUMAN MADE는 15,000엔 이상 구매 증정 노벨티(단품 판매 없음) · jp12 tplaza Out of stock · jp21 판매처 다수(라쿠텐·핸즈(HANDS) 등)이나 개별 페이지 재고 미확인 · ov09 무료 PDF(판매 아님) · 아카이브 7건.

## 추가 이미지 — 23건 67장

각 항목의 상품 페이지에서 확보한 내지·디테일·월간 레이아웃 컷을 `assets/{id}_2.webp`~`{id}_4.webp`(최대 900px WebP)로 저장하고 상세 모달에 크게 표시합니다. AI 생성·중복 없이 실제 확보된 장수만 표기(2장: jp16·jp20 / 3장: 나머지 21건). 미확보 12건(아카이브 7건 + kr12·jp06·jp07·jp11·ov06)은 0장.

## 데이터 기준 (2026-12-29)

- 원본: 뮤대리 무드보드 39건 + Wikimedia Commons 아카이브 12건 + 2026-12-29 해외 베스트셀러 24건 → 위 기준으로 35건 유지.
- 가격·리뷰·평점·순위·크기는 각 판매 페이지에서 확인된 값만 표기, 미확인은 "미확인". 원화 환산은 2026-12-28 환율 참고값.
- 베스트셀러 필터 4건: jp16(Amazon JP 17위) · jp19(라쿠텐 14위) · jp20(라쿠텐 18위) · jp21(라쿠텐 70위).
- 이미지 출처·라이선스: `CREDITS.md`

## 파일

- `index.html` · `styles.css` · `app.js` — 대시보드
- `data.js` — 35건 데이터 (대표 이미지 `img`, 추가 이미지 `extras`, 확인된 판매처 `shop`, 미표시 사유 `shop_note`)
- `assets/` — 대표 35장(JPG) + 추가 67장(WebP)
- `dsync.js` — 뉴랑 대시보드 공용 동기화 엔진

## 로컬 확인

```bash
python3 -m http.server 8811
# http://127.0.0.1:8811/index.html
```
