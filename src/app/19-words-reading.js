/* ---------- IELTS word study ---------- */
let wbSec="all", wordMode="vocab";
function renderWords(app){
  if(LD) return renderDictation(app);
  pageHead(app,"철자","리스닝에서 자주 틀리는 단어를 듣고 써 봐요.");
  return renderListen(app);
}

// The public site holds only an encrypted pack. The access code stays on the device.
function createStudentReading({ el, store, slug, touchDay, load }) {
  let practice, activeHost, pendingPack;
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function deviceKey(id, key) {
    // CryptoKeys are non-extractable. Keep them out of study backups and cloud sync.
    const db = await new Promise((resolve, reject) => {
      const r = indexedDB.open('bandup-reading-device', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('keys');
      r.onerror = r.onblocked = () => reject(new Error('Storage unavailable'));
      r.onsuccess = () => resolve(r.result);
    });
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction('keys', key ? 'readwrite' : 'readonly');
        const keys = tx.objectStore('keys');
        const req = key ? keys.put(key, id) : keys.get(id);
        tx.oncomplete = () => resolve(req.result);
        tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  }
  async function derive(code, pack) {
    const input = await crypto.subtle.importKey('raw', new TextEncoder().encode(code),
      'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2', salt:bytes(pack.salt),
      iterations:600000, hash:'SHA-256'}, input, {name:'AES-GCM', length:256}, false, ['decrypt']);
  }
  async function unpack(key, pack) {
    const raw = await crypto.subtle.decrypt({name:'AES-GCM', iv:bytes(pack.iv)}, key, bytes(pack.payload));
    return JSON.parse(new TextDecoder().decode(raw));
  }
  const current = host => host === activeHost && host.isConnected;
  function show(host, app, data) {
    if (!current(host)) return;
    practice = createReadingPractice({el, store, slug, touchDay, load:async()=>data});
    host.remove();
    pendingPack = null;
    practice.mount(app);
  }
  function promptCode(host, app, pack, id) {
    const form = el('form','rd-overview');
    form.autocomplete = 'off';
    const label = el('label','pfield','리딩 코드');
    const field = el('input');
    field.type = 'text';
    field.placeholder = '코드 붙여넣기';
    field.autocomplete='off';
    field.autocapitalize='characters';
    field.spellcheck=false;
    field.maxLength=64;
    field.required=true;
    field.style.cssText='width:100%;min-width:0;font-size:16px';
    label.style.minWidth='0';
    label.append(field);
    const error = el('p','rd-warning');
    error.setAttribute('role','alert');
    const submit = el('button','rd-primary','리딩 시작하기');
    submit.type='submit';
    const remember = el('input');
    remember.type='checkbox';
    remember.checked=true;
    const option=el('label','rd-sub');
    option.append(remember,document.createTextNode(' 이 기기에서 기억하기'));
    form.append(label,option,error,submit);
    host.replaceChildren(el('h1','','리딩 연습'), el('p','rd-sub','214문항을 열려면 개인 리딩 코드를 입력해 주세요. 코드는 이 기기에서만 확인해요.'),form);
    form.onsubmit=async event=>{
      event.preventDefault();
      if(submit.disabled) return;
      const code = field.value.toUpperCase().replace(/[\s-]/g,'');
      if (!/^[A-Z2-9]{20}$/.test(code)) {
        error.textContent='영문과 숫자로 된 20자 코드를 확인해 주세요.';
        field.focus();return;
      }
      submit.disabled=true;
      submit.textContent='확인 중…';
      error.textContent='';
      try {
        const key=await derive(code,pack);
        const data=await unpack(key,pack);
        field.value='';
        if (!current(host)) return;
        if (remember.checked) {
          try { await deviceKey(id,key); }
          catch (_) {
            const next=el('button','rd-primary','계속하기');
            next.type='button';next.onclick=()=>show(host,app,data);
            host.replaceChildren(el('p','','이 기기에는 코드를 저장할 수 없어요. 다음에 열 때 다시 입력해 주세요.'),next);
            return;
          }
        }
        show(host,app,data);
      } catch (_) {
        submit.disabled=false;
        submit.textContent='리딩 시작하기';
        error.textContent='코드가 일치하지 않아요. 다시 확인해 주세요.';
        field.select();
      }
    };
  }
  async function mount(app) {
    if (practice) return practice.mount(app);
    const host = el('div','rd');
    activeHost = host;
    app.append(host);
    host.append(el('p','rd-sub','리딩 지문을 불러오는 중…'));
    if (!window.crypto?.subtle) {
      host.replaceChildren(el('p','','보안 연결이 필요해요. 기존 밴드업 앱 주소에서 다시 열어 주세요.'));
      return;
    }
    try {
      pendingPack ||= load();
      const pack = await pendingPack;
      if (pack?.format !== 'bandup-reading-v1' || !pack.payload || !pack.iv || !pack.salt) throw Error('Reading pack unavailable');
      const id = slug + '/' + pack.salt;
      const key = await deviceKey(id).catch(()=>null);
      if(!current(host))return;
      if (key) {
        const data = await unpack(key,pack).catch(()=>null);
        if(data) return show(host,app,data);
      }
      if(current(host))promptCode(host,app,pack,id);
    } catch (_) {
      if(!current(host))return;
      pendingPack=null;
      const retry=el('button','rd-secondary','다시 시도');
      retry.type='button';
      retry.onclick=()=>{host.remove(); mount(app);};
      host.replaceChildren(el('p','','리딩 지문을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'), retry);
    }
  }
  return { mount };
}

