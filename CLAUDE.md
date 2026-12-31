# 밴드업 아이엘츠 작업 안내

이 저장소의 최신 `main`을 기준으로 작업한다. GitHub Pages가 웹앱을 제공한다. 다른 컴퓨터의 작업 폴더, 과거 대화, 예전 배포 ZIP이나 별도의 리딩 코드는 필요 없다. 작업 중인 브랜치가 있으면 최신 변경을 비교하고 다른 사람이 수정한 기능을 보존한다. 진행 상황과 검증 결과는 한국어로 알린다.

## 화면과 소스

| 화면 | 시작 파일 | 수정할 곳 |
| --- | --- | --- |
| [은수님 운영 앱](https://pekay0147.github.io/bandup/u/eunsu-c7g3/) | `u/eunsu-c7g3/index.html` | 공통 기능은 `src/app/*.js`와 `beta/eunsu_*`, 개인 설정은 시작 파일과 `data/students/eunsu-c7g3.json` |
| [은수님 베타](https://pekay0147.github.io/bandup/u/eunsu-c7g3/beta/) | `u/eunsu-c7g3/beta/index.html` | `beta/eunsu_build.py`가 공통 코드와 `beta/eunsu_*.js`, `beta/eunsu_home.css`를 합쳐 `beta/eunsu-app.js`, 베타 HTML과 매니페스트를 생성 |
| [공통 가입 및 로그인](https://pekay0147.github.io/bandup/start.html) | `start.html` | `BANDUP_START`, `startSharedApp`, `studentLogin`, `data/starter.json`과 Supabase의 `/access` |
| 선생님 관리 | `rec.html` | 녹음, 학생 코드 및 목표 관리. [서버 안내](supabase/README.md) 참고 |

앱은 두 갈래로 관리한다. **아이엘츠 수업 앱**은 이 저장소에 있고, 큐카드는 선생님이 수업 뒤 학생 파일에 직접 넣으며 학생마다 기능이 달라도 된다. **general 앱**은 `bandup-app`의 `integration/unified`에 있고, 큐카드는 모의고사에서 자동으로 생기며 모든 회원의 기능이 같아야 한다. 학생 자료를 general 저장소에 섞지 않는다.

수업 앱(`group`이 `ielts`인 학생과 은수님 운영 앱)은 `beta/eunsu_build.py`가 만드는 `lesson-app.js`와 `lesson-style.css`를 읽는다. 공통 기능은 `data/lesson.json`에서 켜고, 학생 파일에 같은 이름의 값을 적으면 그 학생에게만 다르게 적용된다. 수업 홈의 복습·바리스타는 `beta/eunsu_home.js`의 `lessonApp` 부분이다.

unified 앱(`bandup-app`의 `integration/unified`)에서 가져온 기능은 `beta/uni/`에 있다. 그쪽 `pages/`의 파일을 그대로 복사한 것이고, `beta/eunsu_build.py`의 6-1 단계가 수업 앱 코드에 붙인다. 학생 파일에 `"uni": true`가 있는 사람에게만 보인다(지금은 서린님, 문현주님). 들어 있는 것은 리스닝 연습(Part 1·2), 필수 단어 500, 문법 공부하기(문법 탭), 오답 노트(리스닝·문법)다. 수업 앱의 `cards` 탭은 수업 큐카드라서 오답 노트는 `notes` 탭을 쓴다. 고칠 때는 unified 쪽을 고친 뒤 다시 복사하고, 연결 부분만 `beta/uni/glue.js`와 `glue.css`에서 고친다. 자료는 `data/listening-part1.json`, `data/listening-part2.json`, `data/essential.json`, `data/grammar-quiz.json`, 음성은 `audio/listen/`이다.

`build_app.py`는 `src/app/*.js`를 파일명 순서로 합쳐 `app.js`를 만들고 `src/app/.built`에 결과를 기록한다. 소스와 생성물을 함께 커밋한다. 은수님 베타는 `beta/eunsu-app.js`를 읽는다. 생성 파일만 수정하면 다음 빌드에서 사라진다. `build_students.py`는 전체 학생 페이지를 다시 쓰므로 사용 시 개인별 스크립트 설정이 사라지지 않았는지 확인한다.

## 기능별 소스

`src/app/`에서 기능을 찾는다. 가입과 초기화는 `01-start.js`, 리딩 진입과 탭은 `02-stats-tabs.js`, 리딩 화면과 채점은 `19-words-reading.js`다. 문법 분석기와 운영 홈은 `04-home.js`, idiom은 `10-idioms.js`, 단어장은 `11-my-words.js`, 퀴즈는 `14-word-quiz.js`에 있다. 베타 홈은 `beta/eunsu_home.js`에서 수정한다.

## 유지할 동작

- [운영 리딩](https://pekay0147.github.io/bandup/u/eunsu-c7g3/?tab=reading)과 [베타 리딩](https://pekay0147.github.io/bandup/u/eunsu-c7g3/beta/?tab=reading)은 루트 `reading-214.json`의 같은 214문항을 사용한다. `D.reading`이 켜진 화면에서 `createReadingPractice`를 바로 연다. 공통 가입 페이지의 학생 인증은 별도다.
- 리딩 자료는 공개 저장소의 JSON 배열이다. 각 묶음에 book, test, part, title, questionPage, keyPage와 questions가 있다. 문항에는 no, claim, passage, pages, answer, why, evidence가 있다. 원본 PDF는 실행에 필요 없다. 운영·베타 모두 214문항만 제공한다. 이전에 있던 자체 제작 16문항은 삭제했다.
- 교재 13~20권과 Passage 1~3을 합쳐 무작위로 출제한다. 홈에 번호표를 두지 않는다. 문제 안에 출처를 표시한다. 답을 고른 뒤에만 노란색으로 근거를 표시한다. Not Given은 가장 가까운 관련 표현과 어떤 정보가 빠졌는지 설명한다.
- 리딩 진도는 `bandup-reading-<slug>`, 순서는 `bandup-reading-order-<slug>`에 저장한다. 문항 ID는 `book.test.part.no`다. 같은 기기와 브라우저에서 은수님 운영·베타가 같은 기록을 읽는다. 다른 브라우저나 기기로 자동 복제되지 않는다. 예전 16문항 기록은 따로 둔다.
- 은수님 운영 앱은 `lesson-app.js`를 쓰지만 시작 파일의 개인 설정은 그대로 둔다. 큐카드는 수업 회차 카드다. 모의고사 큐카드는 베타에만 있다.
- 은수님 운영 홈은 `BANDUP_HOME`으로 오늘의 철자와 캡처 안내를 숨긴다. 하단 철자 탭은 유지한다. 오늘의 idiom은 한국 시간 자정마다 바뀌고 오른쪽에 한국어 뜻을 표시한다. 베타 홈의 구성은 별도다.
- `BANDUP_VOCAB_CHOICES`는 단어장 퀴즈에서 정답과 유사한 보기를 고른다. `BANDUP_HIDE_ADD_IN_FORM`은 입력 중 중복된 직접 추가 버튼을 숨긴다.
- `BANDUP_SENTENCES`와 `renderSentenceParser`는 문장 분리, 결과 재사용, 실패한 부분 재시도를 담당한다. `grClausePair`는 긴 복문이나 유효하지 않은 분석을 절별로 처리한다. 서버 한도와 대기열 동작은 `supabase/parse-*.test.mjs`로 확인한다.

## 변경과 확인

1. 최신 `main`에서 작업 브랜치를 만든다. 웹앱은 저장소 루트에서 `python3 -m http.server 8000 --bind 127.0.0.1`로 열 수 있다. 주소는 `http://127.0.0.1:8000/u/eunsu-c7g3/`와 그 아래 `beta/`다.
2. 수정 후 `python3 build_app.py`와 `python3 beta/eunsu_build.py`를 순서대로 실행한다. 두 소스가 동시에 변경되어 충돌하면 차이를 먼저 검토한다. 전체 배포용 `sh bump.sh`는 이 두 명령을 실행하고 캐시 버전을 갱신한다. 이 명령은 여러 학생의 시작 페이지를 함께 바꾸므로 배포 범위와 실제 변경 목록을 대조한다.
3. Node.js 24 이상에서 다음 검사를 실행한다. 테스트는 실제 학생의 API 한도를 소모하지 않는다.

```sh
node --check app.js
node --check beta/eunsu-app.js
node --test tests/*.test.mjs supabase/*.test.mjs
```

4. 새 브라우저 프로필로 운영·베타의 홈 → 리딩 연습과 `?tab=reading` 링크를 확인한다. 0 / 214문항, 랜덤 출제, 채점, 근거 표시, 오답 복습, 새로고침 시 이어 풀기를 확인한다. `start.html`은 로그인 전 학생 본인인증을 보여야 한다.
5. 배포 요청이 있으면 검증한 변경만 최신 `main`에 병합한다. 병합 전에 원격에 새 커밋이 생겼으면 함께 검토하고 다시 검사한다. Pages에 반영된 두 앱의 버전과 실제 화면을 재확인한다.

## 서버와 기기

웹앱 배포와 Supabase 배포는 별개다. `supabase/functions/speak-fix/index.ts`는 학생 인증, 문법 분석, 음성 인식과 첨삭을 처리한다. 현재 이 함수의 AI 요청은 Groq로 간다. 서버 변경은 [Supabase 안내](supabase/README.md)에서 해당 작업의 설정과 테스트를 확인한다. 기존 서비스의 비밀 값은 서버 설정에서 관리한다. 개인 키, 발급 코드, 로그인 세션, 실제 학생의 기록을 문서나 테스트에 복사하지 않는다. iOS 설치 앱은 [iOS 안내](ios/README.md)를 참고한다.
