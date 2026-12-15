/* pledge.js: sign the Compact -> #pledgeW. POST /api/pledge, GET /api/pledge. ?mock=STATE renders canned data, no network. */
(function () {
  const root = document.getElementById('pledgeW');
  if (!root) return;
  const MOCK = new URLSearchParams(location.search).get('mock');
  const KEY = MOCK ? 'lc_pledge_mock' : 'lc_pledge';
  const SITE = 'https://unigf.builtatprequate.com/';
  const P = [
    ['count', 'Count', 'I\'ll measure what bots cost my site, with the free log tool or my own logs.', 'Site owners'],
    ['cut', 'Cut', 'I\'ll switch on the fixes that already exist: caching headers, compression and sitemaps.', 'Site owners'],
    ['commit', 'Commit', 'My organisation will fetch efficiently, crawl in agreed windows and name its bots.', 'AI companies'],
    ['disclose', 'Disclose', 'I\'ll ask my platform or CDN to publish its AI default, or publish ours.', 'Platforms and owners']
  ];
  const ROLES = [['site_owner', 'Website owner'], ['ai_company', 'AI company'], ['platform', 'Platform or CDN'], ['government', 'Government'], ['civil_society', 'Civil society'], ['academia', 'Academia'], ['technical', 'Technical community'], ['other', 'Other']];
  const NAME = Object.fromEntries(P.map(p => [p[0], p[1]]));

  function h(tag, props, kids) {
    const e = document.createElement(tag);
    for (const k in props || {}) {
      if (k === 'text') e.textContent = props[k];
      else if (k === 'class') e.className = props[k];
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), props[k]);
      else if (props[k] === true) e.setAttribute(k, '');
      else if (props[k] !== false && props[k] != null) e.setAttribute(k, props[k]);
    }
    (kids || []).forEach(c => { if (c != null) e.append(c); });
    return e;
  }
  const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  let mine;
  try { mine = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { mine = null; }
  if (MOCK === 'signed') mine = { name: 'Amina Wanjiru', org: 'Kenya ICT Action Network', role: 'civil_society', country: 'Kenya', pledges: ['count', 'disclose'], listed: true, updates: true, email: 'amina@example.org', n: 128, at: today() };

  function mock(method) {
    if (MOCK === 'offline') return Promise.reject(new TypeError('offline'));
    if (MOCK === 'not_ready') return Promise.resolve({ status: 503, data: { error: 'not_ready' } });
    const wall = [['Amina Wanjiru', 'Kenya ICT Action Network'], ['Rahul Mehta', 'Delhi University'], ['Sofia Ramos', ''], ['Kwame Mensah', 'Ghana Domain Name Registry'], ['Li Wei', 'Tsinghua'], ['Priya Nair', 'Hindi news site'], ['Jonas Berg', 'NORDUnet']].map(([name, org]) => ({ name, org }));
    const r = method === 'GET' ? [200, { n: 127, wall }] : [200, { ok: true, n: 128, isNew: true }];
    return new Promise(res => setTimeout(() => res({ status: r[0], data: r[1] }), 300));
  }
  function api(method, body) {
    if (MOCK) return mock(method);
    return fetch('/api/pledge', { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
      .then(r => r.json().catch(() => ({})).then(data => ({ status: r.status, data })));
  }

  root.classList.add('w-pledge');

  /* ---------- count and wall ---------- */
  const countN = h('b', { text: '·' });
  const countL = h('span', { text: ' people have signed so far' });
  const wall = h('ul', { class: 'pl-wall', 'aria-label': 'Some of the people who signed' });
  const head = h('div', { class: 'pl-head' }, [h('p', { class: 'pl-count', 'aria-live': 'polite' }, [countN, countL]), wall]);
  root.append(head);

  function showCount(n) {
    if (typeof n !== 'number') return;
    countN.textContent = n.toLocaleString('en-GB');
    countL.textContent = n === 1 ? ' person has signed so far' : ' people have signed so far';
    head.classList.toggle('pl-zero', n === 0);
    if (n === 0) countL.textContent = ' signed so far. Be the first.';
  }
  function showWall(list) {
    wall.replaceChildren(...(list || []).slice(0, 40).map(w => h('li', {}, [h('b', { text: w.name }), w.org ? h('span', { text: w.org }) : null])));
  }
  function refresh() {
    api('GET').then(r => {
      if (r.status === 200) { showCount(r.data.n); showWall(r.data.wall); }
      else if (r.data && r.data.error === 'not_ready') { countN.textContent = ''; countL.textContent = 'Signing opens shortly.'; }
    }).catch(() => {});
  }

  /* ---------- the form ---------- */
  const form = h('form', { class: 'w-card pl-form', id: 'sign-the-compact', novalidate: true });
  const tiles = h('fieldset', { class: 'pl-tiles' }, [h('legend', { class: 'w-lab', text: '1. What will you do? Pick at least one.' })]);
  P.forEach(([id, t, d, who]) => {
    const cb = h('input', { type: 'checkbox', name: 'pledge', value: id });
    tiles.append(h('label', { class: 'pl-tile' }, [cb, h('span', { class: 'pl-t' }, [h('b', { text: t }), h('i', { text: who })]), h('span', { class: 'pl-d', text: d })]));
  });
  const field = (lab, input, note) => h('label', { class: 'pl-f' }, [h('span', { class: 'w-lab', text: lab }), input, note ? h('span', { class: 'w-note', text: note }) : null]);
  const iName = h('input', { type: 'text', name: 'name', autocomplete: 'name', maxlength: '80', required: true });
  const iEmail = h('input', { type: 'email', name: 'email', autocomplete: 'email', maxlength: '254', required: true, inputmode: 'email' });
  const iOrg = h('input', { type: 'text', name: 'org', autocomplete: 'organization', maxlength: '100' });
  const iCountry = h('input', { type: 'text', name: 'country', autocomplete: 'country-name', maxlength: '60', required: true });
  const iRole = h('select', { name: 'role', required: true }, [h('option', { value: '', text: 'Choose one' }), ...ROLES.map(([v, l]) => h('option', { value: v, text: l }))]);
  const iTrap = h('input', { type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off' });
  const fields = h('fieldset', { class: 'pl-fields' }, [
    h('legend', { class: 'w-lab', text: '2. Who is signing?' }),
    field('Your name', iName), field('Email', iEmail, 'Never shown on the site.'),
    field('Organisation (optional)', iOrg), field('You sign as', iRole), field('Country', iCountry),
    h('label', { class: 'pl-trap', 'aria-hidden': 'true' }, ['Leave this empty', iTrap])
  ]);
  const cListed = h('input', { type: 'checkbox', name: 'listed', checked: true });
  const cUpdates = h('input', { type: 'checkbox', name: 'updates', checked: true });
  const ticks = h('div', { class: 'pl-ticks' }, [
    h('label', {}, [cListed, h('span', { text: 'Show my name and organisation on the wall above' })]),
    h('label', {}, [cUpdates, h('span', { text: 'Send me what Phase 0a finds (a few emails, no more)' })])
  ]);
  const sigName = h('span', { class: 'pl-sign-n', text: 'Your name' });
  const sig = h('div', { class: 'pl-sign', 'aria-hidden': 'true' }, [sigName, h('span', { class: 'pl-sign-l', text: 'Signed, ' + today() })]);
  const btn = h('button', { type: 'submit', class: 'w-btn pl-btn', text: 'Sign the Compact' });
  const status = h('p', { class: 'w-status', role: 'status', 'aria-live': 'polite' });
  const privacy = h('p', { class: 'w-note pl-privacy' }, [
    'By signing you agree we keep your name, email, organisation, role, country and choices, to count support and, if you tick the box, to send Phase 0a updates. Nothing is sold or shared. To change or delete your entry, sign again with the same email or write to ',
    h('a', { href: 'mailto:tanmay@prequate.one?subject=Compact%20pledge', text: 'tanmay@prequate.one' }), '.'
  ]);
  form.append(tiles, fields, ticks, sig, h('div', { class: 'w-inline pl-go' }, [btn, status]), privacy);
  iName.addEventListener('input', () => { sigName.textContent = iName.value.trim() || 'Your name'; sigName.classList.toggle('on', !!iName.value.trim()); });

  /* ---------- the certificate ---------- */
  const cert = h('div', { class: 'pl-cert', hidden: true });
  function showCert(m) {
    const list = m.pledges.map(p => NAME[p]).join(' · ');
    const shareText = encodeURIComponent('I signed the AI Traffic Accounting Compact at UN IGF 2026 (IG Lab Proposal #35): ' + list + '. Who pays, and who decides, when machines do the reading?');
    cert.replaceChildren(
      h('div', { class: 'w-tag', text: m.n ? 'Signatory no. ' + Number(m.n).toLocaleString('en-GB') : 'Signed' }),
      h('p', { class: 'pl-cert-k', text: 'The AI Traffic Accounting Compact' }),
      h('p', { class: 'pl-cert-n', text: m.name }),
      m.org ? h('p', { class: 'pl-cert-o', text: m.org }) : null,
      h('p', { class: 'pl-cert-p' }, ['Pledged to ', h('b', { text: list })]),
      h('p', { class: 'pl-cert-d', text: 'UN IGF 2026 · Nairobi · ' + (m.at || today()) }),
      h('div', { class: 'w-inline' }, [
        h('a', { class: 'w-btn', href: 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(SITE + '#pledge'), target: '_blank', rel: 'noopener', text: 'Share on LinkedIn' }),
        h('a', { class: 'w-btn w-btn-ghost pl-ghost', href: 'https://x.com/intent/post?text=' + shareText + '&url=' + encodeURIComponent(SITE + '#pledge'), target: '_blank', rel: 'noopener', text: 'Post on X' }),
        h('button', { type: 'button', class: 'w-btn w-btn-ghost pl-ghost', text: 'Change my pledge', onclick: () => { fill(m); cert.hidden = true; form.hidden = false; iName.focus(); } })
      ])
    );
    cert.hidden = false; form.hidden = true;
  }
  root.append(form, cert);

  function fill(m) {
    iName.value = m.name || ''; iEmail.value = m.email || ''; iOrg.value = m.org || ''; iCountry.value = m.country || ''; iRole.value = m.role || '';
    form.querySelectorAll('input[name=pledge]').forEach(c => { c.checked = (m.pledges || []).includes(c.value); });
    cListed.checked = m.listed !== false; cUpdates.checked = m.updates !== false;
    iName.dispatchEvent(new Event('input'));
  }

  function problem() {
    const picks = [...form.querySelectorAll('input[name=pledge]:checked')].map(c => c.value);
    if (!picks.length) return [tiles.querySelector('input'), 'Pick at least one thing you will do.'];
    if (iName.value.trim().length < 2) return [iName, 'Add your name.'];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(iEmail.value.trim())) return [iEmail, 'Check your email address.'];
    if (!iRole.value) return [iRole, 'Choose how you sign.'];
    if (iCountry.value.trim().length < 2) return [iCountry, 'Add your country.'];
    return null;
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = problem();
    if (bad) { status.textContent = bad[1]; bad[0].focus(); return; }
    const body = {
      name: iName.value.trim(), email: iEmail.value.trim(), org: iOrg.value.trim(), role: iRole.value, country: iCountry.value.trim(),
      pledges: [...form.querySelectorAll('input[name=pledge]:checked')].map(c => c.value), listed: cListed.checked, updates: cUpdates.checked, website: iTrap.value
    };
    btn.disabled = true; status.textContent = 'Signing…';
    api('POST', body).then(r => {
      btn.disabled = false;
      if (r.status === 200 && r.data.ok) {
        mine = Object.assign({}, body, { n: r.data.isNew ? r.data.n : (mine && mine.n) || r.data.n, at: today() });
        delete mine.website;
        try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch (err) { /* private mode */ }
        status.textContent = '';
        showCert(mine); showCount(r.data.n); refresh();
        cert.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (r.status === 400) status.textContent = 'Something in the form needs another look.';
      else if (r.status === 429) status.textContent = 'Lots of people are signing on this network. Try again in ' + ((r.data && r.data.retryAfter) || 30) + ' seconds.';
      else if (r.data && r.data.error === 'not_ready') status.textContent = 'Signing opens shortly. Please try again in a little while.';
      else status.textContent = 'We could not save that just now. Please try again.';
    }).catch(() => { btn.disabled = false; status.textContent = 'You seem to be offline. Please try again.'; });
  });

  if (mine && mine.name && mine.pledges) showCert(mine);
  refresh();

  /* every "Sign the Compact" link lands on the form itself, ready to tick */
  function goSign(smooth) {
    const t = form.hidden ? cert : form;
    t.style.scrollMarginTop = '96px';
    t.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    if (form.hidden) return;
    setTimeout(() => { form.classList.remove('pl-flash'); void form.offsetWidth; form.classList.add('pl-flash'); const c = form.querySelector('input[name=pledge]'); if (c) c.focus({ preventScroll: true }); }, smooth ? 900 : 300);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href="#sign-the-compact"],a[href="#pledge"]');
    if (!a) return;
    e.preventDefault();
    if (location.hash !== '#sign-the-compact') history.pushState(null, '', '#sign-the-compact');
    goSign(true);
  });
  if (location.hash === '#sign-the-compact' || location.hash === '#pledge') setTimeout(() => goSign(false), 400);
})();
