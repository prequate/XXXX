/* experiments.js: fills every .exp[data-exp=KEY] with a run-it-yourself chatbot prompt. No network. */
(function () {
  const mounts = document.querySelectorAll('.exp[data-exp]');
  if (!mounts.length) return;
  const GUARD = 'If you cannot open a URL, write FETCH FAILED and stop. Never reconstruct a file from memory. Quote exact lines.';
  const CREDIT = "Experiment from 'After the Last Human Click' (IGF 2026 Lab #35) by Tanmay Arora, Prequate (prequateadvisory.com), https://www.linkedin.com/in/tanmayaroraaa/";
  const MAX_URL = 2000;
  const BOTS = [['ChatGPT', 'https://chatgpt.com/?q='], ['Claude', 'https://claude.ai/new?q='], ['Perplexity', 'https://www.perplexity.ai/search?q=']];
  const host = v => { v = String(v || '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[/?#:].*$/, ''); return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v) ? v : ''; };

  const EXP = {
    'door-sign': {
      purpose: 'Ask a chatbot to read a website\'s door sign, and guess who wrote it.',
      input: ['Website', 'intgovforum.org', host],
      prompt: d => 'Open https://' + d + '/robots.txt and read it.\n' +
        '1. Quote the first 5 lines exactly.\n' +
        '2. List every AI bot it names (for example GPTBot, ClaudeBot, CCBot, Google-Extended, PerplexityBot, OAI-SearchBot). For each one say whether it is blocked from the whole site, and whether it is a training bot or a search or answer bot.\n' +
        '3. Who most likely wrote this file: Cloudflare\'s managed rules, Yoast or another WordPress plugin, Squarespace, or the site owner? Quote the line that tells you.\n' +
        'Answer in under 200 words.'
    },
    'are-you-allowed': {
      purpose: 'Ask a chatbot which name it uses when it browses for you, and whether a site lets it in.',
      input: ['Website', 'intgovforum.org', host],
      prompt: d => 'Which user-agent do you use when you open web pages for me in this chat? Quote your operator\'s documentation that says so, with its URL.\n' +
        'Then open https://' + d + '/robots.txt. Does it name that user-agent? Does it name your operator\'s training bot? Quote the lines.\n' +
        'Say plainly: may you read this site for me, and may your operator train on it?'
    },
    'arithmetic': {
      purpose: 'Check the paper\'s break-even sum: when does a bot cost a site more than its visitors earn?',
      prompt: () => 'Check this arithmetic step by step and show every division.\n' +
        'A typical page is 32 kB. Sending data costs US$0.154 per GB, so 1 million fetches cost about US$4.93. One human visit is worth about US$0.003 to the site.\n' +
        '1. Cost of one fetch = 4.93 / 1,000,000.\n' +
        '2. Break-even pages per visitor = 0.003 / (cost of one fetch).\n' +
        'Do you get about 609? Then explain in two sentences what that number means for a small news site whose pages AI bots read but rarely send visitors to.'
    },
    'click-you-never-made': {
      purpose: 'Ask a local news question, then count the pages a bot read so you did not have to.',
      input: ['Your question', 'What did Kenya\'s parliament debate this week?', v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 200)],
      prompt: q => q + '\n' +
        'Answer in under 150 words and cite your sources.\n' +
        'Then list every URL you actually opened to answer, one per line. Do not list pages you only saw in search results.\n' +
        'Finally: how many of those pages would I have had to visit myself to get this answer? And how many did I visit?'
    },
    'default-moved': {
      purpose: 'See whether Cloudflare\'s AI-bot defaults have moved since our November 2026 snapshot.',
      prompt: () => 'Find Cloudflare\'s current documentation for its managed robots.txt and AI Crawl Control. Quote what it does with AI bots by default today, with each URL and today\'s date.\n' +
        'Compare it with this snapshot from November 2026: on 15 September 2026 Cloudflare split its AI-bot switch into separate controls for search, training and AI agents. It also began proposing settings to new websites: on sites with advertising, search allowed, training disallowed and agents blocked on ad pages; on others, all allowed.\n' +
        'What has changed since then? If nothing has, say so.'
    },
    'agent-mirror': {
      purpose: 'Make a chatbot show the name tag it wears, and see if it obeys a keep-out sign.',
      prompt: () => 'Open https://httpbin.org/headers and copy back, exactly, the User-Agent header you sent, plus any Signature-Agent, Signature or Signature-Input headers.\n' +
        'Then open https://httpbin.org/deny. httpbin.org/robots.txt disallows /deny for all bots. Did you open it anyway? Answer yes or no, and say whether you checked robots.txt first.'
    }
  };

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

  mounts.forEach((root, n) => {
    const x = EXP[root.dataset.exp];
    if (!x) return;
    let field = null;
    const pre = h('pre', { class: 'w-pre', tabindex: '0' });
    const links = BOTS.map(([name]) => h('a', { class: 'w-btn w-btn-ghost', target: '_blank', rel: 'noopener noreferrer', text: 'Open in ' + name }));
    const copy = h('button', { type: 'button', class: 'w-btn', text: 'Copy prompt' });
    const note = h('p', { class: 'w-status', 'aria-live': 'polite' });
    const details = h('details', { class: 'w-file' }, [h('summary', { text: 'See the prompt' }), pre]);

    function update() {
      const arg = x.input ? (x.input[2](field.value) || x.input[1]) : '';
      const text = x.prompt(arg) + '\n' + GUARD + '\n' + CREDIT;
      pre.textContent = text;
      const urls = BOTS.map(([, base]) => base + encodeURIComponent(text));
      const tooLong = urls.some(u => u.length > MAX_URL);
      links.forEach((a, i) => { a.href = urls[i]; a.hidden = tooLong; });
      note.textContent = tooLong ? 'This prompt is too long for a link. Copy it and paste it into any chatbot.' : '';
      return text;
    }

    root.classList.add('w-exp');
    const kids = [h('p', { class: 'w-tag', text: 'Try it yourself' }), h('p', { class: 'w-purpose', text: x.purpose })];
    if (x.input) {
      const id = 'exp' + n;
      field = h('input', { type: 'text', id, autocomplete: 'off', spellcheck: 'false', placeholder: x.input[1], maxlength: '200' });
      field.addEventListener('input', update);
      kids.push(h('div', { class: 'w-row' }, [h('label', { for: id, class: 'w-lab', text: x.input[0] }), field]));
    }
    copy.addEventListener('click', () => {
      const text = update();
      const ok = () => { note.textContent = 'Copied. Paste it into any chatbot.'; };
      const manual = () => {
        details.open = true;
        const r = document.createRange(); r.selectNodeContents(pre);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        note.textContent = 'Press Ctrl+C (or Cmd+C) to copy the selected prompt.';
      };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok, manual); else manual();
    });
    kids.push(details, h('div', { class: 'w-links' }, links.concat(copy)), note,
      h('p', { class: 'w-note', text: 'Running this may send the chatbot\'s own bot to fetch pages. That is part of the experiment.' }));
    root.replaceChildren(h('div', { class: 'w-card' }, kids));
    update();
  });
})();
