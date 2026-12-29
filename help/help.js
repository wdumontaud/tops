/* The help (web/help/index.html, written by tools/help/build_help.py): the list and its pages, the model shown, search,
   pictures. One help for every model (2026-12-29): what carries data-m belongs to these models only, body[data-model] is
   the one shown (switch at the top of the list; inside the hub, the model on screen).
   Address after #:  an id                      a page, a group or a row
                     m=<model>&ico=<icon>       the page of a part of the window (help button of the hub)
                     m=<model>&field=<name>     the row of a field of the form, lit (« ? »), or &group=<title>; from=<path of the
                                                field>: said above the page, with a button back to it
   Inside the hub (an iframe, web/js/ux-help.js) its bar takes the place of the header (web/js/ux-bar.js); the same files are
   on the web site (build_help.py --site). */
'use strict';
(() => {
  const $ = i => document.getElementById(i), qa = (s, e = document) => [...e.querySelectorAll(s)], H = document.documentElement, B = document.body;
  const hub = (() => { try { return window.parent !== window && typeof window.parent.closeHelp === 'function' ? window.parent : null; } catch (e) { return null; } })();
  const half = !!hub && hub.document.body.classList.contains('help-half');
  const inBar = !!hub && !half && hub.document.documentElement.classList.contains('ux-bar2');
  const SITE = hub ? hub.TOPS_SITE || '' : '../';                       // the web site: its film, step by step
  const FILM = {start: '', win: 's1_open', site: 's4_weather', build: 's2_scene', wall: 's5_optim', calc: 's7_sim', opt: 's5_optim', geometry: 's3_view', graphs: 's8_fields'};
  const ic = k => '<svg class="i" aria-hidden="true"><use href="#i-' + k + '"/></svg>';
  const MODELS = [['xdomf90', 'building', 'EnergyPlus co-simulation'], ['sh2d1l', 'shape', 'Shape & topology models'], ['bench', 'bench', 'Experimental bench']];
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const store = {get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }};
  if (hub) { H.classList.add('hub'); H.dataset.theme = hub.document.documentElement.dataset.theme === 'cream' ? 'cream' : 'dark'; }
  if (inBar) H.classList.add('in-bar');

  // ---- header (web site, right half of the hub): the site or ✕
  if (hub) $('head').append(Object.assign(document.createElement('button'), {type: 'button', innerHTML: '✕', title: 'Close the help (Esc)', onclick: () => hub.closeHelp()}));
  else $('head').append(Object.assign(document.createElement('a'), {href: SITE, innerHTML: ic('globe'), title: 'Website'}));

  qa('a[data-site]').forEach(a => { a.href = SITE + a.dataset.site; a.target = '_blank'; a.rel = 'noopener'; });      // files of the web site

  // ---- the list: switch of the model, pages by part
  const PAGES = qa('section.page'), NAV = $('nav'), MAIN = $('main');
  const MODEL = hub?.hubModel?.() || store.get('help.model'), dev = !!hub && (MODEL === 'bench' || !hub.HUB_DEV_LOCK && hub.hubSettings?.get('dev') === 'on');
  const sw = document.createElement('div'); sw.className = 'msw'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Model');
  MODELS.forEach(([id, icon, t]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.title = t; b.setAttribute('aria-label', t);
    b.innerHTML = ic(icon); b.hidden = id === 'bench' && !dev; b.onclick = () => { model(id); redo(); }; sw.append(b); });
  NAV.append(sw);
  let part = '';
  PAGES.forEach(p => {
    if (p.dataset.part !== part) { part = p.dataset.part; const s = document.createElement('small'); s.textContent = part;
      s.dataset.m = [...new Set(PAGES.filter(x => x.dataset.part === part).flatMap(x => x.dataset.m.split(' ')))].join(' '); NAV.append(s); }
    const b = document.createElement('button'); b.type = 'button'; b.dataset.p = p.id; b.dataset.m = p.dataset.m; b.title = p.dataset.label;
    b.innerHTML = ic(p.dataset.ico) + '<span></span>'; b.lastChild.textContent = p.dataset.label; b.onclick = () => show(p.id); NAV.append(b);
    const f = FILM[p.id];                                               // each page has its extract of the film
    if (f !== undefined && SITE) { const a = document.createElement('a'); a.className = 'film'; a.href = SITE + 'app/' + (f ? '#' + f : ''); a.target = '_blank'; a.rel = 'noopener';
      a.title = 'This part in the film of the website'; a.innerHTML = ic('film') + 'Film'; p.querySelector('h2')?.append(a); }
  });
  const seen = (e, m = B.dataset.model) => { for (let x = e; x && x !== B; x = x.parentElement) if (x.dataset.m && !x.dataset.m.split(' ').includes(m)) return false; return true; };
  function model(id) {
    B.dataset.model = id; store.set('help.model', id);
    qa('button', sw).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
    qa('[data-model]', MAIN).forEach(b => b.setAttribute('aria-pressed', b.dataset.model === id));
    qa('.gal').forEach(g => { if (!g.querySelector('figure.on')) g.querySelector('.gbar button')?.click(); });
  }
  const redo = () => { const p = PAGES.find(x => x.classList.contains('on')); show(p && seen(p) ? p.id : 'start'); };
  function show(id, at) {
    PAGES.forEach(p => p.classList.toggle('on', p.id === id));
    qa('[data-p]', NAV).forEach(b => { if (b.dataset.p === id) { b.setAttribute('aria-current', 'page'); b.scrollIntoView({block: 'nearest', inline: 'nearest'}); } else b.removeAttribute('aria-current'); });
    store.set('help.page', id);
    if (at) at.scrollIntoView({block: at.matches('.r') && !at.open ? 'center' : 'start'}); else MAIN.scrollTop = 0;
  }
  function goTo(id, hit) {                                              // any element, whatever its page and its model
    const t = $(id), p = t?.closest('section.page'); if (!p) return false;
    if (!seen(t)) model((MODELS.find(([m]) => seen(t, m)) || MODELS[0])[0]);
    for (let d = t.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    if (hit) light(t);
    show(p.id, t === p ? null : t); return true;
  }
  function light(t) { qa('.hit').forEach(e => e.classList.remove('hit')); t.classList.add('hit'); }
  function open(h) {
    h = decodeURIComponent(h); if (!/^\w+=/.test(h)) return goTo(h);
    const P = new URLSearchParams(h), m = P.get('m'), f = P.get('field'), g = P.get('group'), from = P.get('from');
    if (MODELS.some(x => x[0] === m)) model(m);
    if (P.get('ico')) { const p = PAGES.find(x => x.dataset.ico === P.get('ico') && seen(x)); if (p) show(p.id); return !!p; }
    const rows = () => qa('.r[data-f~="' + CSS.escape(f) + '"]');
    let el = g && qa('.gr').find(x => seen(x) && norm(x.textContent) === norm(g));
    if (!el && f) el = rows().find(x => seen(x)) || rows()[0];
    if (!el) return false;
    if (!seen(el)) model(MODELS.find(([x]) => seen(el, x))[0]);
    const p = el.closest('section.page'); light(el); if (el.matches('details')) el.open = true;
    qa('.crumb').forEach(e => e.remove());
    if (from) { const c = document.createElement('div'); c.className = 'crumb'; c.append(from);
      if (hub) c.append(Object.assign(document.createElement('button'), {type: 'button', className: 'sec', textContent: g ? 'Back to the form' : 'Back to the field', title: 'Esc', onclick: () => hub.closeHelp()}));
      p.prepend(c); }
    show(p.id, el); return true;
  }
  window.helpGo = open;

  // ---- links, buttons, pictures
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'), b = e.target.closest('[data-set],[data-tour],button[data-model]');
    if (a && a.getAttribute('href')[0] === '#') { e.preventDefault(); closeRes(); goTo(a.getAttribute('href').slice(1), !!a.closest('.results')); return; }
    if (b?.dataset.model) { model(b.dataset.model); return; }
    if (b && hub) { const t = b.dataset.set; e.preventDefault(); hub.closeHelp(); t ? hub.hubSettings?.open(t) : hub.hubTour?.(); return; }
    if (a && hub) { e.preventDefault(); hub.openSite(a.href.slice(SITE.length)); return; }              // the film, in the browser
    const img = e.target.closest('figure img');
    if (img) { $('lb').firstElementChild.src = img.src; $('lb').classList.add('on'); } else if (e.target.closest('#lb')) $('lb').classList.remove('on');
    if (!e.target.closest('.search,.results')) closeRes();
  });
  addEventListener('hashchange', () => { if (location.hash) open(location.hash.slice(1)); });
  qa('.gal').forEach(g => { const bs = qa('.gbar button', g), fs = qa('figure', g);
    bs.forEach((b, i) => { b.onclick = () => { bs.forEach((x, k) => x.classList.toggle('on', k === i)); fs.forEach((x, k) => x.classList.toggle('on', k === i)); }; }); bs[0]?.click(); });
  qa('.hbar').forEach(h => { const bs = qa('button', h), ps = qa('p', h.nextElementSibling);
    const f = i => { bs.forEach((x, k) => x.classList.toggle('on', k === i)); ps.forEach((x, k) => x.classList.toggle('on', k === i)); };
    bs.forEach((b, i) => { b.onmouseenter = b.onfocus = b.onclick = () => f(i); }); f(0); });

  // ---- search: titles and names first, then the words of the lines, then the details
  const Q = $('q'), RES = $('results'), IDX = [];
  PAGES.forEach(p => { let g = ''; IDX.push([norm(p.dataset.label), '', p, p.dataset.label, '']);
    qa('.gr,.r', p).forEach((e, i) => { e.id ||= p.id + '-' + i; const gr = e.matches('.gr'), b = (gr ? e : e.querySelector('b')).textContent.trim(); if (gr) g = b;
      IDX.push([norm(b), norm(e.textContent), e, b, p.dataset.label + (g && g !== p.dataset.label && !gr ? ' › ' + g : '')]); }); });
  let SEL = 0;
  function closeRes() { $('results').classList.remove('on'); }
  const mark = () => qa('a', RES).forEach((a, i) => { a.classList.toggle('sel', i === SEL); if (i === SEL) a.scrollIntoView({block: 'nearest'}); });
  function search() {
    const q = norm(Q.value.trim()); if (!q) return closeRes();
    const rank = x => { const i = x[0].indexOf(q), n = i === 0 ? 0 : i > 0 && /\W/.test(x[0][i - 1]) ? 1 : i > 0 ? 2 : x[1].includes(q) ? 3 : 9; return n + (n < 9 && !seen(x[2]) ? 4 : 0); };
    const hits = IDX.map(x => [rank(x), x]).filter(x => x[0] < 9 && (dev || seen(x[1][2], 'xdomf90') || seen(x[1][2], 'sh2d1l'))).sort((a, b) => a[0] - b[0]).slice(0, 12);
    SEL = 0; RES.textContent = '';
    if (!hits.length) RES.append(Object.assign(document.createElement('div'), {textContent: 'Nothing found'}));
    hits.forEach(([, x]) => { const a = document.createElement('a'), s = document.createElement('small'); a.href = '#' + x[2].id; a.textContent = x[3] || '…';
      s.textContent = x[4] + (seen(x[2]) ? '' : ' · ' + MODELS.find(([m]) => seen(x[2], m))[2]); a.append(s); RES.append(a); });
    RES.classList.add('on'); mark();
  }
  Q.oninput = Q.onfocus = search;
  Q.addEventListener('keydown', e => { const n = qa('a', RES);
    if (e.key === 'ArrowDown') SEL = Math.min(SEL + 1, n.length - 1); else if (e.key === 'ArrowUp') SEL = Math.max(SEL - 1, 0);
    else if (e.key === 'Enter') { n[SEL]?.click(); Q.blur(); return; } else if (e.key === 'Escape') { Q.value = ''; closeRes(); Q.blur(); return; } else return;
    e.preventDefault(); mark(); });
  addEventListener('keydown', e => {
    if (e.key === '/' && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)) { e.preventDefault(); inBar ? hub.helpBarFocus?.() : Q.focus(); }
    if (e.key !== 'Escape') return;
    if ($('lb').classList.contains('on')) { $('lb').classList.remove('on'); return; }
    if (!hub || RES.classList.contains('on') || document.activeElement === Q) return closeRes();
    if (hub.document.querySelector('.ux-modal:not([hidden])')) { hub.document.dispatchEvent(new hub.KeyboardEvent('keydown', {key: 'Escape', bubbles: true})); return; }
    hub.closeHelp();
  });
  if (hub) document.head.append(Object.assign(document.createElement('script'), {src: '/js/ux-tip.js'}));

  model(MODELS.some(x => x[0] === MODEL) ? MODEL : 'xdomf90');
  const last = PAGES.find(p => p.id === store.get('help.page'));          // else the page read last
  if (!(location.hash && open(location.hash.slice(1)))) show(hub && last && seen(last) ? last.id : 'start');
})();
