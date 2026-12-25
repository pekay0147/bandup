/* ---------- 그럴싸한 오답 보기 고르기 (단어 퀴즈·젤리 공통) ----------
   품사·구/단어·철자 모양(앞뒤 글자)·길이가 비슷한 걸 우선. 후보 = 내 단어장 + 사전(glossary). 뜻이 같거나 겹치면 제외. */
const DX_SKIP=new Set(["관사","대명사","전치사","접속사","감탄사","조동사"]);
function dxPos(w,ko){ const g=G&&G[String(w).toLowerCase()]; if(g&&g[0]) return g[0].replace(/\s.*$/,"");
  if(/\s/.test(String(w).trim())) return "구"; const k=String(ko||"").trim().replace(/[\(\[].*?[\)\]]/g,"").split(/[,/·]/)[0].trim();
  if(/다$/.test(k)) return "동사"; if(/(한|인|적인|운|은|는|ㄴ)$/.test(k)) return "형용사"; if(/게$|히$|로$/.test(k)) return "부사"; return "명사"; }
const dxNorm=t=>String(t||"").replace(/\s+/g," ").trim().toLowerCase();
function dxKoShort(ko){ return String(ko||"").split(/,\s*/).slice(0,2).join(", ").trim(); }
function dxLev(a,b){ if(Math.abs(a.length-b.length)>3) return 9; const d=Array.from({length:b.length+1},(_,i)=>i); for(let i=1;i<=a.length;i++){ let p=d[0]; d[0]=i; for(let j=1;j<=b.length;j++){ const t=d[j]; d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1)); p=t; } } return d[b.length]; }
/* 뜻의 분야(자연·음식·사람·직업…)가 같은 단어를 오답으로 우선: 'water(물)'에 '불·바다·얼음'처럼 헷갈리는 보기가 나오게 */
const DX_F=[["nature","물 불 비 눈 강 산 숲 땅 흙 돌 풀 꽃 해 달 별 섬 빛 열","바다 호수 하늘 공기 바람 구름 얼음 나무 자연 날씨 햇빛 햇볕 폭풍 번개 안개 온도 기온 계절 봄 여름 가을 겨울 해변 모래 파도 언덕 들판 사막 연기 먼지 가스 증기 홍수 가뭄 지진 기후 풍경 경치 시골 정원 식물 씨앗 잎 뿌리 태양 지구 우주 행성","water|river|sea|ocean|lake|rain|snow|wind|cloud|sky|air|fire|ice|tree|forest|mountain|hill|weather|sun|moon|star|beach|sand|wave|storm|flower|plant|grass|season|spring|summer|autumn|winter|smoke|dust|gas|steam|flood|climate|scenery|landscape|garden|seed|leaf|earth|space|planet|light|heat"],["food","밥 빵 차 술 국 쌀 면 맛 떡 콩 꿀 잼","음식 고기 생선 과일 채소 야채 우유 커피 맥주 와인 주스 수프 설탕 소금 기름 국수 계란 달걀 치즈 버터 케이크 과자 간식 디저트 식사 아침 점심 저녁 요리 식당 메뉴 재료 양념 후추 소스 샐러드 사과 바나나 딸기 포도 감자 양파 마늘 당근 토마토 닭 돼지 소고기 해산물 음료 초콜릿 사탕 아이스크림 피자 햄버거 샌드위치 라면 김치 반찬 식욕 배고","food|bread|rice|meat|fish|fruit|vegetable|milk|coffee|tea|beer|wine|juice|soup|sugar|salt|oil|noodle|egg|cheese|butter|cake|snack|dessert|meal|breakfast|lunch|dinner|restaurant|menu|ingredient|sauce|salad|apple|banana|potato|onion|garlic|chicken|pork|beef|seafood|drink|chocolate|candy|pizza|sandwich|dish|cuisine|recipe|flavou?r|taste|appetite"],["people","형 딸 남 님","아버지 어머니 엄마 아빠 부모 누나 언니 오빠 동생 아들 아이 아기 남편 아내 할머니 할아버지 삼촌 이모 고모 사촌 친척 가족 친구 이웃 남자 여자 사람 소년 소녀 어른 손님 낯선 조카 형제 자매 쌍둥이 연인 애인 부부 어린이 청소년 노인 성인 주민 시민 관광객 승객 고객 환자 방문객 동반자 룸메이트 지인 조상 세대","father|mother|dad|mom|mum|parent|brother|sister|son|daughter|child|kid|baby|husband|wife|grandm|grandf|grandp|uncle|aunt|cousin|relative|family|friend|neighbou?r|man|woman|person|people|boy|girl|adult|guest|stranger|nephew|niece|sibling|twin|couple|teenager|elderly|resident|citizen|tourist|passenger|customer|patient|visitor|companion|acquaintance|ancestor|generation"],["jobs","","작가 의사 간호사 선생 교사 교수 학생 경찰 요리사 가수 배우 화가 기자 변호사 판사 군인 농부 운전사 기사 직원 사장 상사 동료 비서 과학자 기술자 예술가 선수 감독 점원 종업원 바리스타 약사 치과 조종사 승무원 소방관 정치인 대통령 회계사 디자이너 개발자 사진작가 음악가 번역 통역 강사 코치 심판 관리자 매니저 고용주 근로자 노동자 전문가 초보자 자원봉사 시인 소설가 편집자 연구원 은퇴자 지원자 후보자","writer|author|doctor|nurse|teacher|professor|student|police|chef|cook|singer|actor|actress|painter|journalist|reporter|lawyer|judge|soldier|farmer|driver|employee|staff|boss|colleague|coworker|secretary|scientist|engineer|artist|athlete|player|director|clerk|waiter|waitress|barista|pharmacist|dentist|pilot|firefighter|politician|president|accountant|designer|developer|photographer|musician|translator|instructor|coach|referee|manager|employer|worker|expert|beginner|volunteer|poet|novelist|editor|researcher|retiree|applicant|candidate"],["body","몸 코 입 귀 손 발 팔 목 등 배 피 뼈 병 약 이 혀 뇌 살 침 땀 털 숨","머리 얼굴 다리 어깨 심장 피부 건강 질병 통증 치료 수술 감기 기침 부상 상처 근육 무릎 손가락 발가락 허리 가슴 눈물 증상 알레르기 두통 복통 불면 비만 체중 다이어트 운동 헬스 병원 진료 처방 백신 암 당뇨 혈압 면역 수면 잠 피로 뇌진탕 가려","body|head|face|eye|nose|mouth|ear|hand|foot|feet|leg|arm|neck|shoulder|back|stomach|heart|blood|bone|skin|health|disease|illness|pain|medicine|treatment|surgery|cold|cough|injury|wound|muscle|knee|finger|toe|chest|tear|symptom|allergy|headache|insomnia|obesity|weight|diet|exercise|hospital|prescription|vaccine|cancer|diabetes|immune|sleep|fatigue|concussion|itch|brain|tongue|breath|sweat"],["feeling","","기쁜 기쁨 행복 슬픈 슬픔 화난 분노 걱정 불안 초조 긴장 두려 무서 놀란 놀라 지루 지친 피곤 외로 부끄 창피 당황 자랑 질투 부러 실망 만족 감동 감사 미안 후회 그리 우울 신나 흥분 편안 차분 짜증 답답 뿌듯 설레 감정 기분 스트레스 안도 혼란 좌절 절망 희망 자신감 용기 죄책 수치 향수 공감 동정 애정 사랑 미움 증오","happy|happiness|joy|sad|angry|anger|worr|anxi|nervous|afraid|scared|fear|surpris|bored|boring|tired|lonely|embarrass|ashamed|proud|pride|jealous|envy|disappoint|satisf|moved|grateful|sorry|regret|miss|depress|excit|relax|calm|annoy|frustrat|thrill|emotion|mood|feeling|stress|relief|confus|despair|hope|confiden|courage|guilt|shame|homesick|empath|sympath|affection|love|hate"],["time","때 날 달 해 밤 낮 주 초 분 전 후","시간 시대 순간 오늘 내일 어제 아침 저녁 오전 오후 새벽 주말 평일 휴일 연휴 방학 휴가 올해 작년 내년 과거 현재 미래 최근 요즘 나중 이전 이후 동안 기간 일정 마감 기한 세기 연도 날짜 요일 월요일 생일 기념일 하루 매일 매주 매년 항상 가끔 자주 종종 드물 이미 아직 곧 방금 즉시 마침내 결국 처음 마지막 잠시 영원 일찍 늦게 정시","time|era|age|moment|today|tomorrow|yesterday|morning|evening|afternoon|night|dawn|weekend|weekday|holiday|vacation|year|past|present|future|recent|lately|later|before|after|during|period|schedule|deadline|century|date|day|week|month|hour|minute|second|birthday|anniversary|daily|weekly|always|sometimes|often|rarely|already|yet|soon|immediately|finally|eventually|first|last|forever|early|late|punctual"],["place","집 방 길 곳 문 벽 층 역 절 탑 성 궁 밭 논","건물 아파트 주택 사무실 학교 대학 병원 교회 도서관 박물관 미술관 극장 영화관 공원 광장 시장 가게 상점 백화점 마트 은행 우체국 경찰서 공항 항구 정류장 다리 거리 도로 골목 도시 마을 동네 지역 나라 국가 수도 고향 교외 시내 중심 장소 위치 현장 부엌 주방 거실 침실 화장실 욕실 지하 옥상 계단 복도 입구 출구 창문 지붕 마당 주차장 카페 호텔 숙소 농장 공장 체육관 수영장 경기장 놀이터 궁전 사원 유적 관광지 이웃 근처","house|home|room|building|apartment|flat|office|school|university|college|hospital|church|library|museum|gallery|theat|cinema|park|square|market|shop|store|mall|supermarket|bank|post office|station|airport|port|harbou?r|stop|bridge|street|road|alley|city|town|village|neighbou?rhood|area|region|country|nation|capital|hometown|suburb|downtown|cent(re|er)|place|location|site|kitchen|living room|bedroom|bathroom|toilet|basement|roof|stairs|corridor|entrance|exit|window|door|wall|floor|yard|parking|caf|hotel|accommodation|farm|factory|gym|pool|stadium|playground|palace|temple|landmark"],["transport","차 배 표","자동차 버스 지하철 기차 열차 비행기 택시 자전거 오토바이 트럭 운전 교통 통근 출퇴근 환승 승차 탑승 좌석 요금 티켓 여권 비자 수하물 짐 여행 관광 항공 노선 주차 신호등 횡단보도 고속도로 교통체증 연착 지연 출발 도착 편도 왕복 예약 예매 목적지 여정 일정표 지도 길찾기","car|bus|subway|underground|metro|train|plane|flight|taxi|cab|bike|bicycle|motorcycle|truck|drive|traffic|commut|transfer|board|seat|fare|ticket|passport|visa|luggage|baggage|travel|trip|journey|tour|airline|route|park|highway|motorway|delay|depart|arriv|one-way|return|book|reserv|destination|itinerary|map|transport|vehicle|ship|boat|ferry"],["money","돈 값 빚 세 삯","가격 비용 요금 월급 급여 임금 수입 소득 지출 예산 저축 대출 이자 세금 할인 환불 영수증 현금 카드 계좌 은행 투자 주식 이익 손해 손실 경제 무역 수출 수입 사업 거래 판매 구매 쇼핑 소비 고객 시장 상품 제품 브랜드 광고 계약 보험 연금 재산 부자 가난 비싼 싼 저렴 사치 팁 기부 보증금 집세 임대 물가","money|price|cost|fee|salary|wage|pay|income|expense|budget|saving|loan|interest|tax|discount|refund|receipt|cash|card|account|bank|invest|stock|profit|loss|econom|trade|export|import|business|deal|sale|sell|buy|purchase|shopping|consum|customer|product|goods|brand|advert|contract|insurance|pension|wealth|rich|poor|expensive|cheap|affordable|luxury|tip|donat|deposit|rent|afford|debt|bargain|worth"],["study","책 글 말 펜 시 답","공부 학습 수업 강의 숙제 과제 시험 성적 점수 학점 졸업 입학 전공 과목 수학 과학 역사 영어 언어 문법 단어 어휘 발음 문장 읽기 쓰기 듣기 말하기 교육 지식 연구 논문 보고서 발표 토론 질문 대답 설명 예시 연습 복습 암기 필기 노트 교과서 사전 학위 장학금 등록금 학기 방학 동아리 교실 칠판 지도교수 유학 교환학생 자격증 기술 재능 능력 실력 이론 개념 주제 요약 번역 독서 문학 소설 시험기간","study|learn|class|lesson|lecture|homework|assignment|exam|test|grade|score|credit|graduat|major|subject|math|science|history|english|language|grammar|word|vocabulary|pronunc|sentence|read|writ|listen|speak|educat|knowledge|research|paper|essay|report|presentation|debate|question|answer|explain|example|practi[cs]e|review|memori[sz]e|note|textbook|dictionary|degree|scholarship|tuition|semester|term|club|classroom|abroad|certificate|skill|talent|ability|theory|concept|topic|summar|translat|literature|novel|poem"],["work","일 팀 직 업","직업 직장 회사 업무 근무 출근 퇴근 야근 회의 미팅 보고 프로젝트 마감 승진 해고 사직 퇴사 은퇴 취업 구직 면접 이력서 경력 경험 지원 채용 고용 계약 휴직 휴학 교대 근무시간 사무 부서 본사 지점 동업 창업 협력 협업 책임 의무 역할 임무 성과 실적 목표 계획 전략 관리 운영 조직 기업 산업 분야 전문 자영업 파업 노조 복지 출장 재택","job|work|career|office|company|firm|duty|shift|overtime|meeting|report|project|deadline|promot|fire|resign|quit|retire|employ|hire|recruit|interview|resume|cv|experience|apply|contract|leave|department|branch|headquarters|startup|cooperat|collaborat|responsib|role|task|mission|performance|goal|plan|strategy|manag|operat|organi[sz]|corporat|industry|field|profession|strike|union|welfare|business trip|remote|workload|colleague|occupation"],["tech","폰 앱 웹 칩","컴퓨터 노트북 휴대폰 핸드폰 스마트폰 전화 인터넷 온라인 웹사이트 이메일 메시지 문자 채팅 소셜 미디어 영상 동영상 사진 카메라 화면 스크린 키보드 마우스 배터리 충전 와이파이 데이터 파일 프로그램 소프트웨어 기술 기계 로봇 인공지능 기기 장치 전자 디지털 게임 텔레비전 라디오 뉴스 신문 잡지 방송 광고 팟캐스트 유튜브 검색 다운로드 업로드 비밀번호 계정 알림 링크 댓글 구독 스트리밍 헤드폰 이어폰 태블릿 가상 해킹 보안","computer|laptop|phone|mobile|smartphone|call|internet|online|website|email|message|text|chat|social media|video|photo|camera|screen|keyboard|mouse|battery|charg|wifi|data|file|program|software|technolog|machine|robot|ai|device|gadget|electronic|digital|game|tv|television|radio|news|newspaper|magazine|broadcast|podcast|youtube|search|download|upload|password|account|notification|link|comment|subscri|stream|headphone|earphone|tablet|virtual|hack|security|app|scroll"],["home","컵 솥 칼 붓 못 줄 끈 통 병 판 틀 솔 빗 종 초 등","가구 의자 책상 탁자 테이블 침대 소파 옷장 서랍 선반 거울 시계 램프 전등 커튼 카펫 이불 베개 담요 수건 비누 샴푸 칫솔 치약 휴지 쓰레기 접시 그릇 숟가락 젓가락 포크 냄비 프라이팬 냉장고 세탁기 청소기 전자레인지 오븐 에어컨 난방 선풍기 열쇠 자물쇠 가방 지갑 우산 상자 봉투 병 캔 도구 연장 망치 가위 풀 테이프 종이 연필 공책 장난감 인형 선물 물건 물품 소지품 짐 설거지 빨래 청소 집안일 다림질 정리 쓰레기통 재활용 주전자 피처 머그 빨대","furniture|chair|desk|table|bed|sofa|couch|wardrobe|closet|drawer|shelf|mirror|clock|watch|lamp|curtain|carpet|rug|blanket|pillow|towel|soap|shampoo|toothbrush|tissue|rubbish|trash|garbage|plate|bowl|dish|spoon|chopstick|fork|knife|pot|pan|fridge|refrigerator|washing machine|vacuum|microwave|oven|air conditioner|heater|fan|key|lock|bag|wallet|purse|umbrella|box|envelope|bottle|can|tool|hammer|scissors|glue|tape|paper|pencil|pen|notebook|toy|doll|gift|present|thing|stuff|item|belongings|chore|laundry|housework|iron|tidy|bin|recycl|kettle|jug|mug|cup|straw"],["clothes","옷 신 띠 천 실 솜 털","바지 치마 셔츠 티셔츠 재킷 코트 외투 스웨터 원피스 드레스 정장 양복 교복 유니폼 속옷 양말 신발 구두 운동화 부츠 샌들 슬리퍼 모자 장갑 목도리 스카프 넥타이 벨트 안경 선글라스 시계 반지 목걸이 귀걸이 팔찌 보석 화장 화장품 향수 머리카락 헤어 스타일 패션 유행 옷차림 의류 단추 지퍼 주머니 소매 사이즈 치수 세탁 다림질 맞다 어울리","clothes|clothing|pants|trousers|jeans|skirt|shirt|t-shirt|jacket|coat|sweater|jumper|dress|suit|uniform|underwear|sock|shoe|sneaker|trainer|boot|sandal|slipper|hat|cap|glove|scarf|tie|belt|glasses|sunglasses|ring|necklace|earring|bracelet|jewel|makeup|cosmetic|perfume|hair|style|fashion|trend|outfit|button|zip|pocket|sleeve|size|fit|suit|wear"],["animal","개 소 말 닭 새 쥐 곰 용 뱀 벌 양","동물 고양이 강아지 돼지 토끼 호랑이 사자 코끼리 원숭이 여우 늑대 사슴 기린 고래 상어 물고기 거북 개구리 곤충 벌레 나비 모기 파리 개미 거미 새끼 애완 반려 가축 야생 동물원 수의사 먹이 사료 둥지 꼬리 날개 깃털 발톱 멸종 서식지 종 캥거루 코알라","animal|cat|dog|puppy|kitten|cow|horse|pig|rabbit|tiger|lion|elephant|monkey|fox|wolf|deer|giraffe|whale|shark|fish|turtle|frog|insect|bug|butterfly|mosquito|fly|ant|spider|bird|chicken|mouse|rat|bear|snake|bee|sheep|pet|livestock|wild|zoo|vet|feed|nest|tail|wing|feather|claw|extinct|habitat|species|kangaroo|koala|wildlife"],["v_move","","가다 오다 걷다 달리다 뛰다 서다 앉다 눕다 일어나다 일어서다 올라가다 내려가다 들어가다 나가다 나오다 돌아가다 돌아오다 떠나다 도착하다 출발하다 움직이다 이동하다 멈추다 따라가다 지나가다 건너다 넘다 오르다 내리다 타다 날다 헤엄치다 수영하다 기다 미끄러지다 넘어지다 떨어지다 돌다 돌리다 흔들다 밀다 당기다 끌다 던지다 잡다 놓다 들다 옮기다 나르다 운반하다 도망치다 쫓다 서두르다 산책하다 방문하다 여행하다 돌아다니다 헤매다 다가가다 물러나다 피하다","^(go|come|walk|run|jump|stand|sit|lie|get up|climb|enter|leave|return|arrive|depart|move|stop|follow|pass|cross|ride|fly|swim|crawl|slip|fall|turn|spin|shake|push|pull|drag|throw|catch|hold|lift|carry|escape|chase|hurry|rush|stroll|visit|travel|wander|get around|approach|avoid|dip|pour|swirl)"],["v_speak","","말하다 이야기하다 얘기하다 대화하다 묻다 물어보다 대답하다 답하다 설명하다 발표하다 주장하다 제안하다 추천하다 권하다 조언하다 충고하다 설득하다 약속하다 거절하다 동의하다 반대하다 논쟁하다 다투다 싸우다 불평하다 칭찬하다 비판하다 비난하다 사과하다 감사하다 인사하다 부르다 외치다 소리치다 속삭이다 언급하다 알리다 전하다 보고하다 발음하다 번역하다 통역하다 표현하다 묘사하다 강조하다 요청하다 부탁하다 명령하다 경고하다 농담하다 거짓말하다 수다 떨다 야단치다 혼내다 연락하다 전화하다 무시하다","^(say|tell|talk|speak|chat|ask|answer|reply|respond|explain|present|claim|argue|suggest|recommend|advise|persuade|convince|promise|refuse|decline|agree|disagree|object|quarrel|fight|complain|praise|compliment|critici[sz]e|blame|apologi[sz]e|thank|greet|call|shout|yell|whisper|mention|inform|notify|report|pronounce|translate|interpret|express|describe|emphasi[sz]e|request|order|warn|joke|lie|tell off|contact|ignore|ghost|lash out|fess up)"],["v_think","","생각하다 믿다 알다 모르다 이해하다 기억하다 잊다 잊어버리다 배우다 깨닫다 알아차리다 알아내다 발견하다 찾다 추측하다 예상하다 기대하다 상상하다 꿈꾸다 바라다 원하다 희망하다 결정하다 결심하다 선택하다 고르다 비교하다 판단하다 평가하다 고려하다 의심하다 궁금하다 집중하다 계획하다 준비하다 분석하다 해결하다 인식하다 인정하다 받아들이다 여기다 간주하다 헷갈리다 혼동하다 망설이다 주저하다 고민하다 후회하다 반성하다 확인하다 확신하다","^(think|believe|know|understand|remember|forget|learn|reali[sz]e|notice|figure out|find out|discover|find|guess|expect|predict|imagine|dream|wish|want|hope|decide|choose|pick|compare|judge|evaluate|appraise|assess|consider|doubt|wonder|concentrate|focus|plan|prepare|analy[sz]e|solve|recogni[sz]e|admit|accept|regard|put .* down to|confuse|hesitate|regret|reflect|check|confirm|assume|suppose)"],["v_house","","씻다 닦다 청소하다 치우다 정리하다 빨다 세탁하다 말리다 다리다 요리하다 끓이다 굽다 볶다 튀기다 찌다 자르다 썰다 섞다 젓다 붓다 따르다 담다 채우다 비우다 열다 닫다 잠그다 켜다 끄다 꽂다 뽑다 걸다 놓다 두다 넣다 꺼내다 버리다 고치다 수리하다 설치하다 조립하다 꾸미다 장식하다 심다 기르다 키우다 가꾸다 물을 주다 먹이다 돌보다 쓸다 털다 문지르다 헹구다 데우다 식히다 얼리다 녹이다 맛보다 차리다 설거지하다 포장하다 싸다 풀다 묶다 접다 펴다","^(wash|wipe|clean|tidy|dry|iron|cook|boil|bake|roast|fry|steam|cut|chop|slice|mix|stir|pour|fill|empty|open|close|shut|lock|turn on|turn off|switch|plug|hang|put|place|take out|throw away|fix|repair|install|assemble|decorate|plant|grow|raise|water|feed|look after|take care|sweep|dust|scrub|rinse|heat|cool|freeze|melt|taste|serve|set the table|do the dishes|pack|wrap|unpack|tie|fold|brush|dip)"],["v_change","","만들다 짓다 세우다 건설하다 생산하다 제조하다 개발하다 발명하다 창조하다 디자인하다 바꾸다 변하다 변화하다 변경하다 고치다 개선하다 향상시키다 발전하다 성장하다 자라다 늘다 증가하다 줄다 감소하다 줄이다 늘리다 확대하다 축소하다 시작하다 끝내다 마치다 완성하다 계속하다 유지하다 중단하다 취소하다 연기하다 미루다 나빠지다 악화되다 좋아지다 회복하다 파괴하다 부수다 망가뜨리다 깨다 무너지다 사라지다 나타나다 생기다 일어나다 발생하다 퍼지다 확산되다 대체하다 교체하다 적응하다 조정하다 전환하다","^(make|build|construct|produce|manufacture|develop|invent|create|design|change|alter|modify|improve|enhance|grow|increase|rise|decrease|decline|drop|reduce|cut down|expand|shrink|start|begin|finish|end|complete|continue|keep|maintain|stop|cancel|postpone|put off|delay|deteriorate|worsen|recover|destroy|break|ruin|collapse|disappear|vanish|appear|emerge|occur|happen|spread|replace|adapt|adjust|convert|switch|linger|last)"],["a_quality","","좋은 나쁜 훌륭한 멋진 대단한 굉장한 놀라운 끔찍한 형편없는 완벽한 평범한 특별한 독특한 흔한 드문 이상한 정상적인 중요한 필요한 유용한 쓸모없는 편리한 불편한 효과적인 효율적인 가능한 불가능한 쉬운 어려운 간단한 복잡한 안전한 위험한 깨끗한 더러운 새로운 오래된 낡은 현대적인 전통적인 유명한 인기있는 비슷한 다른 같은 정확한 틀린 옳은 진짜 가짜 진정한 분명한 확실한 애매한 적절한 적합한 충분한 부족한 다양한 풍부한 해로운 이로운 건강한 신선한 맛있는 맛없는 매운 달콤한 쓴 짠 싱거운 순한 부드러운 딱딱한 거친 매끄러운 충격적인 불규칙한 견딜","^(good|bad|great|wonderful|amazing|awesome|terrible|awful|horrible|horrendous|perfect|ordinary|special|unique|common|rare|strange|weird|normal|important|necessary|useful|useless|convenient|inconvenient|effective|efficient|possible|impossible|easy|difficult|hard|simple|complex|complicated|safe|dangerous|clean|dirty|new|old|modern|traditional|famous|popular|similar|different|same|accurate|wrong|right|real|fake|genuine|clear|obvious|vague|appropriate|suitable|enough|sufficient|various|rich|harmful|beneficial|healthy|fresh|delicious|tasty|spicy|sweet|bitter|salty|bland|mild|soft|hard|rough|smooth|savou?ry|erratic|unbearable|versatile|stinky|fragrant)"],["a_person","","친절한 상냥한 착한 못된 무례한 예의 정직한 솔직한 성실한 게으른 부지런한 똑똑한 영리한 현명한 어리석은 멍청한 용감한 겁많은 소심한 수줍은 내성적인 외향적인 활발한 조용한 시끄러운 수다스러운 재미있는 유머 진지한 엄격한 너그러운 관대한 이기적인 겸손한 거만한 자신감 책임감 인내심 참을성 끈기 고집 까다로운 꼼꼼한 덜렁 신중한 충동적인 낙천적인 긍정적인 부정적인 비관적인 순진한 성숙한 유치한 독립적인 의존적인 사교적인 창의적인 열정적인 야심 냉정한 다정한 따뜻한 차가운 예민한 민감한 무뚝뚝한 태연한 취약한 믿을 신뢰 충실한 변덕","^(kind|nice|gentle|mean|rude|polite|honest|frank|diligent|hard-working|lazy|smart|clever|wise|intelligent|stupid|silly|foolish|brave|coward|timid|shy|introvert|extrovert|outgoing|active|lively|quiet|noisy|talkative|funny|humorous|serious|strict|generous|selfish|humble|modest|arrogant|confident|responsible|patient|impatient|persistent|stubborn|picky|fussy|meticulous|careless|careful|cautious|impulsive|optimistic|positive|negative|pessimistic|naive|mature|childish|independent|dependent|sociable|creative|passionate|ambitious|cold|warm|sensitive|blunt|nonchalant|vulnerable|reliable|trustworthy|loyal|moody|punctual|bossy|down to earth)"],["society","법 죄 표 권 군 왕","정부 정치 사회 문화 경제 환경 오염 공해 재활용 쓰레기 에너지 자원 전쟁 평화 범죄 경찰 법률 규칙 규정 정책 제도 권리 의무 자유 평등 차별 인권 선거 투표 국민 시민 인구 세대 이민 난민 빈곤 복지 교육 의료 종교 전통 관습 풍습 역사 유산 언어 민족 국제 세계 지구 기후변화 온난화 멸종 보호 보존 발전 개발 도시화 세계화 불평등 실업 고령화 저출산 공동체 지역사회 자원봉사 기부 금지 허가 벌금 처벌 감옥 재판 소송 뉴스 언론 여론 캠페인 시위 수출 무역","^(government|politic|society|social|culture|econom|environment|pollut|recycl|energy|resource|war|peace|crime|law|rule|regulation|policy|system|right|duty|freedom|equal|discriminat|election|vote|citizen|population|generation|immigra|refugee|poverty|welfare|religion|tradition|custom|history|heritage|ethnic|international|global|world|climate change|warming|protect|conserv|preserv|develop|urban|globali[sz]|inequal|unemploy|aging|community|charity|ban|permit|fine|punish|prison|trial|press|media|public opinion|campaign|protest|export|trade)"],["leisure","춤 공 붓 끈","취미 여가 휴식 운동 스포츠 축구 야구 농구 배구 테니스 탁구 골프 수영 달리기 조깅 등산 하이킹 요가 헬스 자전거 스키 스케이트 낚시 캠핑 소풍 산책 여행 관광 음악 노래 악기 피아노 기타 드럼 바이올린 춤 댄스 그림 미술 사진 영화 드라마 연극 공연 콘서트 전시 축제 파티 게임 보드게임 퍼즐 독서 소설 만화 수집 원예 요리 베이킹 뜨개질 공예 쇼핑 경기 시합 대회 우승 팀 선수 관중 응원 연습 훈련 오락 놀이 장난감 휴가 명절 기념 행사 모임 동호회 카라오케 노래방","^(hobby|leisure|rest|exercise|sport|soccer|football|baseball|basketball|volleyball|tennis|golf|swim|run|jog|hik|climb|yoga|gym|cycl|ski|skate|fish|camp|picnic|walk|travel|tour|music|song|sing|instrument|piano|guitar|drum|violin|danc|paint|draw|art|photo|movie|film|drama|play|performance|concert|exhibition|festival|party|game|puzzle|read|novel|comic|collect|garden|cook|bak|knit|craft|shop|match|competition|tournament|win|team|audience|cheer|practice|train|entertain|toy|event|gathering|club|karaoke)"]];
const DX_FC=DX_F.map(([n,ex,pre,en])=>[n,new Set(ex.split(" ").filter(Boolean)),pre.split(" ").filter(Boolean),new RegExp(en[0]==="^"? en+"(s|es|d|ed|ing)?( |$)" : "(^| )("+en+")(s|es)?( |$)","i")]);
const dxFCache=new Map();
function dxFields(w,ko){ const key=w+"|"+ko; if(dxFCache.has(key)) return dxFCache.get(key);
  const T=String(ko||"").split(",")[0].replace(/[~()\[\].·/=]/g," ").split(/\s+/).filter(Boolean), lw=dxNorm(w), out=new Set();
  for(const [n,ex,pre,en] of DX_FC){ if(T.some(t=>ex.has(t)) || T.some(t=>pre.some(p=>t.startsWith(p))) || en.test(lw)) out.add(n); }
  dxFCache.set(key,out); return out; }
