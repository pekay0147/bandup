/* ---------- an IELTS idiom a day ---------- */
const IDIOMS=[
 ["once in a blue moon","아주 가끔","I eat fast food once in a blue moon."],
 ["a piece of cake","식은 죽 먹기, 아주 쉬운 일","Making pasta is a piece of cake for me."],
 ["hit the books","열심히 공부하다","I have to hit the books before my IELTS test."],
 ["under the weather","몸이 좀 안 좋은","I was a bit under the weather last week."],
 ["in my element","물 만난 물고기 같은","I'm in my element when I do yoga."],
 ["food for thought","생각할 거리","That documentary gave me a lot of food for thought."],
 ["cost an arm and a leg","엄청 비싸다","Flights to Hawaii cost an arm and a leg in summer."],
 ["go the extra mile","한 발 더 노력하다","My favourite teacher always went the extra mile for us."],
 ["a breath of fresh air","신선한 변화, 기분 전환","Moving to a new city was a breath of fresh air."],
 ["make ends meet","빠듯하게 생활비를 맞추다","Many students work part-time to make ends meet."],
 ["the best of both worlds","두 가지 장점을 다 누리는 것","Living near the city gives me the best of both worlds."],
 ["get the hang of","요령을 터득하다","It took me a while to get the hang of driving."],
 ["on the go","바쁘게 돌아다니는","I'm always on the go, so I often eat quick meals."],
 ["a couch potato","집에서 TV만 보는 사람","On rainy weekends I turn into a couch potato."],
 ["out of the blue","갑자기, 난데없이","Out of the blue, an old friend called me."],
 ["break the ice","어색함을 깨다","Talking about the weather is a good way to break the ice."],
 ["call it a day","오늘은 그만하다","After three hours of studying, I called it a day."],
 ["a blessing in disguise","전화위복","Missing that bus was a blessing in disguise."],
 ["sleep on it","하룻밤 더 생각해 보다","When I have a big decision to make, I usually sleep on it."],
 ["ring a bell","어디서 들어 본 것 같다","That name rings a bell, but I can't remember where I heard it."],
 ["learn the ropes","일의 요령을 배우다","It took me a month to learn the ropes at my new job."],
 ["take it easy","쉬엄쉬엄하다, 푹 쉬다","On Sundays I just take it easy at home."],
 ["not my cup of tea","내 취향이 아니다","Horror movies aren't really my cup of tea."],
 ["broaden my horizons","시야를 넓히다","Travelling abroad really broadened my horizons."],
 ["keep in touch","연락하고 지내다","I still keep in touch with my friends from school."],
 ["bite off more than I can chew","감당 못 할 만큼 일을 벌이다","I bit off more than I could chew this semester."],
 ["from scratch","처음부터, 맨손으로","My aunt started her bakery from scratch."],
 ["beat the traffic","차 막히는 걸 피하다","I leave home early to beat the traffic."],
 ["have a sweet tooth","단 걸 좋아하다","I have a sweet tooth, so I can't resist chocolate."],
 ["all of a sudden","갑자기","All of a sudden, my mind went blank."],
 ["add insult to injury","엎친 데 덮친 격","I missed the bus, and to add insult to injury, it started to rain."],
 ["at the drop of a hat","망설임 없이 바로","My best friend would help me at the drop of a hat."],
 ["bark up the wrong tree","헛다리 짚다","If you think I broke it, you're barking up the wrong tree."],
 ["by the skin of my teeth","간신히, 아슬아슬하게","I caught the last train by the skin of my teeth."],
 ["cut corners","대충 하다, 날림으로 하다","Good restaurants never cut corners with their ingredients."],
 ["get my act together","정신 차리고 제대로 하다","I need to get my act together before my IELTS test."],
 ["hit the nail on the head","정확히 핵심을 찌르다","My teacher hit the nail on the head about my grammar mistakes."],
 ["jump on the bandwagon","유행에 편승하다","Lots of people jumped on the bandwagon and started running."],
 ["kill two birds with one stone","일석이조","I walk to work, so I kill two birds with one stone: I save money and exercise."],
 ["let the cat out of the bag","비밀을 무심코 말해 버리다","My sister let the cat out of the bag about the surprise party."],
 ["let it slide","(잘못을) 그냥 넘어가다","My manager let it slide when I was late once."],
 ["like two peas in a pod","붕어빵처럼 똑 닮은","My cousin and I are like two peas in a pod."],
 ["sit on the fence","어느 편도 들지 않다, 결정을 미루다","I usually sit on the fence when my friends argue."],
 ["take it with a pinch of salt","걸러서 듣다","I take online reviews with a pinch of salt."],
 ["make a living", "생계를 꾸리다", "My uncle makes a living as a taxi driver."],
 ["be cut out for", "~에 소질이 있다, 체질이다", "I'm not cut out for working night shifts."],
 ["wet behind the ears", "풋내기의, 경험이 없는", "When I started my first job, I was still wet behind the ears."],
 ["put all my eggs in one basket", "한 가지에 모든 걸 걸다", "I applied to three universities so I didn't put all my eggs in one basket."],
 ["beat the clock", "마감 전에 해내다", "I beat the clock and finished my essay before midnight."],
 ["burn the candle at both ends", "밤낮없이 무리하다", "Before my exams, I was burning the candle at both ends."],
 ["back to the drawing board", "처음부터 다시", "My first plan failed, so it was back to the drawing board."],
 ["keep my nose to the grindstone", "꾸준히 열심히 일하다", "I'm keeping my nose to the grindstone until my IELTS test."],
 ["hunt for bargains", "싸게 파는 걸 찾아다니다", "I love hunting for bargains at street markets."],
 ["go window-shopping", "아이쇼핑하다", "On weekends I often go window-shopping with my friends."],
 ["pour money down the drain", "돈을 낭비하다", "Buying clothes I never wear is pouring money down the drain."],
 ["fit like a glove", "꼭 맞다", "This jacket fits like a glove."],
 ["the in thing", "유행하는 것", "Running clubs are the in thing in Seoul right now."],
 ["let my hair down", "긴장을 풀고 즐기다", "On holiday I can finally let my hair down."],
 ["give someone a lift", "차로 태워 주다", "My dad gave me a lift to the station."],
 ["hit the road", "길을 나서다, 출발하다", "We hit the road early to beat the traffic."],
 ["at the crack of dawn", "꼭두새벽에", "I got up at the crack of dawn to catch my flight."],
 ["off the beaten track", "인적이 드문, 잘 알려지지 않은", "I prefer quiet places off the beaten track."],
 ["live out of a suitcase", "여기저기 떠돌며 지내다", "When I travel for work, I live out of a suitcase."],
 ["have itchy feet", "여행을 떠나고 싶어 근질근질하다", "After a few months at home, I get itchy feet."],
 ["love at first sight", "첫눈에 반함", "When I saw this city, it was love at first sight."],
 ["fall head over heels", "홀딱 반하다", "I fell head over heels for Canada on my first visit."],
 ["on cloud nine", "날아갈 듯 기쁜", "I was on cloud nine when I got my visa."],
 ["break someone's heart", "마음을 아프게 하다", "It broke my heart to leave my dog in Korea."],
 ["wear my heart on my sleeve", "감정을 숨기지 않고 드러내다", "I wear my heart on my sleeve, so people know when I'm upset."],
 ["a long face", "시무룩한 얼굴", "Why the long face? Did something happen?"],
 ["put myself in someone's shoes", "남의 입장이 되어 보다", "Good teachers put themselves in their students' shoes."],
 ["green with envy", "몹시 부러운", "My friends were green with envy when I moved to Canada."],
 ["down in the dumps", "울적한, 기분이 처진", "I feel down in the dumps on rainy days."],
 ["the apple of my eye", "아주 소중한 사람", "My little niece is the apple of my eye."],
 ["pass with flying colours", "아주 좋은 성적으로 통과하다", "I hope to pass my IELTS test with flying colours."],
 ["rack my brain", "머리를 쥐어짜다", "I racked my brain, but I couldn't remember the word."],
 ["no pain, no gain", "고생 없이는 얻는 것도 없다", "Studying every day is hard, but no pain, no gain."],
 ["not do things by halves", "뭐든 대충 하지 않다", "My mum never does things by halves."],
 ["think outside the box", "틀에서 벗어나 생각하다", "My job requires me to think outside the box."],
 ["brush up on", "(실력을) 다시 다듬다", "I want to brush up on my English before the test."],
 ["teacher's pet", "선생님이 아끼는 학생", "I was never the teacher's pet at school."],
 ["born with a silver spoon in my mouth", "금수저로 태어나다", "He was born with a silver spoon in his mouth."],
 ["flesh and blood", "피붙이, 가족", "I'd do anything for my own flesh and blood."],
 ["run in the family", "집안 내력이다", "Being tall runs in my family."],
 ["the black sheep", "골칫덩이, 이단아", "My cousin is the black sheep of the family."],
 ["eat like a horse", "엄청 많이 먹다", "My brother is thin, but he eats like a horse."],
 ["make my mouth water", "군침이 돌게 하다", "The smell of fresh bread makes my mouth water."],
 ["spoil my appetite", "입맛을 떨어뜨리다", "Don't eat snacks now. They'll spoil your appetite."],
 ["have my cake and eat it", "두 마리 토끼를 다 잡으려 하다", "I want to save money and travel a lot, but I can't have my cake and eat it."],
 ["take a rain check", "다음으로 미루다", "Can I take a rain check on dinner tonight?"],
 ["ill at ease", "불편한, 불안한", "I feel ill at ease in big crowds."],
 ["pull my socks up", "분발하다", "I need to pull my socks up if I want a band 7."],
 ["at death's door", "다 죽어 가는, 몹시 아픈", "I had a bad flu and felt like I was at death's door."],
 ["safe and sound", "무사히", "We got home safe and sound after the storm."],
 ["fight for my life", "사투를 벌이다", "The patient was fighting for his life in hospital."],
 ["set alarm bells ringing", "경각심을 불러일으키다", "Rising temperatures have set alarm bells ringing."],
 ["do wonders for", "~에 아주 좋다", "Yoga has done wonders for my back."],
 ["get back to nature", "자연으로 돌아가다", "Camping is a great way to get back to nature."],
 ["a drop in the ocean", "새 발의 피", "One plastic bag is a drop in the ocean, but it all adds up."],
 ["a hot potato", "뜨거운 감자, 민감한 문제", "Climate change is a political hot potato."],
 ["none of my business", "내가 상관할 일이 아닌", "What my neighbours do is none of my business."],
 ["plain sailing", "순조로운", "Moving to Canada wasn't all plain sailing."],
 ["pressed for time", "시간에 쫓기는", "I'm always pressed for time in the morning."],
 ["better late than never", "늦더라도 안 하는 것보다 낫다", "I started studying English at 30, but better late than never."],
 ["tighten my belt", "허리띠를 졸라매다", "Prices went up, so I had to tighten my belt."],
 ["save for a rainy day", "만일을 대비해 저축하다", "I try to save some money for a rainy day."],
 ["a dog-eat-dog world", "치열한 경쟁 사회", "The job market is a dog-eat-dog world."],
 ["it never rains but it pours", "안 좋은 일은 겹쳐서 온다", "I lost my phone and then my wallet. It never rains but it pours."],
 ["have a whale of a time", "아주 즐거운 시간을 보내다", "We had a whale of a time in Hawaii."],
 ["fight like cat and dog", "만나기만 하면 싸우다", "My sister and I used to fight like cat and dog."],
 ["a friend in need is a friend indeed", "어려울 때 친구가 진짜 친구", "She helped me move house. A friend in need is a friend indeed."],
 ["get on like a house on fire", "금방 친해지다", "My Brazilian friend and I got on like a house on fire."],
 ["birds of a feather flock together", "유유상종", "We all love yoga. Birds of a feather flock together."],
 ["know someone inside out", "속속들이 알다", "My best friend knows me inside out."],
 ["go back a long way", "오래 알고 지내다", "My best friend and I go back a long way."],
];
const IDIOM_EXKO=["저는 패스트푸드를 아주 가끔 먹어요.", "파스타 만드는 건 저한테 식은 죽 먹기예요.", "아이엘츠 시험 전에 열심히 공부해야 해요.", "지난주에 몸이 좀 안 좋았어요.", "요가할 때 저는 물 만난 물고기 같아요.", "그 다큐멘터리는 생각할 거리를 많이 줬어요.", "여름에는 하와이 가는 비행기표가 엄청 비싸요.", "제가 제일 좋아하던 선생님은 늘 저희를 위해 한 발 더 애써 주셨어요.", "새 도시로 이사한 건 신선한 활력이 됐어요.", "많은 학생들이 생활비를 벌려고 아르바이트를 해요.", "도시 근처에 살아서 두 가지 장점을 다 누려요.", "운전에 익숙해지는 데 시간이 좀 걸렸어요.", "저는 늘 바빠서 간단한 음식을 자주 먹어요.", "비 오는 주말에는 소파에서 뒹굴기만 해요.", "갑자기 옛 친구한테서 전화가 왔어요.", "날씨 이야기는 어색함을 깨기 좋은 방법이에요.", "세 시간 공부하고 나서 오늘은 그만했어요.", "그 버스를 놓친 게 오히려 전화위복이었어요.", "중요한 결정을 할 때는 보통 하룻밤 자면서 생각해 봐요.", "그 이름은 들어 본 것 같은데, 어디서 들었는지 기억이 안 나요.", "새 직장에서 일을 익히는 데 한 달 걸렸어요.", "일요일에는 그냥 집에서 푹 쉬어요.", "공포 영화는 제 취향이 아니에요.", "해외여행은 정말 제 시야를 넓혀 줬어요.", "학교 때 친구들과 아직도 연락하고 지내요.", "이번 학기에 감당 못 할 만큼 일을 벌였어요.", "이모는 빵집을 맨땅에서부터 시작했어요.", "차 막히기 전에 가려고 일찍 집을 나서요.", "저는 단것을 좋아해서 초콜릿을 못 참아요.", "갑자기 머리가 하얘졌어요.", "버스를 놓쳤는데, 설상가상으로 비까지 오기 시작했어요.", "제 가장 친한 친구는 부르면 바로 저를 도와줄 거예요.", "제가 그걸 망가뜨렸다고 생각한다면 헛다리 짚은 거예요.", "아슬아슬하게 막차를 탔어요.", "좋은 식당은 재료로 절대 대충 하지 않아요.", "아이엘츠 시험 전에 정신 차리고 제대로 해야 해요.", "선생님이 제 문법 실수를 정확히 짚어 주셨어요.", "많은 사람들이 유행에 따라 달리기를 시작했어요.", "걸어서 출근하니까 돈도 아끼고 운동도 하고, 일석이조예요.", "여동생이 깜짝 파티 비밀을 말해 버렸어요.", "제가 한 번 늦었을 때 매니저가 그냥 넘어가 줬어요.", "사촌과 저는 판박이처럼 닮았어요.", "친구들이 싸우면 저는 보통 어느 편도 안 들어요.", "온라인 후기는 걸러서 들어요.", "삼촌은 택시 운전으로 생계를 꾸려요.", "저는 야간 근무 체질이 아니에요.", "첫 직장을 시작했을 때 저는 아직 풋내기였어요.", "대학 세 군데에 지원해서 한 곳에 다 걸지 않았어요.", "시간에 맞춰서 자정 전에 에세이를 끝냈어요.", "시험 전에 밤낮없이 무리했어요.", "첫 계획이 실패해서 처음부터 다시 시작했어요.", "아이엘츠 시험 때까지 꾸준히 열심히 할 거예요.", "길거리 시장에서 싼 물건 찾는 걸 좋아해요.", "주말에는 친구들과 자주 아이쇼핑을 해요.", "신발이 너무 작아서 반품했어요.", "안 입을 옷을 사는 건 돈을 버리는 거예요.", "이 재킷은 몸에 딱 맞아요.", "요즘 서울에서는 러닝 크루가 유행이에요.", "휴가 때는 드디어 마음껏 긴장을 풀 수 있어요.", "아빠가 역까지 태워 주셨어요.", "차 막히기 전에 가려고 일찍 출발했어요.", "비행기를 타려고 새벽같이 일어났어요.", "저는 사람들이 잘 안 가는 조용한 곳을 좋아해요.", "출장 다닐 때는 여행 가방 하나로 지내요.", "몇 달 집에만 있으면 어디론가 떠나고 싶어져요.", "이 도시를 봤을 때 첫눈에 반했어요.", "처음 갔을 때 캐나다에 홀딱 반했어요.", "비자가 나왔을 때 날아갈 듯 기뻤어요.", "강아지를 한국에 두고 오는 게 너무 마음 아팠어요.", "저는 감정이 얼굴에 다 드러나서 사람들이 제가 속상한 걸 알아요.", "왜 그렇게 시무룩해? 무슨 일 있었어?", "좋은 선생님은 학생 입장에서 생각해요.", "제가 캐나다로 이사 갔을 때 친구들이 엄청 부러워했어요.", "비 오는 날엔 기분이 처져요.", "그녀 이름을 까먹었을 때 너무 부끄러웠어요.", "어린 조카는 제 눈에 넣어도 안 아파요.", "아이엘츠 시험을 아주 좋은 성적으로 통과하고 싶어요.", "Part 2 템플릿을 통째로 외웠어요.", "머리를 쥐어짜 봤는데 그 단어가 생각이 안 났어요.", "매일 공부하는 건 힘들지만, 고생 없이는 얻는 것도 없어요.", "엄마는 무슨 일이든 대충 하는 법이 없어요.", "제 일은 틀에서 벗어나 생각하는 게 필요해요.", "시험 전에 영어 실력을 다시 다듬고 싶어요.", "학교 다닐 때 저는 선생님이 편애하는 학생은 아니었어요.", "그는 금수저로 태어났어요.", "가족을 위해서라면 뭐든 할 거예요.", "저희 집안은 키가 큰 내력이 있어요.", "사촌은 집안의 골칫덩이예요.", "남동생은 말랐는데 엄청 많이 먹어요.", "갓 구운 빵 냄새를 맡으면 군침이 돌아요.", "지금 간식 먹지 마. 밥맛 떨어져.", "돈도 모으고 여행도 많이 하고 싶지만, 두 마리 토끼를 다 잡을 순 없어요.", "오늘 저녁은 다음으로 미뤄도 될까요?", "사람 많은 곳에서는 마음이 불편해요.", "밴드 7을 받고 싶으면 정신 바짝 차려야 해요.", "독감이 심해서 죽을 것 같았어요.", "폭풍이 지나고 다들 무사히 집에 왔어요.", "제 오래된 노트북이 결국 고장 났어요.", "그 환자는 병원에서 생사를 오가고 있었어요.", "기온이 올라가면서 경고등이 켜졌어요.", "요가는 제 허리에 효과 만점이었어요.", "캠핑은 자연으로 돌아가기 좋은 방법이에요.", "비닐봉지 하나는 새 발의 피지만, 모이면 커요.", "기후 변화는 정치적으로 민감한 문제예요.", "비가 억수같이 와서 집에 있었어요.", "이웃들이 뭘 하든 제가 상관할 일이 아니에요.", "캐나다로 이사하는 게 순탄하기만 하진 않았어요.", "아침에는 늘 시간에 쫓겨요.", "서른에 영어 공부를 시작했지만, 늦더라도 안 하는 것보단 나아요.", "물가가 올라서 허리띠를 졸라매야 했어요.", "힘들 때를 대비해서 돈을 조금씩 모으려고 해요.", "취업 시장은 정말 치열한 세상이에요.", "온라인 수업은 학생들에게 공평한 기회를 줄 수 있어요.", "핸드폰을 잃어버리고 지갑까지 잃어버렸어요. 안 좋은 일은 한꺼번에 와요.", "하와이에서 정말 신나게 놀았어요.", "언니랑 저는 예전에 앙숙처럼 싸웠어요.", "그녀가 이사를 도와줬어요. 어려울 때 친구가 진짜 친구예요.", "브라질 친구랑 저는 금방 죽이 잘 맞았어요.", "우리 모두 요가를 좋아해요. 끼리끼리 모이는 법이죠.", "제 가장 친한 친구는 저를 속속들이 알아요.", "가장 친한 친구와 저는 오래 알고 지낸 사이예요.", "아빠가 남동생과 미래에 대해 터놓고 진지하게 이야기했어요."]; // IDIOMS 예문 한글 뜻 (순서 같음)
let idiomShift=0, idiomTimer=null;
const dailyIdiomKST = !!window.BANDUP_HOME?.dailyIdiomKST;
const IDIOM_DAY_MS = 86400000;
const KST_OFFSET_MS = 9 * 3600000;
function idiomToday(now=Date.now()){
  if(dailyIdiomKST) return Math.floor((now + KST_OFFSET_MS) / IDIOM_DAY_MS) % IDIOMS.length;
  const d=new Date(now);
  const dayNo=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/IDIOM_DAY_MS);
  const position=D.idiom3 ? dayNo*3 + idiomShift%3 : dayNo + idiomShift;
  return ((position % IDIOMS.length) + IDIOMS.length) % IDIOMS.length;
}
function stopIdiomTimer(){
  clearTimeout(idiomTimer);
  idiomTimer=null;
}
function scheduleKoreanIdiom(){
  stopIdiomTimer();
  const now=Date.now();
  const i=idiomToday(now);
  const home=document.querySelector(".quote.daily-idiom");
  if(home && home.dataset.idiom!==String(i)) home.replaceWith(quoteBox(i));
  // Keep the list in sync without resetting search input, examples, or an active card session.
  const list=document.querySelector(".idlist");
  const current=list?.querySelector(".idrow.today");
  const next=list?.querySelector(`[data-idiom="${i}"]`);
  if(current && next && next!==current){
    current.classList.remove("today");
    next.classList.add("today");
    next.querySelector(".idt").prepend(current.querySelector(".idtag"));
    list.prepend(next);
  }
  idiomTimer=setTimeout(scheduleKoreanIdiom, IDIOM_DAY_MS - (now + KST_OFFSET_MS) % IDIOM_DAY_MS);
}
if(dailyIdiomKST){
  document.addEventListener("visibilitychange",()=>{ if(!document.hidden) scheduleKoreanIdiom(); });
  window.addEventListener("pageshow",scheduleKoreanIdiom);
  window.addEventListener("focus",scheduleKoreanIdiom);
}
function startIdiomTimer(){
  if(dailyIdiomKST) return scheduleKoreanIdiom();
  stopIdiomTimer();
  idiomTimer=setInterval(()=>{
    const x=document.querySelector(".quote.notice");
    if(!x) return stopIdiomTimer();
    if(document.hidden) return;
    idiomShift++;
    const n=quoteBox();
    n.classList.add("slidein");
    x.replaceWith(n);
  },5000);
}
function quoteBox(i=idiomToday()){
  const [idiom,ko]=IDIOMS[i];
  const x=el("button","quote notice");
  x.type="button";
  const line=el("span","n-line");
  const expression=el("b","n-idiom",idiom);
  expression.lang="en";
  line.append(el("span","n-tag","오늘의 idiom"),expression);
  if(dailyIdiomKST){
    x.classList.add("daily-idiom");
    x.dataset.idiom=String(i);
    line.append(el("span","n-mean",ko));
  }
  x.setAttribute("aria-label",`오늘의 아이엘츠 idiom: ${idiom}${dailyIdiomKST ? ". "+ko : ""}. 누르면 전체 idiom 보기`);
  x.append(line,el("span","n-next","›"));
  x.onclick=()=>{
    if(!dailyIdiomKST) stopIdiomTimer();
    else idQuery="";
    idState=null; idMode="list"; idAll=false;
    go("idioms",dailyIdiomKST ? {} : {start:i});
  };
  return x;
}

