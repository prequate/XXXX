/* vote.js: the Lab's five questions (paper section 10) -> #vote. POST /api/vote, GET /api/tally. ?mock=STATE renders canned data, no network. */
(function () {
  const root = document.getElementById('vote');
  if (!root) return;
  const MOCK = new URLSearchParams(location.search).get('mock');
  const KEY = MOCK ? 'lc_votes_mock' : 'lc_votes';
  const YNU = [['yes', 'Yes'], ['no', 'No'], ['unsure', 'Unsure']];
  const QS = [
    ['1a', 'Should platforms that set AI defaults join as parties?', YNU],
    ['1b', 'Should changing a default on existing sites require notice to owners?', YNU],
    ['2', 'Do the cost-with-fix rule and the disclosure rules prevent misuse and protect websites in small countries?', YNU],
    ['3', 'Who should hold the data: a research-network federation, an academic data trust or the Internet Society?', [['nren', 'A research-network federation'], ['trust', 'An academic data trust'], ['isoc', 'The Internet Society']]],
    ['4', 'Should the Lab ask the IETF to add fields for a bot\'s purpose and its crawl window?', YNU],
    ['5', 'Which Phase 0 result would show that owners respond to cost, and which forum should then decide what, if anything, an AI company owes a website?', null]
  ];
  const ROLES = [['site_owner', 'Website owner'], ['ai_company', 'AI company'], ['platform', 'Platform or CDN'], ['government', 'Government'], ['civil_society', 'Civil society'], ['academia', 'Academia'], ['technical', 'Technical community'], ['other', 'Other']];
  const REGIONS = [['africa', 'Africa'], ['south_asia', 'South Asia'], ['east_se_asia', 'East and South-East Asia'], ['latam', 'Latin America'], ['mena', 'Middle East and North Africa'], ['europe', 'Europe'], ['north_america', 'North America'], ['oceania', 'Oceania'], ['other', 'Other']];

  function h(tag, props, kids) {
    const e = document.createElement(tag);
    for (const k in props || {}) {
      if (k === 'text') e.textContent = props[k];
      else if (k === 'class') e.className = props[k];
      else e.setAttribute(k, props[k]);
    }
    (kids || []).forEach(c => { if (c != null) e.append(c); });
    return e;
  }
  function token() {
    let t = localStorage.getItem('lc_token');
    if (!t) { t = crypto.randomUUID(); localStorage.setItem('lc_token', t); }
    return t;
  }
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { state = {}; }
  state.votes = state.votes || {};
  if (MOCK === 'voted') state = { role: 'academia', region: 'south_asia', room: 'LAB35', votes: { '1a': 'yes', '1b': 'yes', '2': 'unsure', '3': 'trust', '4': 'yes', '5': 'sent' } };
  const persist = () => localStorage.setItem(KEY, JSON.stringify(state));

  function mock(method, path) {
    if (MOCK === 'loading') return new Promise(() => {});
    if (MOCK === 'offline') return Promise.reject(new TypeError('offline'));
    let r = [200, { ok: true }];
    if (path.startsWith('/api/tally')) {
      const v = { '1a': { yes: 41, no: 9, unsure: 12 }, '1b': { yes: 50, no: 4, unsure: 8 }, '2': { yes: 22, no: 11, unsure: 27 }, '3': { nren: 18, trust: 21, isoc: 15 }, '4': { yes: 37, no: 6, unsure: 17 } };
      if (MOCK === 'store_down') r = [503, { error: 'store_down' }];
      else if (MOCK === 'tally_empty') r = [200, { vote: {}, game: {}, n: 0, withheld: false }];
      else if (MOCK === 'withheld') r = [200, { vote: Object.assign(v, { '2': { yes: 6, no: null, unsure: null }, '3': { nren: null, trust: 7, isoc: null } }), n: 23, withheld: true }];
      else r = [200, { vote: v, n: 62, withheld: false }];
    } else r = { duplicate: [409, { error: 'duplicate' }], store_down: [503, { error: 'store_down' }], rate_limited: [429, { error: 'rate_limited', retryAfter: 30 }] }[MOCK] || r;
    return new Promise(res => setTimeout(() => res({ status: r[0], data: r[1] }), 300));
  }
  function api(method, path, body) {
    if (MOCK) return mock(method, path);
    return fetch(path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
      .then(r => r.json().catch(() => ({})).then(data => ({ status: r.status, data })));
  }

  /* ---------- who you are ---------- */
  root.classList.add('w-vote');
  function chips(label, key, opts) {
    const btns = opts.map(([v, t]) => {
      const b = h('button', { type: 'button', class: 'w-chip', 'aria-pressed': String(state[key] === v), text: t });
      b.addEventListener('click', () => { state[key] = v; persist(); btns.forEach(x => x.setAttribute('aria-pressed', String(x === b))); hint.textContent = ''; });
      return b;
    });
    return h('div', { class: 'w-row', role: 'group', 'aria-label': label }, [h('p', { class: 'w-lab', text: label }), h('div', { class: 'w-chips' }, btns)]);
  }
  const room = h('input', { type: 'text', id: 'vRoom', maxlength: '8', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', class: 'w-room', placeholder: 'LAB35' });
  room.value = state.room || '';
  room.addEventListener('input', () => { room.value = room.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); state.room = room.value; persist(); });
  const hint = h('p', { class: 'w-status', 'aria-live': 'polite' });
  const total = h('p', { class: 'w-kicker' });
  root.append(h('div', { class: 'w-card w-who' }, [
    h('p', { class: 'w-tag', text: 'A show of hands, not a survey' }),
    chips('I am mostly', 'role', ROLES), chips('I work in', 'region', REGIONS),
    h('div', { class: 'w-row' }, [h('label', { for: 'vRoom', class: 'w-lab', text: 'Room code on the slide (optional)' }), room]),
    hint, total
  ]));

  /* ---------- the questions ---------- */
  const cards = {};
  QS.forEach(([q, text, opts], i) => {
    const status = h('p', { class: 'w-status', 'aria-live': 'polite' });
    const card = h('div', { class: 'w-card w-q' }, [h('p', { class: 'w-qn', text: 'Question ' + q }), h('h4', { text })]);
    cards[q] = { status, opts };
    if (opts) {
      const btns = opts.map(([v, t]) => {
        const b = h('button', { type: 'button', class: 'w-opt', 'aria-pressed': String(state.votes[q] === v), text: t });
        b.addEventListener('click', () => send(q, v, b));
        return b;
      });
      cards[q].btns = btns;
      cards[q].tally = h('div', { class: 'w-bars' });
      card.append(h('div', { class: 'w-opts', role: 'group', 'aria-label': 'Question ' + q }, btns), status, cards[q].tally);
    } else {
      const ta = h('textarea', { id: 'vQ5', rows: '3', maxlength: '280', 'aria-describedby': 'vQ5n' });
      const n = h('span', { id: 'vQ5n', class: 'w-note', text: '0 / 280. Stored, never shown.' });
      ta.addEventListener('input', () => { n.textContent = ta.value.length + ' / 280. Stored, never shown.'; });
      const b = h('button', { type: 'button', class: 'w-btn', text: 'Send' });
      b.addEventListener('click', () => { const v = ta.value.trim(); if (v) send('5', v.slice(0, 280), b); else ta.focus(); });
      cards['5'].btns = [b]; cards['5'].ta = ta;
      card.append(h('label', { for: 'vQ5', class: 'w-lab', text: 'Your answer, in a sentence or two' }), ta, h('div', { class: 'w-inline' }, [b, n]), status);
    }
    root.append(card);
    mark(q);
  });

  function mark(q) {
    const c = cards[q], v = state.votes[q];
    if (!v) return;
    if (q === '5') { c.ta.disabled = true; c.btns[0].disabled = true; c.btns[0].textContent = 'Sent'; c.status.textContent = 'Recorded. Thank you.'; return; }
    c.btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(c.opts[i][0] === v)); b.disabled = true; });
    c.status.textContent = 'Recorded: ' + c.opts.find(o => o[0] === v)[1] + '.';
  }

  function send(q, v, btn) {
    const c = cards[q];
    if (state.votes[q]) return;
    if (!state.role || !state.region) { hint.textContent = 'First pick what you mostly are and where you work, at the top.'; root.querySelector('.w-chip').focus(); return; }
    const label = btn.textContent;
    c.btns.forEach(b => { b.disabled = true; });
    btn.textContent = 'Sending...'; c.status.textContent = '';
    api('POST', '/api/vote', { token: token(), q, v, role: state.role, region: state.region, room: state.room || '' }).then(r => {
      btn.textContent = label;
      if (r.status === 200 || r.status === 409) {
        state.votes[q] = q === '5' ? 'sent' : v; persist(); mark(q);
        if (r.status === 409) c.status.textContent = 'This device had already answered this question. Your first answer is the one we count.';
        refresh();
        return;
      }
      fail(r.data && r.data.error);
    }, () => { btn.textContent = label; fail('offline'); });
    function fail(err) {
      c.btns.forEach(b => { b.disabled = false; });
      if (c.ta) c.ta.disabled = false;
      c.status.textContent = { store_down: 'Not recorded yet: our vote store is down. Try again in a moment.', rate_limited: 'Too many votes at once. Wait a moment, then try again.', offline: 'Not recorded yet: no connection. Try again.', invalid_input: 'That answer was not accepted. Check it and try again.' }[err] || 'Not recorded yet. Try again.';
    }
  }

  /* ---------- live tallies ---------- */
  function bars(q, t) {
    const opts = cards[q].opts, cells = opts.map(o => (t ? t[o[0]] : 0));
    const sum = cells.reduce((a, x) => a + (x || 0), 0);
    return opts.map(([v, lab], i) => {
      const x = cells[i] == null && t ? null : cells[i] || 0;
      const pct = x == null || !sum || cells.includes(null) ? 0 : Math.round(100 * x / sum); // no bar when a cell is withheld: the share would be of a partial total
      const val = x == null ? 'fewer than 5' : x + (sum && !cells.includes(null) ? ' (' + pct + '%)' : '');
      return h('div', { class: 'w-bar' }, [h('div', { class: 'w-bar-lab', text: lab }),
        h('div', { class: 'w-bar-track', role: 'img', 'aria-label': lab + ': ' + val }, [h('i', { style: 'width:' + pct + '%' })]), h('div', { class: 'w-bar-val', text: val })]);
    });
  }
  let visible = false, timer = 0, busy = false;
  function refresh() {
    clearTimeout(timer);
    if (busy) return;
    busy = true;
    api('GET', '/api/tally' + (state.room ? '?room=' + encodeURIComponent(state.room) : '')).then(r => {
      if (r.status !== 200 || !r.data || !r.data.vote) throw 0;
      const d = r.data;
      total.textContent = (d.n ? d.n + ' people have voted' : 'No votes yet') + (state.room ? ' in room ' + state.room : '') + '.' + (d.withheld ? ' Counts under 5 are hidden to protect small groups.' : '');
      QS.forEach(([q, , opts]) => { if (opts) cards[q].tally.replaceChildren(...bars(q, d.vote[q])); });
    }).catch(() => { total.textContent = 'Live counts are not available right now. Your vote can still be recorded when the connection is back.'; })
      .finally(() => { busy = false; if (visible && !document.hidden && MOCK !== 'loading') timer = setTimeout(refresh, 10000); });
  }
  total.textContent = 'Loading live counts...';
  new IntersectionObserver(es => { const was = visible; visible = es[0].isIntersecting; if (visible && !was) refresh(); }).observe(root);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) refresh(); });
})();
