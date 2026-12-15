/* checker.js: "Who wrote your rules?" -> #checker. POST /api/check. ?mock=STATE renders canned data, no network. */
(function () {
  const root = document.getElementById('checker');
  if (!root) return;
  const MOCK = new URLSearchParams(location.search).get('mock');
  const SAMPLE = 152443;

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
  const fmt = n => Number(n).toLocaleString('en-US');

  /* ---------- canned responses (real files from runs/1b-bonus-safari/raw) ---------- */
  const T8 = ['gptbot', 'claudebot', 'anthropic-ai', 'ccbot', 'google-extended', 'bytespider', 'meta-externalagent', 'applebot-extended'];
  const S6 = ['oai-searchbot', 'chatgpt-user', 'perplexitybot', 'perplexity-user', 'claude-searchbot', 'claude-user'];
  const bots = blocked => T8.map(t => ({ token: t, kind: 'training' })).concat(S6.map(t => ({ token: t, kind: 'search' })))
    .map(b => Object.assign(b, { named: blocked.includes(b.token), blocked: blocked.includes(b.token) }));
  const CF = ['Amazonbot', 'Applebot-Extended', 'Bytespider', 'CCBot', 'ClaudeBot', 'Diffbot', 'Google-Extended', 'GPTBot', 'omgili', 'anthropic-ai', 'Claude-Web', 'cohere-ai', 'MistralAI-Training', 'meta-externalagent', 'GoogleOther'];
  const MANAGED_TEXT = '# BEGIN Cloudflare Managed content\n\nUser-agent: *\nContent-Signal: search=yes,ai-train=no,use=reference\nAllow: /\n\n# Training crawlers\n' +
    CF.map(b => 'User-agent: ' + b + '\nDisallow: /\n').join('\n') + '\n# END Cloudflare Managed Content\n';
  const OWNER_TEXT = ['User-agent: CCBot', 'Disallow: /', '', 'User-agent: img2dataset', 'Disallow: /', '', 'User-agent: Google-Extended', 'Disallow: /', '',
    '# Prevent shared pages and GPTs from being used as Google Ads destinations', 'User-agent: AdsBot-Google', 'User-agent: AdsBot-Google-Mobile', 'Disallow: /s/', 'Disallow: /g/', '',
    'User-agent: anthropic-ai', 'Disallow: /', '', 'User-agent: Claude-Web', 'Disallow: /', '', 'User-agent: Omgilibot', 'Disallow: /', '', 'User-agent: Omgili', 'Disallow: /', '',
    'User-agent: FacebookBot', 'Disallow: /', '', 'User-agent: Bytespider', 'Disallow: /', '', 'User-agent: magpie-crawler', 'Disallow: /', '', 'User-agent: PerplexityBot', 'Disallow: /', '',
    'User-agent: Perplexity\u2011User', 'Disallow: /', '', '# General rules for all other bots', 'User-agent: *',
    '# Allow Googlebot to render the indexable homepage; production CSS and JavaScript live here.', 'Allow: /unauth-mweb/assets/'].join('\n') + '\n';
  const OK = {
    managed: { source: 'fetched', host: 'intgovforum.org', status: 200, cls: 'managed', twins: 1834, sample: SAMPLE, markers: ['cloudflare managed', 'content-signal:'],
      bots: bots(T8), retired: ['anthropic-ai', 'claude-web'], lookalikes: [], namedButNotBlocked: [], text: MANAGED_TEXT },
    template: { source: 'fetched', host: 'taifaleo.nation.co.ke', status: 200, cls: 'template', twins: 22949, sample: SAMPLE, markers: [],
      bots: bots([]), retired: [], lookalikes: [], namedButNotBlocked: [],
      text: 'User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php\n\nSitemap: https://taifaleo.nation.co.ke/wp-sitemap.xml\n' },
    owner: { source: 'fetched', host: 'chatgpt.com', status: 200, cls: 'owner', twins: 0, sample: SAMPLE, markers: [],
      bots: bots(['anthropic-ai', 'ccbot', 'google-extended', 'bytespider', 'perplexitybot']), retired: ['anthropic-ai', 'claude-web'],
      lookalikes: [{ line: 40, codepoint: 'U+2011' }], namedButNotBlocked: [], text: OWNER_TEXT }
  };
  const ERR = {
    no_robots: [422, { error: 'no_robots', status: 404 }], html_returned: [422, { error: 'html_returned', status: 200 }],
    refused: [502, { error: 'refused', status: 403 }], timeout: [504, { error: 'timeout' }], too_large: [422, { error: 'too_large', status: 200 }],
    invalid: [400, { error: 'invalid_input' }], rate_limited: [429, { error: 'rate_limited', retryAfter: 60 }]
  };
  const MOCK_HOSTS = { managed: 'intgovforum.org', template: 'taifaleo.nation.co.ke', owner: 'chatgpt.com', refused: 'stackoverflow.com', invalid: 'http://localhost:8080/' };

  function mock(body) {
    if (MOCK === 'loading') return new Promise(() => {});
    if (MOCK === 'offline') return Promise.reject(new TypeError('offline'));
    const r = ERR[MOCK] || [200, Object.assign({}, OK[MOCK] || OK.managed, body.text ? { source: 'pasted', host: null, status: null } : {})];
    return new Promise(res => setTimeout(() => res({ status: r[0], data: r[1] }), 350));
  }
  function call(body) {
    if (MOCK) return mock(body);
    return fetch('/api/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(r => r.json().catch(() => ({})).then(data => ({ status: r.status, data })));
  }

  /* ---------- UI ---------- */
  root.classList.add('w-checker');
  const domain = h('input', { type: 'text', id: 'ckDomain', inputmode: 'url', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'intgovforum.org' });
  const goBtn = h('button', { type: 'submit', class: 'w-btn', text: 'Read its robots.txt' });
  const paste = h('textarea', { id: 'ckPaste', rows: '5', spellcheck: 'false', placeholder: 'User-agent: GPTBot\nDisallow: /' });
  const pasteBtn = h('button', { type: 'submit', class: 'w-btn w-btn-ghost', text: 'Check the pasted file' });
  const out = h('div', { class: 'w-out', 'aria-live': 'polite' });
  const f1 = h('form', { class: 'w-row' }, [h('label', { for: 'ckDomain', class: 'w-lab', text: 'A website' }), h('div', { class: 'w-inline' }, [domain, goBtn])]);
  const f2 = h('form', { class: 'w-row' }, [h('label', { for: 'ckPaste', class: 'w-lab', text: 'Or paste its robots.txt' }), paste, h('div', {}, [pasteBtn])]);
  root.append(h('div', { class: 'w-card' }, [f1, f2, h('p', { class: 'w-note', text: 'We read only /robots.txt, once, with a bot that names itself. We do not store the site you check.' }), out]));

  function clean(v) { return v.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '').replace(/\.$/, ''); }
  f1.addEventListener('submit', e => { e.preventDefault(); const d = clean(domain.value); if (d) run({ domain: d }); else domain.focus(); });
  f2.addEventListener('submit', e => { e.preventDefault(); if (paste.value.trim()) run({ text: paste.value }); else paste.focus(); });

  let seq = 0;
  function run(body) {
    const my = ++seq;
    out.replaceChildren(h('p', { class: 'w-status', text: body.domain ? 'Reading https://' + body.domain + '/robots.txt ...' : 'Reading the pasted file ...' }));
    root.setAttribute('aria-busy', 'true');
    call(body).then(r => {
      if (my !== seq) return;
      if (r.status === 200 && r.data && r.data.cls) result(r.data); else error(r.data || {}, r.status);
    }, () => { if (my === seq) error({ error: 'offline' }); }).finally(() => { if (my === seq) root.removeAttribute('aria-busy'); });
  }

  function error(d, httpStatus) {
    const st = d.status ? ' It answered HTTP ' + d.status + '.' : '';
    const msg = {
      invalid_input: 'That does not look like a website name. Type just the name, like intgovforum.org, or paste the file below.',
      no_robots: 'This site has no robots.txt file.' + st + ' With no file, every bot may read every page.',
      html_returned: 'The site sent back a web page, not a robots.txt file. Some sites do this when the file is missing. If you have the file, paste it below.',
      too_large: 'That file is over 500 kB, more than we read. Paste the part that names bots below.',
      refused: 'This site refused our honest bot. Paste the file instead.' + st,
      timeout: 'The site did not answer within 5 seconds. Try again, or paste the file below.',
      rate_limited: 'Too many checks in a short time. Try again in ' + (d.retryAfter ? d.retryAfter + ' seconds' : 'a minute') + ', or paste the file below.',
      offline: 'We could not reach our checker. Check your connection and try again, or paste the file below.'
    }[d.error] || 'Something went wrong on our side' + (httpStatus ? ' (HTTP ' + httpStatus + ')' : '') + '. Try again, or paste the file below.';
    out.replaceChildren(h('p', { class: 'w-alert', role: 'alert', text: msg }));
  }

  function list(title, items, note) {
    if (!items || !items.length) return null;
    return h('div', { class: 'w-flag' }, [h('h4', { text: title }), h('p', {}, [h('code', { text: items.join(', ') }), note ? ' ' + note : null])]);
  }

  function result(d) {
    const twins = d.twins > 0 ? fmt(d.twins) + ' sites in our November sample carry this exact file. The sample is ' + fmt(d.sample || SAMPLE) + ' sites, about 0.4% of the Common Crawl archive.' : null;
    const head = {
      managed: ['A platform or CDN wrote these rules.', 'The file carries a CDN or plugin marker' + (d.markers && d.markers.length ? ' (' + d.markers.join(', ') + ')' : '') + ', so the owner probably did not write it line by line.'],
      template: ['A shared template wrote these rules.', 'The same file sits on many sites, so a platform or plugin most likely shipped it.'],
      owner: ['The owner wrote these rules, as far as this sample can tell.', 'We found no platform marker, and no other site in our sample carries this exact file.']
    }[d.cls] || ['We read the file.', ''];
    const where = d.source === 'pasted' ? 'From the file you pasted.' : 'Read from https://' + d.host + '/robots.txt' + (d.status ? ' (HTTP ' + d.status + ')' : '') + '.';

    const rows = (d.bots || []).slice().sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'training' ? -1 : 1)).map(b =>
      h('tr', { class: b.blocked ? 'is-blocked' : '' }, [h('td', {}, [h('code', { text: b.token })]), h('td', { text: b.kind === 'training' ? 'Training' : 'Search or answers' }),
        h('td', { text: b.named ? 'Named' : '-' }), h('td', { text: b.blocked ? 'Blocked' : 'Not blocked' })]));
    const table = h('div', { class: 'w-scroll', tabindex: '0', role: 'region', 'aria-label': 'AI bots in this file' }, [h('table', { class: 'w-table' }, [
      h('thead', {}, [h('tr', {}, ['Bot', 'Kind', 'In the file', 'Whole site'].map(t => h('th', { scope: 'col', text: t })))]), h('tbody', {}, rows)])]);

    const looks = (d.lookalikes || []).map(l => {
      const cp = typeof l.codepoint === 'number' ? 'U+' + l.codepoint.toString(16).toUpperCase().padStart(4, '0') : String(l.codepoint);
      return h('li', {}, [typeof l.line === 'number' ? 'Line ' + l.line : h('code', { text: String(l.line) }), ' uses ', h('code', { text: cp }), ', a lookalike character, so it matches no real bot.']);
    });
    const pre = h('pre', { class: 'w-pre', tabindex: '0', 'aria-label': 'The file text' });
    pre.textContent = d.text || '';

    out.replaceChildren(h('div', { class: 'w-result' }, [
      h('p', { class: 'w-kicker', text: where }),
      h('h4', { class: 'w-verdict w-' + d.cls, text: head[0] }),
      h('p', { text: head[1] }),
      twins ? h('p', { class: 'w-twins', text: twins }) : null,
      table,
      list('Retired names', d.retired, 'Anthropic says these are no longer in use.'),
      looks.length ? h('div', { class: 'w-flag' }, [h('h4', { text: 'Lookalike characters' }), h('ul', {}, looks)]) : null,
      list('Named but not blocked', d.namedButNotBlocked, 'These bots are listed but get ordinary path rules, not a block.'),
      h('details', { class: 'w-file' }, [h('summary', { text: 'Show the file' }), pre])
    ]));
  }

  if (MOCK && MOCK !== 'empty' && (OK[MOCK] || ERR[MOCK] || MOCK === 'loading' || MOCK === 'offline')) {
    domain.value = MOCK_HOSTS[MOCK] || 'intgovforum.org';
    run({ domain: clean(domain.value) });
  }
})();