/* ---------- idiom study page ---------- */
let idMode="list", idState=null, idOpen=new Set(), idQuery="", idAll=false;
function renderIdioms(app){ touchDay();
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>go("home"); app.append(back);
  if(!dailyIdiomKST && D.idiom3&&!idAll&&idMode==="list") pageHead(app,"오늘의 idiom 3개","뜻과 예문을 같이 외워 보세요"); else pageHead(app,"Idiom",`${IDIOMS.length}개 · 누르면 예시가 나와요`);
  if(D.noIdCard) idMode="list";
  const seg=el("div","modeseg two"); seg.setAttribute("role","tablist");
  if(!D.noIdCard) for(const [k,label] of [["list","전체 보기"],["card","카드로 공부"]]){ const b=el("button"); b.type="button"; b.setAttribute("role","tab"); b.setAttribute("aria-selected",String(idMode===k)); b.append(el("b",null,label)); b.onclick=()=>{ idMode=k; render(); }; seg.append(b); }
  if(!D.noIdCard) app.append(seg);
  const start=view.start!=null? view.start : idiomToday();
  if(idMode==="list" && !dailyIdiomKST && D.idiom3 && !idAll){
    const d0=new Date(); const dayNo=Math.floor(Date.UTC(d0.getFullYear(),d0.getMonth(),d0.getDate())/86400000);
    const box=el("div","idlist");
    [0,1,2].forEach(k=>{ const i=((dayNo*3+k)%IDIOMS.length+IDIOMS.length)%IDIOMS.length; const [en,ko,ex]=IDIOMS[i];
      const r=el("div","idrow today"); const t=el("div","idt"); const exb=el("p","idex",ex); if(IDIOM_EXKO[i]) exb.append(el("span","idexko",IDIOM_EXKO[i])); t.append(el("span","idtag",`오늘의 idiom ${k+1}`), el("b",null,en), el("span","idko",ko), exb); r.append(t); box.append(r); });
    const more=el("button","btn",`전체 idiom 보기 (${IDIOMS.length}개)`); more.type="button"; more.style.marginTop="14px"; more.onclick=()=>{ idAll=true; render(); };
    app.append(box, more); return;
  }
  if(idMode==="list"){
    const sq=el("input","idsearch"); sq.id="idsearch"; sq.type="search"; sq.placeholder="영어나 한국어로 검색 (예: rain, 기회)"; sq.value=idQuery; sq.autocomplete="off"; sq.setAttribute("aria-label","idiom 검색");
    const none=el("p","muted small idnone","찾는 idiom이 없어요."); none.hidden=true;
    const filt=()=>{ idQuery=sq.value; const q=sq.value.trim().toLowerCase(); const re= /[a-z]/.test(q)? new RegExp("(^|[^a-z])"+q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")) : null; let n=0; box.querySelectorAll(".idrow").forEach(r=>{ const hit=!q || (re? re.test(r.dataset.k) : r.dataset.k.includes(q)); r.hidden=!hit; if(hit) n++; }); none.hidden=n>0; };
    sq.oninput=filt; app.append(sq);
    const box=el("div","idlist");
    const order=[start, ...IDIOMS.map((_,i)=>i).filter(i=>i!==start)];
    order.forEach((i,n)=>{ const [en,ko,ex]=IDIOMS[i];
      const r=el("button","idrow"+(n===0?" today":"")); r.type="button"; if(dailyIdiomKST) r.dataset.idiom=String(i); r.dataset.k=(en+" "+ko+" "+ex).toLowerCase(); const open=idOpen.has(i); r.setAttribute("aria-expanded",String(open));
      const t=el("div","idt"); if(n===0) t.append(el("span","idtag","오늘의 idiom")); t.append(el("b",null,en), el("span","idko",ko));
      const exl=el("p","idex",ex); exl.hidden=!open; t.append(exl);
      r.append(t, el("span","idchev",open?"▴":"▾"));
      r.onclick=()=>{ if(idOpen.has(i)) idOpen.delete(i); else idOpen.add(i); exl.hidden=!idOpen.has(i); r.setAttribute("aria-expanded",String(idOpen.has(i))); r.querySelector(".idchev").textContent=idOpen.has(i)?"▴":"▾"; };
      box.append(r); });
    app.append(box, none); if(idQuery) filt(); return;
  }
  if(!idState){ const rest=IDIOMS.map((_,i)=>i).filter(i=>i!==start).sort(()=>Math.random()-.5); idState={ids:[start,...rest], i:0, show:false}; }
  const S=idState, [en,ko,ex]=IDIOMS[S.ids[S.i]];
  const pg=el("div","prog"); pg.append(el("span",null,`${S.i+1} / ${S.ids.length}`)); const sh=el("button","linkbtn","다시 섞기"); sh.type="button"; sh.onclick=()=>{ idState=null; view.start=null; render(); }; pg.append(sh); app.append(pg);
  const bar=el("div","bar"); const bi=el("i"); bi.style.width=((S.i+1)/S.ids.length*100)+"%"; bar.append(bi); app.append(bar);
  const c=el("button","idcard"); c.type="button";
  const top=el("div","idc-top"); top.append(el("b",null,en)); c.append(top);
  if(S.show){ c.append(el("p","idc-ko",ko), el("p","idc-ex",ex)); } else c.append(el("p","idc-hint","무슨 뜻일까요? 눌러서 뜻과 예시 보기"));
  c.onclick=()=>{ S.show=!S.show; render(); }; app.append(c);
  const mv=d=>{ S.i=Math.max(0,Math.min(S.ids.length-1,S.i+d)); S.show=false; render(); };
  const acts=el("div","acts arrows");
  const prev=el("button","nav","‹ 이전"); prev.type="button"; prev.disabled=S.i===0; prev.onclick=()=>mv(-1);
  const next=el("button","nav","다음 ›"); next.type="button"; next.disabled=S.i>=S.ids.length-1; next.onclick=()=>mv(1);
  acts.append(prev,next); app.append(acts);
}

