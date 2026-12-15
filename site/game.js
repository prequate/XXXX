/* game.js: the defaults game -> #game, live reveal -> #gameReveal. ?mock=STATE renders canned data, no network. */
(function () {
  const game = document.getElementById('game'), reveal = document.getElementById('gameReveal');
  if (!game && !reveal) return;
  const MOCK = new URLSearchParams(location.search).get('mock');
  const KEY = MOCK ? 'lc_game_mock' : 'lc_game';
  const OPTS = { allow_all: 'Allow all AI bots', block_training: 'Allow AI search, block AI training', block_all: 'Block all AI bots' };
  // assumption shared with W-API: arm A pre-ticks allow_all, arm B pre-ticks block_training
  const ARM_OPT = { A: 'allow_all', B: 'block_training' };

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
  const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };

  function mock(method, path) {
    if (MOCK === 'loading') return new Promise(() => {});
    if (MOCK === 'offline') return Promise.reject(new TypeError('offline'));
    let r = [200, { ok: true }];
    if (path.startsWith('/api/game?')) r = [200, { arm: 'A', preticked: 'allow_all' }];
    else if (path.startsWith('/api/tally')) {
      const v = { '1a': { yes: 41, no: 9, unsure: 12 }, '1b': { yes: 50, no: 4, unsure: 8 }, '2': { yes: 22, no: 11, unsure: 27 }, '3': { nren: 18, trust: 21, isoc: 15 }, '4': { yes: 37, no: 6, unsure: 17 } };
      if (MOCK === 'store_down') r = [503, { error: 'store_down' }];
      else if (MOCK === 'tally_empty') r = [200, { vote: {}, game: { A: { kept: 0, changed: 0 }, B: { kept: 0, changed: 0 } }, n: 0, withheld: false, updated: new Date().toISOString() }];
      else if (MOCK === 'withheld') r = [200, { vote: Object.assign(v, { '2': { yes: 6, no: null, unsure: null }, '3': { nren: null, trust: 7, isoc: null } }), game: { A: { kept: 9, changed: null }, B: { kept: null, changed: null } }, n: 23, withheld: true, updated: new Date().toISOString() }];
      else r = [200, { vote: v, game: { A: { kept: 23, changed: 8 }, B: { kept: 19, changed: 11 } }, n: 61, withheld: false, updated: new Date().toISOString() }];
    } else if (method === 'POST') r = { duplicate: [409, { error: 'duplicate' }], store_down: [503, { error: 'store_down' }], rate_limited: [429, { error: 'rate_limited', retryAfter: 30 }] }[MOCK] || r;
    return new Promise(res => setTimeout(() => res({ status: r[0], data: r[1] }), 300));
  }
  function api(method, path, body) {
    if (MOCK) return mock(method, path);
    return fetch(path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
      .then(r => r.json().catch(() => ({})).then(data => ({ status: r.status, data })));
  }

  /* ---------- the question ---------- */
  if (game) {
    game.classList.add('w-game');
    const status = h('p', { class: 'w-status', 'aria-live': 'polite' });
    const box = h('div', { class: 'w-card' });
    game.append(box);
    const intro = [
      h('p', { class: 'w-kicker', text: 'You run a Swahili news site in Nairobi. Made up, with realistic numbers.' }),
      h('div', { class: 'w-bill' }, [
        h('p', {}, ['Last month: ', h('b', { text: '2.4 million' }), ' bot fetches, 1.7 million by training bots. The bill: ', h('b', { text: 'US$11.83' }), '.']),
        h('p', { text: 'If bots checked for changes first, it would fall by about 39%, or US$4.66 a month.' })
      ])
    ];

    function draw(arm, pre, done) {
      const choices = Object.keys(OPTS).map(k => {
        const input = h('input', { type: 'radio', name: 'lcGame', value: k });
        input.checked = done ? done.choice === k : pre === k;
        if (done) input.disabled = true;
        return h('label', { class: 'w-radio' }, [input, h('span', { text: OPTS[k] })]);
      });
      const btn = h('button', { type: 'submit', class: 'w-btn', text: 'Save my setting' });
      const form = h('form', {}, [h('fieldset', {}, [h('legend', { text: 'Your host shows one setup question about AI bots: which AI bots may read your site?' })].concat(choices)),
        done ? null : btn, status]);
      box.replaceChildren(...intro, form);
      if (done) { status.textContent = 'Saved: ' + OPTS[done.choice] + '. You will see what the room chose later in the talk.'; return; }
      form.addEventListener('submit', e => {
        e.preventDefault();
        const choice = (form.querySelector('input:checked') || {}).value;
        if (!choice) { status.textContent = 'Pick one option first.'; return; }
        btn.disabled = true; btn.textContent = 'Saving...'; status.textContent = '';
        api('POST', '/api/game', { token: token(), choice, arm }).then(r => {
          if (r.status === 200 || r.status === 409) {
            const rec = { choice, arm, preticked: pre };
            localStorage.setItem(KEY, JSON.stringify(rec));
            draw(arm, pre, rec);
            if (r.status === 409) status.textContent = 'This device had already answered. Your first answer is the one we count.';
            return;
          }
          fail(r.data && r.data.error);
        }, () => fail('offline'));
        function fail(err) {
          btn.disabled = false; btn.textContent = 'Try again';
          status.textContent = { store_down: 'Not recorded yet: our vote store is down. Try again in a moment.', rate_limited: 'Too many tries at once. Wait a moment, then try again.', offline: 'Not recorded yet: no connection. Try again.' }[err] || 'Not recorded yet. Try again.';
        }
      });
    }

    function load() {
      const s = MOCK === 'voted' ? { choice: 'block_training', arm: 'A', preticked: 'allow_all' } : saved();
      if (s && s.choice) return draw(s.arm, s.preticked, s);
      box.replaceChildren(...intro, h('p', { class: 'w-status', text: 'Loading the question...' }));
      api('GET', '/api/game?token=' + encodeURIComponent(token())).then(r => {
        if (r.status === 200 && r.data && OPTS[r.data.preticked]) draw(r.data.arm, r.data.preticked);
        else retry();
      }, retry);
    }
    function retry() {
      const b = h('button', { type: 'button', class: 'w-btn', text: 'Try again' });
      b.addEventListener('click', load);
      box.replaceChildren(...intro, h('p', { class: 'w-alert', role: 'alert', text: 'We could not load the question. Check your connection.' }), b);
    }
    load();
  }

  /* ---------- the reveal ---------- */
  if (reveal) {
    reveal.classList.add('w-reveal');
    const mine = MOCK === 'voted' ? { arm: 'A', preticked: 'allow_all', choice: 'block_training' } : saved();
    const bars = h('div', { class: 'w-bars', 'aria-live': 'polite' }, [h('p', { class: 'w-status', text: 'Loading live numbers...' })]);
    reveal.append(h('div', { class: 'w-card' }, [
      h('p', { class: 'w-tag', text: 'A room demo, not a study' }),
      h('p', { text: 'One option was already ticked for you, and which one was drawn at random. Half of you saw "' + OPTS.allow_all + '" ticked; the other half saw "' + OPTS.block_training + '".' }),
      mine && mine.preticked ? h('p', { class: 'w-you', text: 'You saw "' + OPTS[mine.preticked] + '" ticked, and you ' + (mine.choice === mine.preticked ? 'kept it.' : 'changed it to "' + OPTS[mine.choice] + '".') }) : null,
      bars
    ]));

    function row(arm, c) {
      const label = 'Saw "' + OPTS[ARM_OPT[arm]] + '" ticked';
      let pct = null, text;
      if (!c || c.kept == null || c.changed == null) text = 'Fewer than 5 answers so far';
      else if (c.kept + c.changed === 0) text = 'No answers yet';
      else { pct = Math.round(100 * c.kept / (c.kept + c.changed)); text = pct + '% kept it (' + c.kept + ' of ' + (c.kept + c.changed) + ')'; }
      return h('div', { class: 'w-bar' }, [h('div', { class: 'w-bar-lab', text: label }),
        h('div', { class: 'w-bar-track', role: 'img', 'aria-label': label + ': ' + text }, [h('i', { style: 'width:' + (pct || 0) + '%' })]),
        h('div', { class: 'w-bar-val', text })]);
    }
    let visible = false, timer = 0, busy = false;
    function poll() {
      clearTimeout(timer);
      if (busy) return;
      busy = true;
      api('GET', '/api/tally').then(r => {
        if (r.status !== 200 || !r.data || !r.data.game) throw 0;
        bars.replaceChildren(h('p', { class: 'w-kicker', text: 'Share who kept the option that was already ticked' }), row('A', r.data.game.A), row('B', r.data.game.B));
      }).catch(() => bars.replaceChildren(h('p', { class: 'w-alert', text: 'Live numbers are not available right now. They will appear when the connection is back.' })))
        .finally(() => { busy = false; if (visible && !document.hidden && MOCK !== 'loading') timer = setTimeout(poll, 10000); });
    }
    new IntersectionObserver(es => { const was = visible; visible = es[0].isIntersecting; if (visible && !was) poll(); }).observe(reveal);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) poll(); });
  }
})();