function dxSameField(q,x){ const a=dxFields(q.w,q.ko); if(!a.size) return false; const b=dxFields(x.w,x.ko); for(const f of a) if(b.has(f)) return true; return false; }
function dxScore(q,x){ const a=dxNorm(q.w), b=dxNorm(x.w); let s=0;
  if(dxPos(q.w,q.ko)===dxPos(x.w,x.ko)) s+=4; if(/\s/.test(a)===/\s/.test(b)) s+=3;
  if(dxSameField(q,x)) s+=8;
  let p=0; while(p<a.length&&p<b.length&&a[p]===b[p]) p++; if(p>=3) s+=1;
  let e=0; while(e<a.length&&e<b.length&&a[a.length-1-e]===b[b.length-1-e]) e++; if(e>=3) s+=1;
  if(Math.abs(a.length-b.length)<=2) s+=1; if(a.length>4 && dxLev(a,b)<=2) s+=1; if(x.mine) s+=1;
  return s+Math.random()*1.5; }

/* 뜻이 비슷한 보기 막기: 같은 '의미 묶음'에 들어가는 단어끼리는 보기로 같이 안 나오게 */
const DX_CL=[
 ["like","좋아|관심|열광|빠져|빠지|좋아하|애호|즐기|즐겨|팬|흥미|매료|반하|미치|열정|열중|몰두","interest|into|keen|fond|crazy about|mad about|fan of|passionate|enjoy|love|hooked|obsess|addicted|appeal|attract|fascinat"],
 ["dislike","싫어|싫다|못 참|못참|질색|짜증|거슬|혐오|꺼리","hate|dislike|can't stand|cannot stand|loathe|annoy|get on my nerves|irritat|sick of|fed up"],
 ["freq","가끔|때때로|이따금|종종|자주|띄엄띄엄|했다 안 했다|매번|항상|늘|언제나|매일|하루도|보통|대개|대체로|거의","sometimes|occasionally|from time to time|now and then|now and again|on and off|every now|often|frequently|always|usually|daily|every single day|more often than not|regularly|on a daily basis|once in a blue moon|hardly ever|rarely|seldom"],
 ["soon","금방|곧|즉시|순식간|바로|당장|빨리|신속","in no time|immediately|instantly|right away|soon|quickly|in a flash|straight away"],
 ["happy","기쁜|기뻐|행복|신나|들뜬|황홀|만족","happy|delighted|thrilled|over the moon|on cloud nine|excited|pleased|satisfied|content"],
 ["sad","슬픈|우울|속상|낙담|실망","sad|depressed|down|upset|disappoint|discourag|gloomy|miserable"],
 ["worry","걱정|불안|초조|긴장|두려|무서|겁","anxious|anxiety|worried|nervous|scared|afraid|fear|frighten|tense|uneasy"],
 ["tired","피곤|지친|지치|녹초|기진|탈진|진이 빠|힘이 빠","tired|exhausted|worn out|drained|burned out|burnt out|knackered|run down"],
 ["angry","화나|화가|분노|짜증|열받","angry|mad at|furious|lose my temper|annoyed"],
 ["easy","쉬운|쉽|간단","easy|simple|piece of cake|effortless"],
 ["hard","어려운|어렵|힘든|힘겨|고생","difficult|hard|tough|challenging|struggle"],
 ["important","중요|핵심|필수","important|crucial|essential|vital|key|significant"],
 ["understand","이해|알아듣|파악|알아채|알아내","understand|get it|figure out|realis|realiz|notice|grasp|make sense"],
 ["remember","기억|떠오르|생각나|상기","remember|recall|remind|memory|come to mind|as far as I"],
 ["try","시도|해 보|해보|도전|노력|애쓰","try|attempt|have a go|give it a go|give it a shot|effort|strive"],
 ["stop","그만|멈추|중단|포기|끊","stop|quit|give up|cut down|cut back|drop out"],
 ["think","생각|여기|간주|보다|판단","think|consider|reckon|regard|find|believe|suppose"],
 ["help","돕|도와|도움|지원","help|assist|support|give a hand"],
 ["big","큰|거대|막대|엄청","huge|big|enormous|massive|giant|vast"],
 ["small","작은|조그|사소","small|tiny|little|minor"],
 ["money","돈|비싼|저렴|싼|가격|비용","expensive|pricey|cheap|cost|price|afford"],
 ["meet","만나|어울리|사귀|친해|잘 지내","get on with|get along|hang out|meet|socialis|socializ|make friends|hit it off"],
];
function dxClusters(w,ko){ const W=String(w||"").toLowerCase(), K=String(ko||""); const out=new Set();
  for(const [id,kr,en] of DX_CL){ if(new RegExp(kr).test(K) || new RegExp("\\b("+en+")").test(W)) out.add(id); } return out; }