/* Reading practice. A record stores only the most recent attempt at each original question. */
function createReadingPractice({ el, store, slug, touchDay, load }) {
  const key = 'bandup-reading-' + slug;
  const records = store.get(key, {}) || {};
  const orderKey = 'bandup-reading-order-' + slug;
  let round = 0;
  const options = ['True', 'False', 'Not Given'];
  let bank, root, pending, session, saveFailed = false;
  let listScroll = 0;
  const btn = (cls, label, action) => {
    const b = el('button', cls, label);
    b.type = 'button';
    b.onclick = action;
    return b;
  };
  const en = (tag, cls, text) => {
    const x = el(tag, cls, text);
    x.lang = 'en';
    return x;
  };
  const saved = q => {
    const record = records[q.id];
    return (record?.round || 0) === round && options.includes(record?.choice) ? record.choice : null;
  };
  const wrong = q => saved(q) && saved(q) !== q.answer;
  const label = q => 'Cambridge IELTS ' + q.pack.book + ' · Test ' + q.pack.test + ' · Passage ' + q.pack.part + ' · Q' + q.no;
  function shuffled(items, changeFirst = false) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    // A reshuffle should visibly change the next question, even with two items left.
    if (changeFirst && result.length > 1 && result[0] === items[0]) {
      const j = 1 + Math.floor(Math.random() * (result.length - 1));
      [result[0], result[j]] = [result[j], result[0]];
    }
    return result;
  }
  function saveOrder() {
    const state = {ids:bank.map(q => q.id), round, at:Date.now()};
    store.set(orderKey, state);
    saveFailed = store.get(orderKey, null)?.at !== state.at;
  }
  function restoreOrder(items) {
    const state = store.get(orderKey, null);
    const ids = state?.ids;
    const byId = new Map(items.map(q => [q.id, q]));
    round = Number.isSafeInteger(state?.round) ? state.round : 0;
    if (Array.isArray(ids) && ids.length === items.length && new Set(ids).size === items.length &&
        ids.every(id => byId.has(id))) {
      bank = ids.map(id => byId.get(id));
      return;
    }
    // Keep progress from versions that served these questions in book order.
    const answered = items.filter(saved).sort((a,b) => records[a.id].at - records[b.id].at);
    bank = answered.concat(shuffled(items.filter(q => !saved(q))));
    saveOrder();
  }
  function reshuffleRemaining() {
    const remaining = shuffled(bank.filter(q => !saved(q)), true);
    let next = 0;
    bank = bank.map(q => saved(q) ? q : remaining[next++]);
    saveOrder();
    const y = window.scrollY;
    library();
    window.scrollTo(0, y);
    root.querySelector('.rd-shuffle')?.focus({preventScroll:true});
    root.querySelector('.rd-shuffle-status').textContent = '다시 섞었어요';
  }
  function newRound() {
    round = Date.now();
    bank = shuffled(bank, true);
    saveOrder();
    listScroll = 0;
    start(bank, 'learn');
  }
  const meter = (done, total) => {
    const m = el('span', 'rd-meter');
    const fill = el('i');
    fill.style.width = 100 * done / total + '%';
    m.append(fill);
    m.setAttribute('aria-hidden', 'true');
    return m;
  };
  const reset = study => {
    root.replaceChildren();
    document.body.classList.toggle('lesson', study);
    root.classList.toggle('rd-study', study);
    if (saveFailed) root.append(el('p', 'rd-warning', '이 기기에 기록을 저장하지 못했어요. 현재 화면에서는 계속 풀 수 있어요.'));
  };
  function focusTop() {
    window.scrollTo(0, 0);
    const h = root.querySelector('h1');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }
  function library() {
    session = null;
    reset(false);
    const n = bank.length;
    const missed = bank.filter(wrong);
    const done = bank.filter(saved).length;
    const head = el('header', 'rd-intro');
    head.append(el('div', 'rd-eyebrow', '리딩 연습'), en('h1', '', 'True / False / Not Given'));
    const panel = el('section', 'rd-overview');
    const progress = el('div','rd-progress');
    progress.append(el('b', '', '학습 진도'), el('span', '', done + ' / ' + n + '문항'));
    const begin = btn('rd-primary', done === n ? '전체 결과 보기' : done ? '이어서 풀기' : '랜덤으로 풀기',
      () => start(bank, 'learn'));
    const retry = btn('rd-secondary', '오답 다시 풀기 · ' + missed.length, () => start(missed, 'retry'));
    retry.disabled = !missed.length;
    const tools = el('div','rd-tools');
    tools.append(retry);
    if (n - done >= 2) {
      const mix = btn('rd-secondary rd-shuffle', done ? '남은 문제 섞기' : '다시 섞기', reshuffleRemaining);
      tools.append(mix);
    }
    const stats = el('div', 'rd-progress');
    const counts = el('div', 'rd-legend');
    counts.append(el('span','rd-ok', '정답 ' + (done - missed.length)), el('span','rd-error','오답 ' + missed.length));
    const status = el('span','rd-shuffle-status');
    status.setAttribute('role', 'status');
    stats.append(counts, status);
    panel.append(progress, meter(done, n), stats, begin, tools);
    root.append(head, panel);
    window.scrollTo(0, listScroll);
  }
  function start(questions, mode) {
    if (!questions.length) return;
    if (!session) listScroll = window.scrollY;
    if (mode === 'retry') questions = shuffled(questions);
    const choices = mode === 'learn' ? questions.map(saved) : questions.map(() => null);
    session = { questions, choices, mode, index: choices.indexOf(null) };
    if (session.index < 0) summary();
    else question();
  }
  function source(q) {
    return el('p', 'rd-source', 'PDF 지문 ' + q.pages.join('·') + '쪽  ·  문제 ' + q.pack.questionPage + '쪽  ·  정답 ' + q.pack.keyPage + '쪽');
  }
  function excerpt(q, answered = false) {
    const article = el('div', 'rd-excerpt');
    const heading = el('div', 'rd-excerpt-head');
    const kind = q.answer === 'Not Given' ? '관련 표현' : '정답 근거';
    const caption = el('span', 'rd-label', '지문 발췌');
    heading.append(caption);
    article.append(heading);
    function paint(on) {
      article.querySelectorAll('p').forEach((p,i) => {
        const text = q.passage[i];
        p.replaceChildren();
        let index = 0;
        if (on) {
          for (const phrase of q.evidence) {
            const offset = text.indexOf(phrase, index);
            if (offset < 0) continue;
            p.append(text.slice(index, offset), el('mark', 'rd-evidence', phrase));
            index = offset + phrase.length;
          }
        }
        p.append(text.slice(index));
      });
    }
    q.passage.forEach((s,i) => {
      if (i) article.append(el('span', 'rd-gap', '⋯'));
      article.append(en('p', '', s));
    });
    if (answered && q.evidence?.length) {
      const toggle = btn('rd-pen', '', () => show(toggle.getAttribute('aria-pressed') !== 'true'));
      function show(on) {
        caption.textContent = on ? kind : '지문 발췌';
        toggle.textContent = on ? '형광펜 끄기' : '형광펜 켜기';
        toggle.setAttribute('aria-pressed', String(on));
        paint(on);
      }
      heading.append(toggle);
      show(true);
    }
    article.append(el('div','rd-credit',label(q)));
    return article;
  }
  function bar(text, done, total) {
    const line = el('div', 'rd-bar lbar');
    const exit = btn('rd-back', '‹ 리딩', library);
    exit.setAttribute('aria-label', '리딩으로 돌아가기');
    line.append(exit, meter(done, total), el('span', 'rd-index', text));
    return line;
  }
  function question() {
    const run = session;
    const i = run.index;
    const q = run.questions[i];
    const total = run.questions.length;
    reset(true);
    const top = bar((i+1) + ' / ' + total, run.choices.filter(Boolean).length, total);
    const head = el('header', 'rd-title');
    head.append(en('h1', '', q.pack.title));
    const article = excerpt(q);
    const task = el('div', 'rd-claim');
    task.append(el('span', 'rd-label', run.mode === 'retry' ? '오답 복습' : '문제'), en('p', '', q.claim));
    const buttons = el('div', 'rd-options');
    buttons.setAttribute('role', 'group');
    buttons.setAttribute('aria-label', '지문과 일치하는지 선택하세요');
    const feedback = el('div', 'rd-feedback');
    feedback.setAttribute('role','status');
    const nav = el('div', 'rd-nav');
    const prev = btn('rd-secondary', '이전', () => { run.index--; question(); });
    prev.disabled = !i;
    const upcoming = run.choices.findIndex((c, index) => index > i && !c);
    const earlier = run.choices.slice(0, i).indexOf(null);
    const wrapped = upcoming < 0 && earlier >= 0;
    const finished = upcoming < 0 && earlier < 0;
    const next = btn('rd-primary', finished ? '결과 보기' : wrapped ? '안 푼 문제로  ›' : '다음 문제  ›', () => {
      if (!run.choices[i]) return;
      if (finished) return summary();
      run.index = wrapped ? earlier : upcoming;
      question();
    });
    nav.append(prev, next);
    function mark(choice) {
      if (run.choices[i] || session !== run || run.index !== i) return;
      run.choices[i] = choice;
      const entry = {choice, at:Date.now(), round};
      records[q.id] = entry;
      store.set(key, records);
      saveFailed = store.get(key, {})?.[q.id]?.at !== entry.at;
      touchDay();
      top.replaceWith(bar((i+1) + ' / ' + total, run.choices.filter(Boolean).length, total));
      reveal(choice);
      if (saveFailed) feedback.append(el('p', 'rd-warning', '기기에 기록을 저장하지 못했어요.'));
      next.focus({preventScroll:true});
      nav.scrollIntoView({block:'nearest'});
    }
    function reveal(choice) {
      const ok = choice === q.answer;
      const marked = excerpt(q, true);
      article.replaceWith(marked);
      [...buttons.children].forEach(b => {
        b.disabled = true;
        b.classList.toggle('rd-correct', b.textContent === q.answer);
        b.classList.toggle('rd-wrong', !ok && b.textContent === choice);
        b.setAttribute('aria-pressed', String(b.textContent === choice));
      });
      next.disabled = false;
      feedback.append(el('b', ok ? 'rd-ok' : 'rd-error', ok ? '정답이에요 · ' + q.answer : '내 답 ' + choice + '  ·  정답 ' + q.answer),
        el('p', '', q.why), source(q));
      if (marked.querySelector('mark')) {
        const locate = btn('rd-locate', q.answer === 'Not Given' ? '관련 표현 위치 보기 ↑' : '근거 위치 보기 ↑', () => {
          const pen = marked.querySelector('.rd-pen');
          if (pen.getAttribute('aria-pressed') === 'false') pen.click();
          marked.querySelector('mark').scrollIntoView({block:'center'});
        });
        feedback.append(locate);
      }
    }
    options.forEach(name => {
      const b = btn('rd-option', name, () => mark(name));
      b.lang = 'en';
      buttons.append(b);
    });
    next.disabled = true;
    root.append(top, head, article, task, buttons, feedback, nav);
    if (run.choices[i]) reveal(run.choices[i]);
    focusTop();
  }
  function summary() {
    const { questions, choices, mode } = session;
    const missed = questions.filter((q,i) => q.answer !== choices[i]);
    const n = questions.length;
    reset(true);
    const intro = el('header', 'rd-result');
    intro.append(el('div', 'rd-eyebrow', mode === 'retry' ? '오답 복습 결과' : '리딩 연습 결과'),
      el('h1', '', n + '문제 중 ' + (n - missed.length) + '문제 정답'),
      el('p', 'rd-sub', missed.length ? '아래에서 문제별 지문과 해설을 다시 볼 수 있어요.' : '모든 문제를 맞혔어요!'));
    root.append(bar('완료', n, n), intro);
    const actions = el('div', 'rd-actions');
    if (missed.length) actions.append(btn('rd-primary', '오답 ' + missed.length + '문항 다시 풀기', () => start(missed, 'retry')));
    actions.append(btn(missed.length ? 'rd-secondary' : 'rd-primary', '리딩으로', library),
      mode === 'retry' ? btn('rd-secondary', '다시 풀기', () => start(questions, 'retry'))
        : btn('rd-secondary', '새로 섞어 풀기', newRound));
    root.append(actions);
    root.append(answerList(questions, choices));
    focusTop();
  }
  function answerList(questions, choices) {
    const list = el('div','rd-list');
    questions.forEach((q,i) => {
      const d = el('details', 'rd-detail');
      const h = el('summary');
      const ok = choices[i] === q.answer;
      h.append(el('b', ok ? 'rd-ok' : 'rd-error', ok ? '정답' : '오답'), en('span', '', q.claim));
      const inside = el('div', 'rd-detailbody');
      inside.append(excerpt(q, true),
        el('b', '', '내 답 ' + choices[i] + ' · 정답 ' + q.answer), el('p', '', q.why), source(q));
      d.append(h, inside);
      list.append(d);
    });
    return list;
  }
  async function mount(app) {
    const host = el('div', 'rd');
    app.append(host);
    root = host;
    if (!bank) {
      host.append(el('p', 'rd-sub', '리딩 지문을 불러오는 중…'));
      try {
        pending ||= load().then(data => {
          if (!Array.isArray(data) || !data.every(p => Number.isInteger(p.book) &&
              p.book >= 13 && p.book <= 20 && Array.isArray(p.questions))) {
            throw new Error('Invalid Cambridge reading data');
          }
          // Progress is keyed by source, independently of shuffled position.
          const items = [];
          for (const {questions, ...pack} of data) {
            for (const q of questions) {
              const id = [pack.book, pack.test, pack.part, q.no].join('.');
              items.push({...q, pack, id});
            }
          }
          if (items.length !== READING_COUNT || new Set(items.map(q => q.id)).size !== READING_COUNT) {
            throw new Error('Incomplete reading data');
          }
          return items;
        });
        const items = await pending;
        if (!bank) restoreOrder(items);
      } catch (_) {
        pending = null;
        host.replaceChildren(el('p', '', '리딩 지문을 불러오지 못했어요. 연결을 확인해 주세요.'),
          btn('rd-secondary', '다시 시도', () => {host.remove(); mount(app);}));
        return;
      }
    }
    if (!host.isConnected || root !== host) return;
    listScroll = 0;
    library();
  }
  return { mount };
}

