// Page logic: language, scroll to camera, progress line, request simulator.
{
const $ = i => document.getElementById(i);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAMES = ['Helmet', 'CORS', 'Body limit', 'Rate limit', 'Zod', 'JWT', 'PostgreSQL'];
const ARCH = '<svg viewBox="0 0 15 20" aria-hidden="true"><path d="M2 19V5l3.500-3.500h4L13 5v14z"/></svg>';

/* ---------- language ---------- */
const marked = [...document.querySelectorAll('[data-t]')], russian = {};
marked.forEach(e => russian[e.dataset.t] = e.textContent);
let lang = 'ru', chosen = 1, passed = -1;
const setLang = l => {
  lang = l; document.documentElement.lang = l;
  const d = l === 'ru' ? russian : TEXT[l]; marked.forEach(e => e.textContent = d[e.dataset.t]);
  for (const k of ['ru', 'en', 'kk']) $('lang-' + k).setAttribute('aria-pressed', k === l);
  btns.forEach((b, i) => b.textContent = SAY[l].cases[i][0]); drawCase(); hud(true); measure();
};
for (const k of ['ru', 'en', 'kk']) $('lang-' + k).addEventListener('click', () => { setLang(k); try { localStorage.setItem('lang', k); } catch {} });

/* ---------- simulator: responses recorded from the register-login code ---------- */
const body = p => `POST /register\n{ "name": "Aigerim",\n  "email": "aigerim@example.com",\n  "password": "${p}" }`;
// stop: index of the check that rejects the request; skip: a check this route does not use
const CASES = [
  { q: body('silkroad2026'), skip: 5, s: '201 Created', r: '{ "id": 1, "name": "Aigerim",\n  "email": "aigerim@example.com" }' },
  { q: body('qwerty'), skip: 5, stop: 4, s: '400 Bad Request', r: '{ "error": "Password must be at least 8 characters",\n  "details": [\n    { "field": "password",\n      "message": "Password must be at least 8 characters" },\n    { "field": "password",\n      "message": "Password must contain a digit" } ] }' },
  { q: body('silkroad2026'), skip: 5, stop: 6, s: '409 Conflict', r: '{ "error": "Email already registered" }' },
  { q: 'POST /login   (11 / 10)\n{ "email": "aigerim@example.com",\n  "password": "wrong" }', skip: 5, stop: 3, s: '429 Too Many Requests', r: '{ "error": "Too many attempts,\n  please try again in 15 minutes" }' },
  { q: 'POST /register   (20 KB)\n{ "name": "xxxxxxxxxxxxxxxxxxxx..." }', skip: 5, stop: 2, s: '413 Content Too Large', r: '{ "error": "Request body is too large" }' },
  { q: 'GET /profile', skip: 4, stop: 5, s: '401 Unauthorized', r: '{ "error": "Token is missing" }' },
  { q: 'GET /profile\nAuthorization: Bearer <token>', skip: 4, s: '200 OK', r: '{ "id": 1, "name": "Aigerim",\n  "email": "aigerim@example.com",\n  "createdAt": "2026-12-23T11:50:11.472Z" }' }];
$('pick').innerHTML = CASES.map((_, i) => `<button type="button" id="case-${i}" aria-pressed="false"></button>`).join('');
$('path').innerHTML = NAMES.map(n => `<li>${ARCH}${n}<span class="sr"></span></li>`).join('');
const btns = [...$('pick').children], steps = [...$('path').children];
const line = (el, cls, text) => { const [head, ...rest] = text.split('\n'), b = document.createElement('b'); b.textContent = head; el.className = cls; el.replaceChildren(b, rest.length ? '\n' + rest.join('\n') : ''); };
let timers = [];
const mark = (i, k) => { steps[i].className = k; steps[i].lastElementChild.textContent = ': ' + SAY[lang].state[k]; };
function drawCase() { // final state, no animation
  timers.forEach(clearTimeout); timers = []; const c = CASES[chosen], end = c.stop ?? 6;
  btns.forEach((b, i) => b.setAttribute('aria-pressed', i === chosen));
  steps.forEach((_, i) => mark(i, i === c.skip ? 'skip2' : i > end ? 'wait' : i === c.stop ? 'stop' : 'pass'));
  line($('req'), '', c.q); line($('res'), c.stop == null ? 'ok' : 'no', c.s + '\n' + c.r); $('why').textContent = SAY[lang].cases[chosen][1];
}
function send(n) {
  chosen = n; const c = CASES[n], end = c.stop ?? 6, req = c.q.split('\n')[0].split('  ')[0];
  const finish = () => { drawCase(); city?.request({ ok: c.stop == null, text: c.stop == null ? c.s : NAMES[c.stop].toUpperCase() + ' ' + c.s.slice(0, 3), req, res: c.s }); };
  if (calm) return finish();
  drawCase(); steps.forEach((_, i) => mark(i, i === c.skip ? 'skip2' : 'wait')); $('res').textContent = '...'; $('why').textContent = ''; city?.request({ ok: false, text: '...', req, res: '...' });
  let d = 0; for (let i = 0; i <= end; i++) if (i !== c.skip) { d += 190; timers.push(setTimeout(() => mark(i, i === c.stop ? 'stop' : 'pass'), d)); }
  timers.push(setTimeout(finish, d + 60));
}
btns.forEach((b, i) => b.addEventListener('click', () => send(i)));

/* ---------- progress line ---------- */
$('marks').innerHTML = NAMES.map(() => `<i>${ARCH}</i>`).join('');
function hud(force) {
  const z = goalZ, n = NAMES.findIndex((_, i) => z > City.gateZ(i) + (i === 6 ? 40 : 3)), p = n < 0 ? 7 : n;
  if (p === passed && !force) return; passed = p;
  [...$('marks').children].forEach((m, i) => m.className = i < p ? 'on' : '');
  $('hudName').textContent = p ? NAMES[p - 1] : 'GET'; $('hudText').textContent = p ? SAY[lang].checks[p - 1] : SAY[lang].start;
  $('badge').textContent = p === 7 ? '200 OK' : 'GET /bekasyl'; $('badge').classList.toggle('done', p === 7);
}

/* ---------- scroll position to camera position ---------- */
const parts = [...document.querySelectorAll('main section')], boxes = parts.map(s => s.firstElementChild), ends = parts.map((_, i) => i === 0 ? [31, 27] : i === 7 ? [City.gateZ(6) + 37, City.gateZ(6) + 33] : [City.gateZ(i - 1) - 6, City.gateZ(i - 1) - 11.5]);
let city = null, goalZ = 31, stops = [];
function measure() {
  const h = innerHeight; stops = [];
  parts.forEach((s, i) => { const y = s.offsetTop, b = y + s.offsetHeight; stops.push([i ? y - h * .3 : 0, ends[i][0]], [i === 7 ? y : Math.max(y + 1, b - h * .8), ends[i][1]]); });
  follow();
}
function follow() {
  const y = scrollY; let k = 0; while (k < stops.length - 1 && y >= stops[k + 1][0]) k++;
  let side = 1; const a = stops[k], b = stops[k + 1];
  if (!b) goalZ = a[1];
  else { const u = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0] || 1))); goalZ = a[1] + (b[1] - a[1]) * u; if (k % 2) { const s = Math.min(1, Math.abs(2 * u - 1) ** 1.5); side = s; } }
  $('scrim').style.opacity = side; $('hud').classList.toggle('hide', k === 0 || k > 13); $('hud').classList.toggle('busy', innerWidth <= 900 && boxes.some(b => { const q = b.getBoundingClientRect(); return q.top < innerHeight - 6 && q.bottom > innerHeight - 76; })); document.body.classList.toggle('first', k === 0); city?.move(goalZ, side); hud();
}
addEventListener('scroll', follow, { passive: true }); addEventListener('resize', measure);

$('copy').addEventListener('click', async e => {
  const b = e.currentTarget; try { await navigator.clipboard.writeText('bekasyldidarovich@gmail.com'); b.textContent = SAY[lang].copied; } catch { getSelection().selectAllChildren(b.previousElementSibling); }
  setTimeout(() => b.textContent = lang === 'ru' ? russian.copy : TEXT[lang].copy, 2000);
});

let saved = null; try { saved = localStorage.getItem('lang'); } catch {}
const asked = (navigator.language || 'ru').slice(0, 2);
setLang(['ru', 'en', 'kk'].includes(saved) ? saved : asked === 'kk' || asked === 'ru' ? asked : 'en');

/* ---------- start the city once its lettering is loaded; without WebGL the page stays a plain page ---------- */
const fonts = Promise.all(['800 60px Tektur', '600 30px Onest', '600 40px "JetBrains Mono"'].map(f => document.fonts.load(f, 'JWT')));
Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(() => {
  try { city = City.create($('city'), { calm }); window.city = city; measure(); city.jump(); if (calm) city.move(goalZ, 1); }
  catch (err) { console.warn('3D scene is off:', err.message); document.body.classList.add('flat'); measure(); }
});
new ResizeObserver(measure).observe(document.querySelector('main'));
}