function dxKoTokens(ko){ return new Set(String(ko||"").replace(/[~()\[\],.·/]/g," ").split(/\s+/).map(t=>t.replace(/(하다|되다|하는|한|적인|의|을|를|이|가|에|게|다)$/,"")).filter(t=>t.length>=2)); }
function dxSimilar(q,x){ const a=dxClusters(q.w,q.ko), b=dxClusters(x.w,x.ko); for(const c of a) if(b.has(c)) return true;
  const ta=dxKoTokens(q.ko), tb=dxKoTokens(x.ko); for(const t of ta) if(tb.has(t)) return true; return false; }
function dxPick(q,pool,mode,n){ // mode 1: 보기 = 뜻, mode 2: 보기 = 영어
  const lab=o=>dxNorm(mode===1?dxKoShort(o.ko):o.w); const qk=dxNorm(dxKoShort(q.ko)), qw=dxNorm(q.w);
  const cand=[...pool.map(x=>({...x,mine:true}))];
  const qPos=dxPos(q.w,q.ko), infl=w=>/(ed|ing|s)$/.test(w) && !/(ss|us|is)$/.test(w), qInfl=infl(qw), past=k=>/(았|었|였|했|랐|렸|났|갔|왔|졌|켰|쳤)다/.test(k);
  if(G && !/\s/.test(qw)) for(const [w,v] of Object.entries(G)){ if(!v||!v[1]||w.length<4||DX_SKIP.has(v[0])) continue;
    if(dxPos(w,v[1])!==qPos) continue; if(infl(w)!==qInfl) continue; if(past(v[1])!==past(q.ko||"")) continue; cand.push({w,ko:v[1]}); }
  const ok=x=>{ const xw=dxNorm(x.w), xk=dxNorm(dxKoShort(x.ko)); if(!xw||!xk||xw===qw||xk===qk) return false; if(xk.includes(qk)||qk.includes(xk)) return false; if(dxSimilar(q,x)) return false; return true; };
  let okc=cand.filter(ok); { const same=okc.filter(x=>dxSameField(q,x)); const seen=new Set(same.map(lab)); if(seen.size>=n) okc=same; }
  const scored=okc.map(x=>({x,s:dxScore(q,x)})).sort((a,b)=>b.s-a.s).slice(0,10);
  const out=[], used=new Set([mode===1?qk:qw]);
  for(const {x} of scored.sort(()=>Math.random()-.5)){ if(out.length>=n) break; const L=lab(x); if(used.has(L)) continue; used.add(L); out.push({...x, ko: mode===1? dxKoShort(x.ko) : x.ko}); }
  return out; }
/* ---------- 단어장 퀴즈: 내 단어장(선생님 단어 + 내가 담은 단어) 4지선다 ---------- */
/* 내 단어장 4지선다. 단어장만 출제하며 보기는 기기 안에서 만든다. */
const focusedVocabulary = window.BANDUP_VOCAB_CHOICES === true;
function quizGloss(ko){
  const full=String(ko||"").trim();
  const short=full.replace(/\s*\([^()]*\)\s*$/,"").split(/[,，;/·](?![^()]*\))/)[0].trim();
  if(short==="의"&&full.includes("올바름"))return "올바름";
  if(short==="(~에게) 돌리다"&&full.includes("전가하다"))return "전가하다";
  return short||full;
}
function makeVocabPicker(pool,dict){
  // 같은 상황에서 쓰이지만 의미가 다른 표현들. 각 줄의 첫 글자는 품사.
  const rows=[
    "n anxiety=불안|frustration=좌절감|guilt=죄책감|resentment=분개|despair=절망|embarrassment=당혹감",
    "a inadequate=부족한|inappropriate=부적절한|inaccurate=부정확한|inconsistent=일관성 없는|inefficient=비효율적인|inaccessible=접근하기 어려운",
    "n disposition=기질|motivation=동기|attitude=태도|preference=선호|conviction=신념|perception=인식",
    "a anxious=불안해하는|frustrated=좌절한|embarrassed=당황한|disappointed=실망한|irritated=짜증이 난|relieved=안도하는",
    "a discouraging=낙담하게 하는|distracting=집중을 방해하는|disturbing=불안하게 하는|misleading=오해를 부르는|uplifting=기분을 북돋우는|confusing=혼란을 주는",
    "a mere=~에 불과한|sole=유일한|sheer=순전한|actual=실제의|entire=전체의",
    "n struggle=애씀|setback=차질|burden=부담|sacrifice=희생|resistance=저항|ordeal=시련",
    "r emphatically=단호하게|implicitly=암묵적으로|reluctantly=마지못해|deliberately=의도적으로|repeatedly=거듭해서|explicitly=명시적으로",
    "n routine visit=정기 방문(검진)|follow-up visit=후속 진료|emergency visit=응급 진료|home visit=방문 진료|initial consultation=첫 진료",
    "n intestine=창자|stomach=위장|liver=간|pancreas=췌장|kidney=신장|esophagus=식도",
    "a treatable=치료할 수 있는|preventable=예방할 수 있는|contagious=전염되는|hereditary=유전되는|detectable=발견할 수 있는|reversible=원상 회복이 가능한",
    "r to no avail=소용없이|at all costs=무슨 수를 써서라도|by sheer luck=순전히 운으로|against all odds=온갖 역경을 딛고|with ease=수월하게",
    "v cry out=부르짖다|cry off=약속을 취소하다|speak up=의견을 밝히다|call back=다시 전화하다|cry over=슬퍼하다|speak out against=공개적으로 반대하다",
    "n unbelief=불신|disobedience=불순종|indifference=무관심|ignorance=무지|defiance=반항",
    "n future grace=앞으로 받을 은혜|divine mercy=신의 자비|eternal glory=영원한 영광|lasting peace=지속되는 평안|unconditional love=조건 없는 사랑",
    "n greatness=위대함|goodness=선함|kindness=친절함|faithfulness=신실함|holiness=거룩함|righteousness=의로움",
    "n salvation=구원|repentance=회개|forgiveness=용서|revelation=계시|resurrection=부활|temptation=유혹",
    "v neglect=소홀히 하다|reject=거절하다|postpone=연기하다|regret=후회하다|object=반대하다|suspect=의심하다",
    "n last will and testament=유언장|power of attorney=위임장|certificate of inheritance=상속 증명서|deed of gift=증여 증서|contract of sale=매매 계약서",
    "n deed=(부동산) 증서|lease=임대차 계약서|warrant=영장|affidavit=진술 선서서|receipt=영수증|permit=허가증",
    "n file drawer=서류 서랍|file folder=서류철|paper tray=서류 받침대|file divider=서류 분류판|storage box=보관 상자",
    "a forgiven=용서받은|reconciled=화해한|condemned=정죄받은|betrayed=배신당한|blessed=축복받은",
    "a almighty=전능한|omniscient=모든 것을 아는|eternal=영원한|merciful=자비로운|omnipresent=어디에나 존재하는",
    "v impute=~의 탓으로 돌리다|dispute=이의를 제기하다|refute=반박하다|accuse=고발하다|exempt=면제하다",
    "n wrath=진노|grief=비탄|contempt=경멸|regret=후회|dread=공포|envy=시기심",
    "a indwelling=내주하는|enduring=지속되는|surrounding=주위를 에워싼|transforming=변화를 일으키는|guiding=인도하는",
    "n radiance=광채|reflection=반사|refraction=굴절|transparency=투명도|shadow=그림자|contrast=대비",
    "n throne=왕좌|crown=왕관|sceptre=왕홀|reign=통치 기간|palace=궁전|dynasty=왕조",
    "a inexhaustible=무궁무진한|indispensable=없어서는 안 될|irreplaceable=대체할 수 없는|incomparable=비할 데 없는|immeasurable=측정할 수 없는|irreversible=되돌릴 수 없는",
    "v escape=벗어나다|pursue=뒤쫓다|endure=견디다|confront=맞서다|surrender=항복하다|rescue=구출하다",
    "n judgment=심판|testimony=증언|evidence=증거|allegation=혐의 제기|appeal=항소|defence=변호",
    "a sour=언짢은|gloomy=우울한|hostile=적대적인|indifferent=무관심한|suspicious=의심하는",
    "a blood-earnest=목숨 걸 만큼 진지한|half-hearted=성의가 부족한|cold-hearted=인정이 없는|strong-willed=의지가 굳은|light-hearted=마음이 가벼운",
    "v deflect=빗나가게 하다|reflect=반사하다|refract=굴절시키다|absorb=흡수하다|diffuse=분산시키다",
    "a fleeting=순식간에 지나가는|recurring=되풀이되는|lingering=오래 남는|gradual=점진적인|impending=임박한",
    "v gouge out=도려내다|carve into=새겨 넣다|peel off=껍질을 벗기다|slice up=얇게 썰다|grind down=갈아서 줄이다",
    "v lure away=꾀어 끌어내다|drive away=쫓아내다|turn away=돌려보내다|keep away=가까이 오지 못하게 하다|give away=공짜로 나눠 주다",
    "a malicious=악의적인|reckless=무모한|deceptive=기만적인|conceited=자만하는|condescending=거들먹거리는|vindictive=복수심에 찬",
    "v defrost=해동하다|refrigerate=냉장하다|dehydrate=건조시키다|reheat=다시 데우다|preheat=예열하다|freeze=얼리다",
    "n mannerism=특유의 버릇|posture=자세|expression=표정|physique=체격|accent=말투의 억양",
    "n look-alike=닮은 사람|stand-in=대역|copycat=따라 하는 사람|impostor=사칭하는 사람|onlooker=구경꾼",
    "n application=지원서|résumé=이력서|certificate=증명서|recommendation=추천|contract=계약서|questionnaire=설문지",
    "r on the daily=매일|on occasion=가끔|on the hour=매시 정각에|every other day=이틀에 한 번|once in a blue moon=아주 드물게|once a week=일주일에 한 번",
    "n occupation=직업|qualification=자격|promotion=승진|vacancy=공석|recruitment=채용|resignation=사직",
    "a singular=단수의|plural=복수의|possessive=소유격의|comparative=비교급의|passive=수동태의|countable=셀 수 있는",
    "a burned out=완전히 지친|stressed out=스트레스에 시달리는|fed up=진저리가 난|left out=소외된|locked in=완전히 집중한|worked up=흥분한",
    "v cross-check=교차 확인하다|double-count=중복 계산하다|cross-examine=반대 심문하다|cross out=줄을 그어 지우다|proofread=교정하다",
    "v prioritize=우선순위를 정하다|categorize=범주별로 분류하다|delegate=업무를 위임하다|coordinate=일정을 조율하다|allocate=할당하다|schedule=일정을 잡다",
    "v blow someone away=깜짝 놀라게 하다|let someone down=실망시키다|cheer someone up=기운을 북돋우다|wear someone out=녹초로 만들다|calm someone down=진정시키다",
    "v tell on=고자질하다|tell off=꾸짖다|tell apart=구별하다|count on=의지하다|pick on=괴롭히다",
    "a prosperous=번영한|impecunious=무일푼의|profitable=수익성이 있는|insolvent=지급 불능인|frugal=검소한|indebted=빚을 진",
    "v stub one's toe=발가락을 찧다|sprain one's ankle=발목을 삐다|scrape one's knee=무릎이 까지다|bump one's head=머리를 부딪히다|bruise one's shin=정강이에 멍이 들다",
    "v test the waters=반응을 떠보다|break the ice=어색함을 깨다|take the plunge=과감히 뛰어들다|play it safe=안전한 길을 택하다|weigh the options=선택지를 저울질하다|take the lead=주도권을 잡다",
    "v be accustomed to=~에 익숙하다|be committed to=~에 전념하다|be opposed to=~에 반대하다|be prone to=~하는 경향이 있다|be entitled to=~할 자격이 있다|be exposed to=~에 노출되다",
    "a goated=최고인|overrated=과대평가된|underrated=과소평가된|overhyped=과장 홍보된|trending=유행하는",
    "n vessel=그릇|lid=뚜껑|handle=손잡이|rim=가장자리|spout=주둥이",
    "r less and less=점점 덜|more and more=점점 더|more or less=대략|no less than=무려|at the very least=적어도",
    "p despite=~에도 불구하고|due to=~ 때문에|instead of=~ 대신에|regardless of=~와 관계없이|apart from=~을 제외하고|prior to=~에 앞서",
    "v link back to=~로 다시 연결하다|trace back to=~까지 거슬러 추적하다|refer back to=~을 다시 참조하다|fall back on=~에 의지하다|cut back on=~을 줄이다",
    "a muddled=뒤죽박죽인|misguided=잘못 판단한|biased=편향된|incomplete=불완전한|exaggerated=과장된",
    "v improvise=즉흥으로 하다|rehearse=예행연습을 하다|compose=작곡하다|revise=수정하다|recite=암송하다",
    "n improvisation=즉흥|rehearsal=예행연습|interpretation=해석|adaptation=각색|composition=작곡",
    "v enhance=향상시키다|maintain=유지하다|undermine=약화시키다|measure=측정하다|restrict=제한하다|restore=복원하다",
    "v act up=말썽 부리다|act as=~의 역할을 하다|act on=~에 따라 행동하다|play along=장단을 맞추다|show off=과시하다",
    "n stuffy nose=막힌 코|runny nose=콧물|sore throat=인후통|dry cough=마른기침|watery eyes=눈물 고임|high fever=고열",
    "v be for real=장난치지 마|get real=현실을 직시해|take it easy=진정해|keep it down=목소리를 낮춰|hang in there=조금만 버텨",
    "v hurt one's pride=자존심을 상하게 하다|swallow one's pride=자존심을 굽히다|lose one's temper=화를 터뜨리다|keep one's word=약속을 지키다|change one's mind=마음을 바꾸다",
    "v annihilate=전멸시키다|assimilate=동화시키다|intimidate=겁을 주다|isolate=고립시키다|dominate=지배하다|retaliate=보복하다",
    "n complement=보완물|compliment=칭찬|component=구성 요소|substitute=대체물|counterpart=대응물|comparison=비교",
    "n geek=덕후|novice=초보자|prodigy=신동|slacker=게으름뱅이|critic=비평가",
    "n nerd=공부벌레|dropout=중도 탈락자|bully=남을 괴롭히는 사람|rebel=반항아|loner=혼자 지내는 사람",
    "n dork=괴짜|braggart=허풍쟁이|coward=겁쟁이|snob=속물|gossip=수다쟁이",
    "v stem from=~에서 비롯되다|lead to=~로 이어지다|depend on=~에 달려 있다|contribute to=~에 기여하다|differ from=~와 다르다|consist of=~로 구성되다",
    "v be satisfied with=~에 만족하다|be concerned with=~에 관여하다|be familiar with=~에 익숙하다|be faced with=~에 직면하다|be associated with=~와 연관되다",
    "v end up=결국 ~하게 되다|give up=포기하다|keep up=속도를 맞추다|set up=설립하다|take up=새로 시작하다|put up=게시하다",
    "v go out with=~와 놀러 나가다|get along with=~와 잘 지내다|fall out with=~와 사이가 틀어지다|catch up with=~와 밀린 이야기를 나누다|make up with=~와 화해하다",
    "v hit A against B=A를 B에 부딪히다|lean A against B=A를 B에 기대다|pull A away from B=A를 B에서 떼어 내다|push A towards B=A를 B 쪽으로 밀다|wrap A around B=A로 B를 감싸다",
    "n the chances of=~할 가능성|the risks of=~할 위험|the consequences of=~의 결과|the benefits of=~의 이점|the causes of=~의 원인",
    "v sneeze=재채기하다|cough=기침하다|sniff=코를 훌쩍이다|yawn=하품하다|wheeze=쌕쌕거리다|hiccup=딸꾹질하다",
    "v make a plan=계획을 세우다|make a decision=결정을 내리다|make a prediction=예측하다|make an attempt=시도하다|make a commitment=약속하다|make a request=요청하다",
    "n Heavenly Father=하나님 아버지|Holy Spirit=성령|Guardian Angel=수호천사|Good Shepherd=선한 목자|Promised Land=약속의 땅",
    "r the other day=며칠 전에|the following day=그다음 날|the day before=그 전날|the next morning=다음 날 아침에|the day after tomorrow=모레",
    "r in no time=금방|in good time=여유 있게 미리|in the meantime=그동안에|from time to time=때때로|at the last minute=마지막 순간에|in due course=때가 되면",
    "v forfeit=권리나 자격을 잃다|retain=보유하다|waive=자발적으로 포기하다|transfer=양도하다|revoke=취소하다",
    "v reinstate=원래 자리로 복귀시키다|reassign=다른 직무로 옮기다|dismiss=해고하다|suspend=정직시키다|promote=승진시키다|demote=강등시키다",
    "a resilient=회복력 있는|vulnerable=취약한|persistent=끈기 있는|resistant=저항력이 있는|flexible=유연한|fragile=쉽게 부서지는",
    "a meticulous=꼼꼼한|cautious=조심스러운|decisive=결단력 있는|careless=부주의한|ambitious=야심 있는|curious=호기심 많은",
    "a ubiquitous=어디에서나 볼 수 있는|scarce=부족한|abundant=풍부한|exclusive=독점적인|diverse=다양한|rare=희귀한",
    "a ambiguous=여러 해석이 가능한|arbitrary=자의적인|implicit=암묵적인|explicit=명시적인|contradictory=모순되는|precise=정확한",
    "a inevitable=불가피한|predictable=예측 가능한|unlikely=가능성이 낮은|possible=가능한|optional=선택적인|unprecedented=전례 없는",
    "a plausible=그럴듯한|reliable=신뢰할 수 있는|relevant=관련 있는|conclusive=결정적인|controversial=논란이 되는|objective=객관적인",
    "a substantial=상당한|marginal=미미한|moderate=중간 정도의|constant=일정한|noticeable=눈에 띄는|proportional=비례하는",
    "a efficient=효율적인|effective=효과적인|feasible=실현 가능한|economical=경제적인|sustainable=지속 가능한|profitable=수익성이 있는",
    "a essential=필수적인|beneficial=유익한|detrimental=해로운|significant=중요한|urgent=긴급한|sufficient=충분한",
    "a temporary=일시적인|permanent=영구적인|frequent=빈번한|immediate=즉각적인|consecutive=연속적인|simultaneous=동시의",
    "a reluctant=꺼리는|willing=기꺼이 하는|eager=열망하는|indecisive=우유부단한|determined=결심이 확고한",
    "a adverse=불리한|diverse=다양한|averse=꺼리는|severe=심각한|reverse=반대의",
    "a considerable=상당한|considerate=사려 깊은|comparable=비교할 수 있는|compatible=양립할 수 있는|comprehensive=포괄적인",
    "v mitigate=완화하다|aggravate=악화시키다|prevent=예방하다|eliminate=제거하다|tolerate=감내하다|compensate=보상하다",
    "v increase=증가하다|decrease=감소하다|fluctuate=변동하다|stabilize=안정되다|peak=정점에 이르다|plateau=정체되다",
    "v expand=확장하다|reduce=줄이다|divide=나누다|combine=결합하다|distribute=분배하다|replace=대체하다",
    "v infer=추론하다|imply=암시하다|predict=예측하다|assume=가정하다|verify=검증하다|demonstrate=입증하다",
    "v analyze=분석하다|summarize=요약하다|compare=비교하다|classify=분류하다|evaluate=평가하다|interpret=해석하다",
    "v adapt=적응하다|adopt=채택하다|accept=받아들이다|abandon=버리다|apply=적용하다",
    "v affect=영향을 미치다|reflect=반영하다|detect=감지하다|select=선택하다|protect=보호하다|infect=감염시키다",
    "v acquire=습득하다|require=필요로 하다|inquire=문의하다|inspire=영감을 주다|expire=만료되다",
    "v imply=암시하다|emphasize=강조하다|acknowledge=인정하다|deny=부인하다|explain=설명하다|justify=정당화하다",
    "v implement=실행하다|propose=제안하다|amend=수정하다|enforce=강제 집행하다|abolish=폐지하다|approve=승인하다",
    "v preserve=보존하다|reserve=예약하다|observe=관찰하다|deserve=받을 자격이 있다|serve=제공하다",
    "v accumulate=축적하다|consume=소비하다|generate=생성하다|conserve=아껴 쓰다|deplete=고갈시키다",
    "v encourage=격려하다|persuade=설득하다|discourage=의욕을 꺾다|advise=조언하다|warn=경고하다|compel=강요하다",
    "v borrow=빌리다|lend=빌려주다|repay=상환하다|invest=투자하다|withdraw=인출하다|deposit=예금하다",
    "v remember=기억하다|remind=상기시키다|forget=잊다|recognize=알아보다|memorize=암기하다",
    "v look after=돌보다|look for=찾다|look into=조사하다|look down on=얕보다|look back=회상하다|look ahead=앞을 내다보다",
    "v put off=미루다|put on=입다|put out=불을 끄다|put away=치우다|put down=내려놓다|put aside=따로 모아 두다",
    "v take off=이륙하다|take over=인수하다|take after=닮다|take in=흡수하다|take apart=분해하다|take back=철회하다",
    "v give up=포기하다|give in=마지못해 따르다|give back=돌려주다|give out=나누어 주다|give off=내뿜다",
    "v turn down=거절하다|turn up=나타나다|turn into=~로 변하다|turn to=~에 의지하다|turn over=뒤집다",
    "v come up with=생각해 내다|put up with=참다|keep up with=보조를 맞추다|do away with=없애다|go along with=동의하다",
    "v run out of=~을 다 써 버리다|get out of=~을 피하다|make use of=~을 활용하다|get rid of=~을 없애다|take care of=~을 돌보다",
    "v cope with=~에 대처하다|comply with=~을 준수하다|interfere with=~을 방해하다|coincide with=~와 동시에 일어나다|collaborate with=~와 협력하다",
    "v result in=~을 초래하다|result from=~에서 기인하다|focus on=~에 집중하다|rely on=~에 의존하다|account for=~을 설명하다",
    "v carry out=수행하다|figure out=알아내다|rule out=배제하다|point out=지적하다|bring out=끌어내다|sort out=정리하다",
    "v break down=고장 나다|break out=발생하다|break up=헤어지다|break in=침입하다|break through=돌파하다",
    "v make ends meet=겨우 생계를 유지하다|cut corners=절차를 생략하다|tighten one's belt=허리띠를 졸라매다|break the bank=큰돈을 쓰다|foot the bill=비용을 부담하다",
    "v hit the books=열심히 공부하다|learn the ropes=일의 요령을 익히다|call it a day=오늘 일을 마치다|go the extra mile=한층 더 노력하다|burn the midnight oil=밤늦게까지 일하다",
    "n effect=효과|cause=원인|correlation=상관관계|factor=요인|mechanism=작용 원리|process=과정",
    "n hypothesis=가설|theory=이론|conclusion=결론|observation=관찰|experiment=실험|assumption=전제",
    "n research=연구|survey=설문 조사|analysis=분석|assessment=평가|comparison=비교|interpretation=해석",
    "n proportion=비율|average=평균|majority=과반수|frequency=빈도|quantity=수량|density=밀도",
    "n growth=성장|decline=감소|fluctuation=변동|stability=안정|recovery=회복|peak=정점",
    "n advantage=이점|drawback=단점|alternative=대안|priority=우선순위|obstacle=장애물|opportunity=기회",
    "n policy=정책|strategy=전략|regulation=규정|legislation=입법|reform=개혁|procedure=절차",
    "n access=접근|excess=초과|success=성공|progress=진전|process=과정",
    "n principle=원칙|principal=교장|priority=우선순위|privilege=특권|practice=관행",
    "n revenue=수입|profit=이익|expenditure=지출|budget=예산|debt=부채|investment=투자",
    "n inflation=물가 상승|recession=경기 침체|unemployment=실업|productivity=생산성|consumption=소비|competition=경쟁",
    "n tuition=수업료|scholarship=장학금|curriculum=교육 과정|assignment=과제|degree=학위|enrollment=등록",
    "n pollution=오염|emission=배출|extinction=멸종|erosion=침식|deforestation=삼림 벌채|conservation=보전",
    "n species=종|habitat=서식지|ecosystem=생태계|population=개체군|predator=포식자|prey=먹잇감",
    "n symptom=증상|diagnosis=진단|treatment=치료|prevention=예방|infection=감염|immunity=면역",
    "n apple=사과|pear=배|peach=복숭아|plum=자두|grape=포도|cherry=체리|orange=오렌지",
    "n water=물|steam=수증기|ice=얼음|mist=안개|dew=이슬|frost=서리",
    "r frequently=자주|occasionally=가끔|rarely=드물게|usually=보통|always=항상|never=결코 ~않다",
    "r gradually=점차적으로|rapidly=급속히|slightly=약간|significantly=상당히|steadily=꾸준히|temporarily=일시적으로",
    "r nevertheless=그럼에도 불구하고|therefore=그러므로|moreover=게다가|otherwise=그렇지 않으면|meanwhile=그동안에|similarly=마찬가지로",
    "p although=비록 ~이지만|unless=~하지 않는 한|because=~이기 때문에|whereas=~인 반면에|until=~할 때까지|provided that=~라는 조건으로",
    "a stationary=움직이지 않는|mobile=이동 가능한|rotating=회전하는|adjustable=조절할 수 있는|portable=휴대할 수 있는",
    "a diligent=근면한|creative=창의적인|punctual=시간을 잘 지키는|ambitious=야심 있는|independent=독립적인|obedient=순종적인",
    "a pragmatic=실용적인|idealistic=이상주의적인|theoretical=이론적인|intuitive=직관적인|systematic=체계적인|analytical=분석적인",
    "a elaborate=정교한|abstract=추상적인|superficial=피상적인|concrete=구체적인|simplistic=지나치게 단순한|conventional=관습적인",
    "a benevolent=자비로운|humble=겸손한|grateful=감사하는|sincere=진실한|selfish=이기적인|arrogant=거만한",
    "a sensible=분별 있는|sensitive=민감한|sociable=사교적인|optimistic=낙관적인|impulsive=충동적인|sentimental=감상적인",
    "a delicate=섬세한|durable=내구성이 강한|rigid=단단한|transparent=투명한|smooth=매끄러운",
    "a exhausted=지친|depressed=우울한|ashamed=부끄러운|overwhelmed=압도된|confused=혼란스러운|excited=신이 난",
    "a under the weather=몸이 안 좋은|out of breath=숨이 찬|on edge=긴장한|in good shape=건강한|over the moon=매우 기쁜",
    "a accurate=정확한|consistent=일관된|approximate=대략적인|detailed=상세한|representative=대표적인|biased=편향된",
    "a crucial=결정적으로 중요한|optional=선택적인|urgent=긴급한|trivial=사소한|complex=복잡한",
    "n cat=고양이|dog=개|rabbit=토끼|hamster=햄스터|parrot=앵무새|turtle=거북이",
    "n colour=색깔|brightness=밝기|saturation=채도|contrast=대비|texture=질감|pattern=무늬",
    "n sustainability=지속 가능성|biodiversity=생물 다양성|renewability=재생 가능성|efficiency=효율성|resilience=회복력|adaptability=적응력",
    "n perseverance=인내심|ambition=야망|confidence=자신감|curiosity=호기심|creativity=창의력|independence=독립심",
    "n increase in=~의 증가|decline in=~의 감소|change in=~의 변화|difference in=~의 차이|improvement in=~의 개선",
    "n a piece of cake=식은 죽 먹기|a tough nut to crack=풀기 어려운 문제|a blessing in disguise=전화위복|a waste of time=시간 낭비|a close call=아슬아슬한 상황",
    "n emission=배출|absorption=흡수|evaporation=증발|condensation=응결|radiation=복사",
    "n infrastructure=기반 시설|transportation=교통|urbanization=도시화|architecture=건축|construction=건설|housing=주거",
    "n solution=해결책|issue=쟁점|approach=접근 방식|purpose=목적|outcome=결과|limitation=한계",
    "n benefit=이익|risk=위험|loss=손실|reward=보상|expense=비용|incentive=장려책",
    "n responsibility=책임|authority=권한|freedom=자유|equality=평등|justice=정의|independence=독립",
    "n innovation=혁신|invention=발명|discovery=발견|development=개발|imitation=모방|automation=자동화",
    "n capacity=수용 능력|demand=수요|supply=공급|shortage=부족|surplus=잉여|resource=자원",
    "v obtain=얻다|retain=유지하다|regain=되찾다|donate=기부하다|exchange=교환하다|distribute=배분하다",
    "v establish=설립하다|expand=확장하다|merge=합병하다|operate=운영하다|dissolve=해산하다|reorganize=개편하다",
    "v facilitate=촉진하다|complicate=복잡하게 만들다|regulate=규제하다|obstruct=가로막다|initiate=개시하다|monitor=관찰하다",
    "v comply=준수하다|defy=거역하다|permit=허용하다|prohibit=금지하다|violate=위반하다|impose=부과하다",
    "v rise=오르다|fall=떨어지다|stabilize=안정되다|fluctuate=변동하다|recover=회복하다|peak=정점에 이르다",
    "v alleviate=경감하다|exacerbate=악화시키다|address=문제를 다루다|prevent=예방하다|eliminate=제거하다|ignore=무시하다",
    "v assess=평가하다|estimate=추정하다|calculate=계산하다|monitor=관찰하다|record=기록하다|classify=분류하다",
    "v concentrate=집중하다|distract=주의를 분산시키다|comprehend=이해하다|recall=기억해 내다|anticipate=예상하다",
    "v respond=응답하다|request=요청하다|inform=알리다|describe=묘사하다|argue=주장하다|question=의문을 제기하다",
    "v cope=대처하다|resist=저항하다|avoid=피하다|overcome=극복하다|prepare=준비하다|survive=살아남다",
    "v look forward to=~하기를 고대하다|look back on=~을 회상하다|look up to=~을 존경하다|look out for=~을 주의하다|look down on=~을 얕보다",
    "v take for granted=당연하게 여기다|take into account=고려하다|take advantage of=이용하다|take responsibility for=책임지다|take pride in=자랑스럽게 여기다",
    "v get over=극복하다|get by=그럭저럭 살아가다|get away=벗어나다|get together=모이다|get ahead=앞서 나가다",
    "v keep in touch=연락을 유지하다|lose touch=연락이 끊기다|stay on track=계획대로 진행하다|keep a promise=약속을 지키다|keep an eye on=주의 깊게 지켜보다",
    "v bring up=화제를 꺼내다|bring about=초래하다|bring back=되가져오다|bring in=도입하다|bring down=낮추다",
    "r on the other hand=반면에|as a result=그 결과|in addition=게다가|in other words=다시 말해서|for instance=예를 들어|in particular=특히",
    "r in contrast=대조적으로|in fact=사실은|in general=일반적으로|in conclusion=결론적으로|in advance=미리|in practice=실제로",
    "n color=색|brightness=밝기|saturation=채도|contrast=대비|texture=질감|pattern=무늬"
  ];
  // 철자 혼동 쌍은 영어 고르기에서만 사용한다.
  const pairs=[
    "accept except expect",
    "access excess assess",
    "adapt adopt adept",
    "affect effect infect",
    "advice advise devise",
    "allude elude",
    "allusion illusion",
    "alter altar",
    "angel angle",
    "anticipate participate",
    "anxious envious",
    "appraise apprise",
    "assent ascent accent",
    "attitude altitude aptitude",
    "bare bear",
    "breath breathe",
    "brake break",
    "casual causal",
    "cite site sight",
    "climate climax",
    "coarse course",
    "collaborate corroborate",
    "collective corrective",
    "collision collusion",
    "complement compliment component",
    "complementary complimentary",
    "comprehensive comprehensible",
    "conscious conscience",
    "consent content contest",
    "considerable considerate",
    "conviction convention",
    "council counsel",
    "credible credulous",
    "current currency",
    "custom costume",
    "dairy diary",
    "decease disease decrease",
    "defect deflect detect",
    "defrost deforest",
    "desert dessert",
    "device devise",
    "discreet discrete",
    "disposition deposition",
    "distinct extinct",
    "drought draught",
    "economic economical",
    "eligible illegible",
    "emigrate immigrate",
    "eminent imminent",
    "empathy sympathy",
    "emphatically empathetically",
    "enforce reinforce",
    "enhance entrance",
    "ensure ensue",
    "evidence eminence",
    "expand expend",
    "explicit implicit",
    "export import",
    "extend extent",
    "farther father",
    "fiction friction",
    "fleeing fleeting",
    "formally formerly",
    "formulate simulate",
    "historic historical",
    "human humane",
    "imply apply",
    "impute input",
    "improvise improve",
    "inadequate inaccurate",
    "inevitable invaluable",
    "intense intensive",
    "intention attention",
    "later latter",
    "lay lie",
    "loose lose",
    "medal metal",
    "medication meditation",
    "moral morale",
    "neglect reflect",
    "occupation operation",
    "opponent component",
    "persecute prosecute",
    "perspective prospective",
    "plain plane",
    "precede proceed",
    "prescribe proscribe",
    "price prize",
    "principal principle",
    "privacy piracy",
    "propose purpose",
    "prosperous preposterous",
    "quiet quite",
    "raise rise",
    "receipt recipe",
    "reinstate restate",
    "resilient resistant",
    "respectable respectful respective",
    "retain regain",
    "reveal repeal",
    "role roll",
    "salvation starvation",
    "sensible sensitive",
    "severe sincere",
    "singular similar",
    "sneeze squeeze",
    "stationary stationery",
    "statue statute status",
    "substantial substitute",
    "suit suite",
    "than then",
    "thorough through though",
    "throne thorn",
    "vessel vassal",
    "weather whether",
    "wrath wreath",
    "achieve archive",
    "acquire require inquire",
    "adequate inadequate",
    "attain retain",
    "assume assure",
    "awareness wariness",
    "adaptation adoption",
    "alleviate aggravate",
    "appliance compliance",
    "argument agreement",
    "available valuable",
    "classification clarification",
    "commitment committee",
    "compete complete",
    "comply imply",
    "conform confirm",
    "consume resume",
    "diligent delicate",
    "equality quality",
    "efficient effective",
    "elicit illicit",
    "environment entertainment",
    "exception exemption",
    "exhausted excited",
    "further future",
    "feasible flexible",
    "adverse averse",
    "indicate dedicate",
    "intensive extensive",
    "integrate imitate",
    "interpret interrupt",
    "involve evolve",
    "maintain contain",
    "mitigate migrate",
    "manner manor",
    "merit remit",
    "obtain retain",
    "oppose propose",
    "perceive receive",
    "permanent prominent",
    "policy police",
    "predict protect",
    "preserve reserve deserve",
    "prevent present",
    "priority property",
    "provide prove",
    "reduce produce",
    "resource recourse",
    "resource source",
    "restrict district",
    "scarce scare",
    "select collect",
    "sequence consequence",
    "specific scientific",
    "significant sufficient",
    "solution pollution",
    "stable staple",
    "sufficient efficient",
    "temporary contemporary",
    "treatment treaty",
    "visible viable"
  ];
  const english=s=>dxNorm(s).replace(/[’‘]/g,"'").replace(/[.!?]+$/,"").replace(/[-‐‑–]/g," ");
  const korean=s=>dxNorm(s).replace(/\([^)]*\)|\[[^\]]*\]|[\s~…·.!?]/g,"");
  const label=s=>korean(quizGloss(s));
  const meanings=s=>String(s||"").replace(/\([^)]*\)/g,"").split(/[,，;·/]/).map(korean).filter(Boolean);
  const shared=(a,b)=>a.some(k=>b.includes(k));
  const add=(map,k,v)=>{ if(!k)return; if(!map.has(k)) map.set(k,[]); map.get(k).push(v); };
  const groups=[];
  const byWord=new Map(), byMeaning=new Map(), traps=new Map(), bank=new Map(), saved=new Set();
  const remember=(w,ko,pos="")=>{
    const en=english(w), key=label(ko);
    if(!en||!key) return;
    const item={w,ko,en,key,pos};
    if(!bank.has(en)) bank.set(en,item);
    return item;
  };
  for(const o of pool){ saved.add(english(o.w)); remember(o.w,o.ko); }
  rows.forEach(row=>{
    const members=row.slice(2).split("|").map(pair=>remember(...pair.split("="),row[0]));
    groups.push(members);
    for(const item of members){ add(byWord,item.en,members); add(byMeaning,item.key,members); }
  });
  for(const row of pairs){
    const words=row.split(" ");
    for(const en of words) for(const w of words) if(en!==w) add(traps,en,w);
  }
  // 원형·영미 표기·띄어쓰기 차이와 자주 쓰이는 동의 표현은 오답에서 제외한다.
  const aliases=new Map();
  for(const group of [
    "obtain|attain|acquire|get|gain","stationary|still|motionless|fixed","find out|figure out|discover",
    "alleviate|mitigate|ease|relieve|lessen|reduce|decrease|diminish","increase|rise|grow|go up|climb",
    "decrease|decline|shrink|fall|drop|go down|reduce","give up|quit|abandon|surrender|give in",
    "stem from|arise from|result from|originate from|come from|derive from",
    "bring about|result in|lead to|cause","look after|take care of|care for",
    "be accustomed to|be used to|be familiar with","take off|remove","establish|found|set up|start","rise|arise|stand up|get up","put off|delay|postpone",
    "look into|investigate|examine","look for|seek|search for","turn down|reject|refuse|decline",
    "affect|influence|impact","essential|necessary|vital|crucial|important|indispensable|significant",
    "brief|temporary|ephemeral|transient|fleeting","anxiety|worry|concern|unease|fear",
    "anxious|nervous|worried|uneasy|afraid","happy|glad|delighted|joyful|pleased",
    "benefit|advantage|merit","disadvantage|drawback|downside","evidence|proof",
    "complement|supplement","geek|nerd|dork","occupation|job|profession|career",
    "tired|exhausted|drained|worn out|burned out|burnt out","improve|boost|enhance|strengthen",
    "in no time|right away|immediately|instantly","often|regularly|frequently",
    "rarely|seldom|hardly ever|once in a blue moon","occasionally|sometimes|on occasion|from time to time"
  ]) for(const w of group.split("|")) add(aliases,w,group);
  const base=en=>english(IRREG[en]?.[0]||en).replace(/([a-z]{3,})ies$/,"$1y").replace(/([a-z]{3,}[^siu])s$/,"$1");
  const forms=en=>[en,base(en),en.replace(/(?:ing|ed)$/,""),en.replace(/(?:ing|ed)$/,"e")];
  function posOf(o){
    if(o.pos) return o.pos;
    const k=o.key, g=G[o.en]?.[0]||"";
    if(/다$/.test(k)) return "v";
    if(/(으로|하게|하게끔|하게도|없이|로써|로서|히|씩|롭게|스레)$/.test(k))return "r";
    if(g==="명사"||/(ness|ment|tion|ity|ism|ship|ance|ence)$/.test(o.en))return "n";
    if(k.length>1&&/(한|된|은|운|진|난|픈|른|할|낼|긴|란|는|던|적인|뿐인|중인|같은|능력있는)$/.test(k))return "a";
    if(/(접속사|전치사)/.test(g)||/^~.*(에|에서|지만|동안|에도|까지)$/.test(quizGloss(o.ko))) return "p";
    if(/부사/.test(g)||/ly$/.test(o.en)&&!/(family|supply|apply|friendly|likely|lovely)$/.test(o.en)) return "r";
    if(/^형용사/.test(g)||/(able|ible|ous|ful|less|ive|ical|ant|ent)$/.test(o.en)&&!/(ment|plant|event|student|parent|client|agent|element|present|resident|accident|accountant|relative|alternative|incentive|representative)$/.test(o.en))return "a";
    if(/(에서|에게|으로|에|게|로)$/.test(k)&&k.length>=3&&/\s/.test(o.en))return "r";
    return "n";
  }
  const root=k=>k.replace(/(시키다|해지다|하다|되다|하는|되는|적인|스럽다|하기|한|된|을|를|다)$/,"");
  const shape=o=>o.en.split(" ").length;
  const posForm=o=>/(았|었|였|했|랐|렸|났|갔|왔|졌|켰|쳤|줬|봤|췄|됐)다$/.test(o.key)?"past":
    /ing$/.test(o.en)?"ing":/ed$/.test(o.en)?"ed":/들$/.test(o.key)?"plural":"base";
  const topics=[
    /식물|씨앗|작물|관목|나무|잎사귀|열매|뿌리|토양|경작|재배|농업|농사|가축/,
    /기술|발명|혁신|개발|디지털|장치|기기|시스템|전자|자동화|통신|통합|인터넷|물리적|소프트웨어|장비/,
    /대학|교육|학생|학습|시험|과제|평가|장학|졸업|교수|학위|수업|강의|공부|자격|능력|학문|학술/,
    /일정|동시|동일|유사|같은|다른|반대|비슷|일치|차이|달라|대조|비교|유일|독특|단독/,
    /정보|내용|문서|자료|데이터|수치|숫자|계산|비율|추정|통계|조사|측정|비중|평균|분석|정도|분포/,
    /이용|사용|활용|적용|실행|실천|운영|확립|설립|대체|공급|제공|배포|배분|제작|획득|얻다|제출|생산/,
    /사회|정치|공동체|인구|도시|건설|건축|시설|교통|도로|건물|주택|지역|국가|나라|문화|전통|역사|민족/,
    /목표|야망|자신감|꿈|동기|태도|감각|인내|호기심|열정|근면|성실|꾸준|신중|꼼꼼|성격|집중|노력|의지|도전|결심|태도/,
    /그러나|따라서|반면|그런데|그래서|결국|예를들|불구|게다가|한편|실제로|말해서|대조|결론|추가로/,
    /효율|비효|생산적|실용|유용|효과적|방식|방법|절차|단계|과정|전략|기법|기술적|가능성/,
    /사과$|포도|과일|딸기|파인애플|채소|과일|복숭아|오렌지|자두|레몬|과즙|망고/,
    /지적|제시|표시|가리키다|분류|정리|포함|구분|나누|결합|구성|분리|통합|혼합|묶다/,
    /기본|필수|근본|주요|주된|부분|전체|완전|최종|결정적|핵심|중요|특정|위주/,
    /경향|취향|특징|특성|방향|방식|유형|선택|습관|단점|장점|결점|이점|다양성|취약|장애물/,
    /완화|악화|경감|줄이|감소|약화|억제|예방|방지|제거|해소|해결|덜어|부작용|위험|피해/,
    /증가|감소|상승|하락|늘어|늘리|줄어|감축|확대|하강|안정|변화|변동|급등|급락|전환|성장|추세|확장|축소/,
    /오염|기후|지구|온난|자연|보호|환경|생태|지속가능|자원(?!봉사)|배출|탄소|에너지|재활용|생물|동물|멸종|보존|보전/,
    /이익|수익|수입|수출|비용|물가|지출|가격|저축|투자|경제|예산|세금|재정|임금|금융|소비|대출|거래|지불|부채/,
    /확실|명확|정확|정밀|구체적|모호|불분명|분명|뚜렷|애매|확인|추상|객관|주관|논리|타당|근거|증명|증거|입증|가설/,
    /판단|생각|분석|예상|예측|상상|믿다|추측|추론|이해|인지|기억|추정|가정|결론|평가|연구|검토|비교|해석|조사|관찰|검증/,
    /발생|기인|영향|유발|결과|야기|초래|이어지|원인|기여|효과|요인|비롯|상관|관계/,
    /성격|성향|태도|친절|친근|관대|이기적|침착|성실|사교|겸손|정직|인내|엄격|대담|신중|적극|자신감|열정|꼼꼼|배려/,
    /감정|고통|싫어|행복|슬픔|분노|두려|우울|실망|불안|기쁨|기대|당황|긴장|들뜬|초조|괴로|지친|좌절|짜증|두근|분개|걱정|후회|만족/,
    /의무|금지|허용|제한|필수|중요|핵심|필요|선택|강요|통제|규제|권리|자유|법률|정책|법적|제도|법안/,
    /지속(?!가능)|일시|영원|기간|오랫|잠깐|순간|매일|마침내|갑자기|우연히|천천히|빠르|자주|가끔|서서히|점차|한동안|나중|갑작|드물|항상|시간|즉시/,
    /부족|충분|풍부|많은|드문|희귀|적은|상당|수많|다양|과도|흔한|널리|빈번|보편|고갈|수량|이상|최소|최대|규모/,
    /대응(?!물)|대처|견디|참다|버티|저항|회복|극복|끈기|적응|감당|관리|다루|처리|인내|대비|준비/,
    /찬성|동의|거부|거절|제안|반대|지지|반박|요구|주장|강조|인정|언급|설명|설득|비난|비판|조언|논의|요청|전달|요약|의견|논쟁|암시|표현/,
    /신체|통증|감염|염증|기침|콧물|두통|증상|질병|치료|질환|환자|병원|건강|의료|통증|약물|수술|진단|검사|질환|진료/,
    /개선|강화|발전|달성|발달|촉진|성공|성취|장려|기여|높이다|향상|지원|유지|실패|방해|돕다|막다/,
    /직업|직장|근무|직무|고용|노동|사업|산업|업무|임무|계약|지원서|이력서|승진|관리자|상사|조직|계획|경영|회사|전략|배정/,
    /구원|회개|죄악|영광|은혜|예배|기도|하나님|거룩|믿음|긍휼|진노|용서|자비|신앙|영혼/
  ];
  let expanded=false;
  function expand(){
    if(expanded)return;
    for(const [w,entry] of Object.entries(dict||{})) if(entry?.ko)remember(w,entry.ko);
    for(const [w,entry] of Object.entries(G)) if(entry?.[1]&&!DX_SKIP.has(entry[0])&&!/숫자|수사|고유명사|줄임말|축약/.test(entry[0]))remember(w,entry[1]);
    for(const [en,ko] of IDIOMS)remember(en,ko);
    expanded=true;
  }
  function fields(o){
    if(!o.fields){
      o.fields=[...dxFields(o.w,quizGloss(o.ko))].filter(t=>t!=="animal"||!/^종(류|말|일|교|합|목)/.test(o.key));
      topics.forEach((re,i)=>{if(re.test(o.key))o.fields.push(i);});
    }
    return o.fields;
  }
  function pick(q,mode){
    const en=english(q.w), key=label(q.ko), target={en,key,w:q.w,ko:q.ko};
    const pos=posOf(target), count=shape(target), form=posForm(target);
    const banned=new Set([...forms(en),english(q.base)]);
    const senses=meanings(q.ko), forbidden=new Set(senses.map(root).filter(Boolean));
    const known=new Set([...senses,key]), seenEn=new Set([en]), selected=[];
    const put=o=>{
      if(!o||selected.length>=3||seenEn.has(o.en)||banned.has(o.en)||vqSame(q.w,o.w)) return;
      if(shared(aliases.get(en)||[],aliases.get(o.en)||[]))return;
      if(o.key){
        if(known.has(o.key)||forbidden.has(root(o.key))||shared(senses,meanings(o.ko)))return;
        if(senses.some(k=>k.length>1&&o.key.length>1&&(k.includes(o.key)||o.key.includes(k))))return;
        known.add(o.key);
      }
      if(mode===2&&saved.has(o.en)&&shared(senses,meanings(bank.get(o.en).ko)))return;
      if(selected.some(t=>vqSame(t.w,o.w)))return;
      seenEn.add(o.en); selected.push(o);
    };
    // 같은 철자에 직접 입력한 다른 뜻이 있으면 저장한 뜻과 품사를 먼저 본다.
    const exact=byWord.get(en)||[], translated=(byMeaning.get(key)||[]).filter(row=>
      mode===1 || row.some(o=>o.key===key&&(shape(o)===1)===(count===1)));
    const native=exact.filter(row=>row[0].pos===pos);
    const direct=exact.filter(row=>row.some(o=>o.en===en&&o.key===key));
    const matching=direct.length ? direct : native.length && !q.own ? native : translated.length ? translated : native;
    const related=new Set(matching.flat());
    const sameFamily=o=>shared(forms(o.en),[en,english(q.base)])||banned.has(base(o.en));
    if(mode===2){
      for(const word of (traps.get(en)||[])){
        put(bank.get(word)||{w:word,en:word,key:""});
        if(selected.length===2)break;
      }
    }
    const score=o=>{
      const a=mode===2?en:key, b=mode===2?o.en:o.key;
      let points=(saved.has(o.en)?2:0)+Math.random()*5;
      points+=Math.max(0,3-Math.abs(a.length-b.length));
      if(mode===2){
        const aw=en.split(" "),bw=o.en.split(" ");
        if(aw.length===bw.length)points+=2;
        if(count>1){
          points+=aw.filter(w=>bw.includes(w)).length*5;
          if(aw[0]===bw[0])points+=4;
        } else {
          if(en.slice(0,3)===o.en.slice(0,3))points+=5;
          if(en.slice(-3)===o.en.slice(-3))points+=4;
          if(en[0]===o.en[0])points+=2;
          if(a.length>=4&&a.length<30&&Math.abs(a.length-b.length)<=2){
            const d=dxLev(a,b); if(d<=2)points+=d===1?16:11;
          }
        }
      } else {
        if(key.slice(-2)===o.key.slice(-2))points+=2;
        if(quizGloss(q.ko).includes("~")===quizGloss(o.ko).includes("~"))points+=2;
      }
      return points;
    };
    const rank=(items,bonus)=>items.map(o=>({o,s:score(o)+bonus(o)})).sort((a,b)=>b.s-a.s);
    // 저장한 단어에 한두 글자만 다른 짝이 있으면 첫 번째 후보로 쓴다.
    if(mode===2&&!selected.length&&count===1&&en.length>=4&&en.length<=30){
      const close=[];
      for(const w of saved){
        const o=bank.get(w);
        if(!o||shape(o)!==1||posOf(o)!==pos||sameFamily(o)||Math.abs(w.length-en.length)>2)continue;
        if(w[0]!==en[0]&&w.slice(-3)!==en.slice(-3))continue;
        if(dxLev(w,en)>(en.length<6?1:2)||dxSimilar(target,o))continue;
        close.push(o);
      }
      for(const {o} of rank(close,()=>0)){put(o);if(selected.length)break;}
    }
    for(const {o} of rank([...related],()=>0))put(o);
    if(selected.length===3)return selected;
    expand();
    // 사전에 없는 새 단어도 뜻의 분야·품사·활용형과 구동사 틀을 비교한다.
    const candidates=[], qFields=fields(target);
    const qParts=en.split(" "), anchors=qParts.filter(w=>!["to","a","the","my","one's","an","of","in","on","for","be"].includes(w));
    for(const o of bank.values()){
      if(o.en===en||!/[가-힣]/.test(o.key)||o.key.length>24||!/^[a-z]/.test(o.en)||/[\d=]/.test(o.ko)||o.en.length>60)continue;
      if(o.pos!==pos&&posOf(o)!==pos)continue;
      if(banned.has(base(o.en))||o.en.length<=2&&en.length>3)continue;
      const length=shape(o);
      if((length===1)!==(count===1)&&pos!=="p")continue;
      if((form==="past") !== (posForm(o)==="past"))continue;
      if(pos==="v"&&count===1&&/[^sui]s$/.test(o.en)!==/[^sui]s$/.test(en))continue;
      candidates.push(o);
    }
    const bonus=o=>{
      let s=form===posForm(o)?6:0;
      if(qFields.length){
        for(const t of fields(o)) if(qFields.includes(t))s+=typeof t==="number"?25:14;
      }
      if(count>1){
        const parts=o.en.split(" ");
        if(anchors.some(a=>parts.includes(a)))s+=18;
        if(parts[0]===qParts[0]&&parts[0]!=="be")s+=10;
        if(parts.at(-1)===qParts.at(-1))s+=6;
        s-=Math.abs(parts.length-count)*4;
      } else {
        if(en.length>6&&o.en.length<5)s-=9;
        if(o.key.endsWith("들")!==key.endsWith("들"))s-=12;
      }
      if(o.key.length>key.length*2+2)s-=6;
      return s;
    };
    for(const {o} of rank(candidates,bonus)){
      if(selected.length===3)break;
      if(sameFamily(o)||dxSimilar(target,o))continue;
      put(o);
    }
    // 사전이 없는 오프라인 환경에서도 4지선다를 유지한다.
    if(selected.length<3){
      const backup=groups.filter(row=>row[0].pos===pos).flat();
      for(const {o} of rank(backup,bonus)){if(selected.length===3)break;put(o);}
    }
    return selected;
  }
  return {pick,dict};
}

let VQ=null;
function vqShuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function vocQuiz(app,W){
  const seenW=new Set(); const pool=W.filter(w=>{ if(!w.w||!w.ko) return false; const k=String(w.w).toLowerCase().trim(); if(seenW.has(k)) return false; seenW.add(k); return true; }); // 같은 단어 중복 제거
  if(pool.length<4){ app.append(el("p","muted small","뜻이 있는 단어가 4개 이상 모이면 퀴즈를 풀 수 있어요.")); return; }
  const key=focusedVocabulary? JSON.stringify(pool.map(w=>[w.w,w.ko])) : pool.map(w=>w.w).join("|");
  /* 철자 쓰기(vocSpell 학생): 뜻을 보고 영어를 직접 써요. ~, -ing, someone 처럼 빈칸이 있는 표현은 빼요 */
  const spPool=D.vocSpell? pool.filter(w=>!/[~\/()…]|-ing\b|\bone's\b|\bsome(one|thing)\b|\bvs\b/i.test(w.w) && w.w.trim().length<=40) : [];
  const vqSize=()=>{ const n=Number(store.get(`bandup-vqsize-${slug}`,100)); return [10,20,50,100,0].includes(n)? n : 100; };
  /* 오늘 맞힌 단어(vocSpell 학생): 모드별로 기억해서 다음 판에서는 빼고 뽑아요. 틀린 단어는 다시 나와요. 날짜가 바뀌면 자동으로 비워져요 */
  const DK=`bandup-vqday-${slug}`, wk=w=>String(w.w).toLowerCase().trim();
  const dayGet=()=>{ const o=store.get(DK,null); return o && o.d===today()? o : {d:today()}; };
  const dayDone=m=>new Set(D.vocSpell? (dayGet()[m]||[]) : []);
  const dayMark=(m,w)=>{ if(!D.vocSpell) return; const o=dayGet(), a=o[m]||(o[m]=[]), k=wk(w); if(!a.includes(k)){ a.push(k); store.set(DK,o); } };
  const dayReset=m=>{ const o=dayGet(); delete o[m]; store.set(DK,o); };
  const left=m=>{ const dn=dayDone(m); return (m===3? spPool : pool).filter(w=>!dn.has(wk(w))); };
  const spDeck=()=>{ const n=vqSize(); const d=vqShuffle(left(3)); return n? d.slice(0,n) : d; };
  const deckFor=m=> m===3? spDeck() : vqShuffle(left(m));
  const fresh=m=>({key, mode:m, deck:deckFor(m), i:0, score:0, wrong:[], picked:null, opts:null});
  if(!VQ || VQ.key!==key){ VQ=fresh(1); }
  const Q=VQ; Q.mark=w=>dayMark(Q.mode,w);
  const ms=el("div","vqmode"); for(const [m,l] of (D.vocSpell? [[1,"뜻 고르기"],[2,"영어 고르기"],[3,"철자 쓰기"]] : [[1,"영어 보고 뜻 고르기"],[2,"뜻 보고 영어 고르기"]])){ const b=el("button",Q.mode===m?"on":null,l); b.type="button"; b.onclick=()=>{ VQ=fresh(m); render(); }; ms.append(b); }
  app.append(ms);
  if(D.vocSpell){ const all=(Q.mode===3? spPool : pool).length, dn=all-left(Q.mode).length;
    const row=el("div","vqday"); row.append(el("span","muted small",`오늘 맞힌 단어 ${dn} / ${all}개`));
    if(dn){ const rb=el("button","vqreset","오늘 기록 초기화"); rb.type="button"; rb.onclick=()=>{ dayReset(Q.mode); VQ=fresh(Q.mode); render(); }; row.append(rb); }
    app.append(row); }
  if(Q.mode===3 && spPool.length>10){ /* 한 번에 풀 개수: 매번 단어장에서 무작위로 뽑아요 */
    const row=el("div","pchips vqsize"); row.append(el("span","muted small","한 번에"));
    for(const n of [10,20,50,100,0]){ if(n && n>spPool.length && n!==100) continue; const b=el("button",null,n? n+"개" : `전체 ${spPool.length}개`); b.type="button"; b.setAttribute("aria-pressed",String(vqSize()===n));
      b.onclick=()=>{ store.set(`bandup-vqsize-${slug}`,n); VQ=fresh(3); render(); }; row.append(b); }
    app.append(row); }
  if(Q.mode===3 && !spPool.length){ app.append(el("p","muted small","철자 쓰기로 낼 수 있는 단어가 아직 없어요.")); return; }
  if(D.vocSpell && !Q.deck.length){ const c=el("div","panel vqres"); c.append(el("p","vqbig","오늘 단어 끝!"), el("p","muted small","이 모드의 단어를 오늘 전부 맞혔어요. 내일 다시 섞여 나와요."));
    const b=el("button","btn primary","처음부터 다시 풀기"); b.type="button"; b.onclick=()=>{ dayReset(Q.mode); VQ=fresh(Q.mode); render(); }; c.append(b); app.append(c); return; }
  if(Q.i>=Q.deck.length){
    const c=el("div","panel vqres"); c.append(el("p","muted small","결과"), el("p","vqbig",`${Q.score} / ${Q.deck.length}`));
    if(Q.wrong.length){ c.append(el("p","muted small",`틀린 단어 ${Q.wrong.length}개`)); const l=el("div","vqwl"); Q.wrong.forEach(w=>l.append(el("div",null,`${w.w} — ${w.ko}`))); c.append(l); }
    const r=el("div","acts arrows");
    if(Q.wrong.length){ const a=el("button","nav","틀린 것만 다시"); a.type="button"; a.onclick=()=>{ VQ={...Q, deck:vqShuffle(Q.wrong), i:0, score:0, wrong:[], picked:null, opts:null}; render(); }; r.append(a); }
    const b=el("button","btn primary",(Q.mode===3||D.vocSpell)?"새 단어로 다시":"처음부터"); b.type="button"; b.onclick=()=>{ VQ= (Q.mode===3||D.vocSpell)? fresh(Q.mode) : null; render(); }; r.append(b); c.append(r); app.append(c); return; }
  const q=Q.deck[Q.i];
  if(Q.mode===3){ vqSpell(app,Q,q); return; }
  if(!Q.opts){
    if(focusedVocabulary && (!Q.picker || Q.picker.dict!==DICT)) Q.picker=makeVocabPicker(pool,DICT);
    const others=focusedVocabulary? Q.picker.pick(q,Q.mode) : dxPick(q,pool.filter(x=>x!==q),Q.mode,3);
    Q.opts=vqShuffle([q,...others]);
  }
  const showKo=o=>focusedVocabulary&&!Q.picked?quizGloss(o.ko):o.ko;
  const pg=el("div","prog"); pg.append(el("span",null,`${Q.i+1} / ${Q.deck.length}`), el("span",null,`맞힘 ${Q.score}`)); app.append(pg);
  const bar=el("div","bar"); const bi=el("i"); bi.style.width=(Q.i/Q.deck.length*100)+"%"; bar.append(bi); app.append(bar);
  const c=el("div","panel vqcard");
  const top=el("div","vqtop"); top.append(el("p","vqw",Q.mode===1?q.w:showKo(q))); if(Q.mode===1) top.append(speakBtn(q.w)); c.append(top);
  if(Q.mode===1 && q.ex) c.append(el("p","muted small",q.ex)); else if(Q.mode===2) c.append(el("p","muted small","알맞은 영어 표현을 골라 보세요"));
  const box=el("div","vqopts");
  Q.opts.forEach(o=>{ const b=el("button",null,Q.mode===1?showKo(o):o.w); b.type="button";
    if(Q.picked){ if(o===q) b.classList.add("ok"); else if(o===Q.picked) b.classList.add("no"); b.disabled=true; }
    b.onclick=()=>{ if(Q.picked) return; Q.picked=o; if(o===q){ Q.score++; Q.mark(q); } else Q.wrong.push(q); touchDay(); render(); };
    box.append(b); });
  c.append(box);
  if(Q.picked){ if(Q.mode===2 && q.ex) c.append(el("p","muted small",q.ex));
    const n=el("button","btn primary",Q.i+1<Q.deck.length?"다음":"결과 보기"); n.type="button"; n.onclick=()=>{ Q.i++; Q.picked=null; Q.opts=null; render(); }; c.append(n); }
  app.append(c);
}
const vqNorm=t=>String(t).toLowerCase().replace(/[’`]/g,"'").replace(/[.!?,]+$/,"").replace(/\s+/g," ").trim();
function vqSpell(app,Q,q){
  const pg=el("div","prog"); pg.append(el("span",null,`${Q.i+1} / ${Q.deck.length}`), el("span",null,`맞힘 ${Q.score}`)); app.append(pg);
  const bar=el("div","bar"); const bi=el("i"); bi.style.width=(Q.i/Q.deck.length*100)+"%"; bar.append(bi); app.append(bar);
  const c=el("div","panel vqcard"), ans=q.w.trim(), done=Q.picked;
  c.append(el("p","vqw",q.ko), el("p","muted small","뜻에 맞는 영어를 직접 써 보세요"));
  const mask=h=>ans.split(" ").map(wd=>[...wd].map((ch,i)=>/[a-z0-9]/i.test(ch)? (h&&i===0? ch : "_") : ch).join(" ")).join("   ");
  const hint=el("p","vqmask",mask(Q.hint)); c.append(hint);
  const inp=document.createElement("input"); inp.type="text"; inp.className="vqin"; inp.autocomplete="off"; inp.autocapitalize="none"; inp.spellcheck=false; inp.setAttribute("autocorrect","off"); inp.setAttribute("aria-label","영어로 쓰기"); inp.placeholder="여기에 써요";
  const next=()=>{ Q.i++; Q.picked=null; Q.opts=null; Q.hint=false; render(); };
  const check=()=>{ if(Q.picked) return; const v=inp.value; if(!v.trim()){ inp.focus(); return; } const ok=vqNorm(v)===vqNorm(ans) || vqSame(ans,v); Q.picked={ok,typed:v.trim()}; if(ok){ Q.score++; Q.mark(q); } else Q.wrong.push(q); touchDay(); render(); };
  if(done){ inp.value=done.typed; inp.disabled=true; inp.classList.add(done.ok?"ok":"no"); }
  c.append(inp);
  if(!done){ const r=el("div","acts arrows"); const h=el("button","nav",Q.hint?"힌트 보는 중":"힌트 (첫 글자)"); h.type="button"; h.disabled=!!Q.hint; h.onclick=()=>{ Q.hint=true; hint.textContent=mask(true); h.disabled=true; h.textContent="힌트 보는 중"; inp.focus(); };
    const b=el("button","btn primary","확인"); b.type="button"; b.onclick=check; r.append(h,b); c.append(r);
    inp.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); check(); } }; setTimeout(()=>{ try{ inp.focus({preventScroll:true}); }catch(_){ } },60); }
  else{ const res=el("div","vqtop"); res.append(el("p","vqans "+(done.ok?"ok":"no"),(done.ok?"정답! ":"정답: ")+ans), speakBtn(ans)); c.append(res);
    if(q.ex) c.append(el("p","muted small",q.ex));
    const n=el("button","btn primary",Q.i+1<Q.deck.length?"다음":"결과 보기"); n.type="button"; n.onclick=next; c.append(n); setTimeout(()=>{ try{ n.focus({preventScroll:true}); }catch(_){ } },60); }
  app.append(c);
}
