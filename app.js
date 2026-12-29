import { Dunkelkammer } from './kern.js';
import { patrone, gehaeuse, rand } from './zeichnen.js';
import { kamera } from './kamera.js';
import { lupe } from './lupe.js';

const $ = (q) => document.querySelector(q), foto = $('#foto'), fach = $('#fach'), phone = navigator.maxTouchPoints > 0;
const el = (tag, set = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(set)) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...kids); return e; };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* Voller Speicher: dann merkt sich die App es nur bis zum Schließen. */ } }, kept = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const put = (c, r) => { c.width = r.w; c.height = r.h; c.getContext('2d').putImageData(new ImageData(r.data, r.w, r.h), 0, 0); };

// ---------- Gemerktes ----------
const NEU = { stock: 'portra400', body: 'none', ev: 0, lift: 0, neutral: false, halation: 1, bloom: 1, grain: 1, push: 0, flash: 0, frame: 'NONE', exposed: false, date: false, zoom: 1, tiff: false };
let o = { ...NEU, ...kept('abzug', {}) }, liebling = kept('lieblinge', []), zuletzt = kept('zuletzt', []), rezepte = kept('rezepte', []), licht = kept('nachLicht', false), reiter = 0, gruppe = null, andere = null, erste = true;
const FILM = ['stock', 'body', 'ev', 'lift', 'neutral', 'halation', 'bloom', 'grain', 'push', 'flash'], film = (x) => FILM.map((k) => x[k]).join(';');

/** Der zuletzt geöffnete Film bleibt liegen, falls das iPhone die Seite wegräumt. */
const db = (mode, work) => new Promise((yes) => { const r = indexedDB.open('silberkorn', 1); r.onupgradeneeded = () => r.result.createObjectStore('foto'); r.onerror = () => yes(null);
  r.onsuccess = () => { const t = r.result.transaction('foto', mode), q = work(t.objectStore('foto')); t.oncomplete = () => { yes(q.result); r.result.close(); }; t.onerror = t.onabort = () => { yes(null); r.result.close(); }; }; });

// ---------- Dunkelkammer ----------
// Das iPhone beendet eine Seite, die zu viel Speicher nimmt, ohne Vorwarnung. Stand beim letzten Mal noch eine Marke, geht es ab dann sparsamer weiter.
let stufe = kept('stufe', 0); const abgestuerzt = phone && kept('laeuft', false); if (abgestuerzt) keep('stufe', stufe = Math.min(3, stufe + 1)); keep('laeuft', false);
const busy = (on) => keep('laeuft', on && !document.hidden); document.addEventListener('visibilitychange', () => { if (document.hidden) busy(false); });
const EDGE = () => [6100, 6100, 4100, 3000][stufe], MAX = () => phone ? [62e6, 32e6, 20e6, 12e6][stufe] : 115e6, KARTEN = () => (phone ? [3050, 2000, 1500, 1500] : [3050, 3050, 1500, 1500])[stufe];
/** Je knapper der Speicher, desto weniger Worker, denn jeder hält das ganze Negativ. */
const aufbauen = (riesig) => { raum?.stop(); raum = new Dunkelkammer(phone ? (stufe ? 1 : riesig ? 2 : 3) : Math.max(1, Math.min(4, navigator.hardwareConcurrency || 4) >> stufe)); raum.riesig = riesig; return raum.all('karten', KARTEN()); };
/** Geht der Speicher aus, dieselbe Arbeit noch einmal eine Stufe sparsamer statt abzubrechen. */
const zaeh = async (arbeit) => { for (const mine = stand; ;) try { return await arbeit(); } catch (e) {
  if (mine !== stand || stufe > 2 || !/memory|alloc|speicher|beendet|unreachable|stack/i.test(e.message)) throw e;
  stufe++; if (phone) keep('stufe', stufe); const file = raum.source[0]; await aufbauen(raum.riesig); info = { ...info, ...await raum.open(file, EDGE()) }; } };
let geladen; const bereit = new Promise((r) => geladen = r); let raum, katalog, info = null, stand = 0, nummer = kept('nummer', 11), pixel = 0;
const S = () => katalog.stocks[o.stock], B = (id = o.body) => katalog.bodies.find((b) => b.id === id) || katalog.bodies[0];
const blitz = (x = o) => (katalog.stocks[x.stock].digital ? katalog.stocks[x.stock].flash : B(x.body).flash);
/** So versteht der Rechenkern einen Auftrag, siehe Job in Web.kt. */
const auftrag = (x = o, bare = false) => { const f = { ...x, flash: blitz(x) ? x.flash : 0 }, off = bare || x.tiff || (katalog.stocks[x.stock].digital && /STRIP|CARRIER/.test(x.frame));
  return [film(f), off ? 'NONE' : x.frame, !off && x.exposed && x.frame === 'STRIP', !bare && !x.tiff && x.date, x.zoom, nummer, (info.camera || '').replaceAll('|', ' '), info.captured || ''].join('|'); };
const shrink = (edge) => Math.max(1, Math.ceil(Math.max(info.w, info.h) / edge));

const status = (t, art = '') => { const s = $('#name span'); s.textContent = t; s.className = art; };
const ruhe = () => { const s = S(); status(s.digital ? `${s.kind}  ·  eigenes Objektiv` : `${o.body === 'none' ? 'Ohne Kamera' : B().name}  ·  ${s.kind}`); };

export async function oeffnen(file, live = false) {
  if (!file) return;
  // Beim ersten Besuch lädt das iPhone noch 15 MB Filmdaten, das Foto wartet so lange.
  if (!katalog) { $('#start p').textContent = 'Die Filme werden noch geladen, dein Foto kommt gleich dran.'; await bereit; if (!katalog) return; }
  const mine = ++stand; info = null; bilder.clear(); wunsch.clear(); $('#start').hidden = true; $('#labor').hidden = false; foto.style.opacity = .35; kopf(); status('Negativ wird eingelegt', 'matt');
  busy(true);
  try {
    const riesig = file.size > 9e6 || /\.(nef|dng)$/i.test(file.name || ''); await aufbauen(riesig); if (mine !== stand) return;
    const r = await zaeh(() => raum.open(file, EDGE())); if (mine !== stand) return;
    info = r; info.captured ??= new Date(file.lastModified || Date.now()).toLocaleString('sv').replace(' ', 'T'); pixel = 0;
    nummer = nummer % 36 + 1; keep('nummer', nummer); if (live !== 'wieder') db('readwrite', (s) => s.put(file, 'letztes'));
    fachZeigen(); neu();
  } catch (e) { busy(false); if (mine === stand) status(e.message, 'fehler'); }
}

// ---------- Vorschau ----------
// Eine Schleife, immer nur eine Sache: erst schnell ohne Korn, dann in Ruhe mit Korn, dann das Regal.
let grob = false, fein = false, dreht = false, sperre = false, wann = 0; const bilder = new Map(), wunsch = new Map();
let regal = null; const ohne = () => ({ ...o, zoom: 1 }), tiefe = async () => { if (!raum.deep) status('Entfernungen im Foto werden geschätzt (einmal je Foto)', 'matt'); await raum.distances(); };
const neu = () => { grob = fein = true; wann = performance.now(); dreh(); };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function dreh() {
  if (dreht) return; dreht = true; const mine = stand;
  try {
    while (info && !sperre && mine === stand) {
      if (grob || fein) {
        const k = grob; if (!k && performance.now() - wann < 350) { await pause(60); continue; }
        if (k) grob = false; const text = auftrag(), alive = () => !grob && !sperre && mine === stand; busy(true);
        const r = await zaeh(async () => { if (blitz() && o.flash > 0) await tiefe(); status(k ? 'Schnellvorschau' : 'Korn wird berechnet', 'matt'); return raum.print(text, shrink(k ? 1100 : phone ? 1500 : 1900), !k, false, k ? () => mine === stand : alive); });
        if (r && mine === stand) { put(foto, r); foto.style.opacity = 1; if (!k) fein = false; if (!grob && !fein) ruhe(); }
        continue;
      }
      if (regal?.isConnected && regal.stand !== auftrag(ohne(), true)) {
        const text = auftrag(ohne(), true), alive = () => !grob && !sperre && mine === stand; busy(true); await zaeh(tiefe); if (alive()) ruhe();
        for (const c of regal.querySelectorAll('canvas')) { if (!alive()) break; const r = await raum.print(text, shrink(420), false, false, alive, undefined, c.dataset.stufe, [raum.team[0]]); if (r) put(c, r); }
        if (alive()) regal.stand = text; continue;
      }
      const todo = [...wunsch].filter(([c]) => c.isConnected).slice(0, raum.team.length); if (!todo.length) { wunsch.clear(); break; }
      await Promise.all(todo.map(async ([c, text], i) => { wunsch.delete(c); let r = bilder.get(text); if (!r) { r = await raum.small(raum.team[i], text, shrink(420)); if (bilder.size > 300) bilder.clear(); bilder.set(text, r); } if (c.auftrag === text) put(c, r); }));
    }
  } catch (e) { grob = fein = false; if (mine === stand && !/abgebrochen/.test(e.message)) status(`Keine Vorschau: ${e.message}`, 'fehler'); }
  if (mine === stand && !sperre) busy(false);
  dreht = false; if (mine !== stand && info) dreh();
}
/** Setzt etwas an der Einstellung und rechnet neu. [bau]: auch das Fach neu zeichnen. */
function setze(x, bau = false) { o = { ...o, ...x }; keep('abzug', o); if (!blitz() && !bau) bau = 'flash' in x; bau ? fachZeigen() : regalBilder(); kopf(); neu(); }

// ---------- Kopf ----------
function kopf() {
  $('#name b').textContent = S().name; const k = $('#kopf'); k.replaceChildren();
  const b = (text, label, go, on = false) => k.append(el('button', { textContent: text, 'aria-label': label, className: on ? 'an' : '', style: 'position:relative', onclick: go }));
  if (andere) { const tausch = () => { const x = andere; andere = Object.fromEntries(FILM.map((n) => [n, o[n]])); erste = !erste; setze(x, true); }; b('A', 'Einstellung A', () => erste || tausch(), erste); b('B', 'Einstellung B', () => erste && tausch(), !erste); b('✕', 'Vergleich beenden', () => { andere = null; kopf(); }); return; }
  const da = liebling.includes(o.stock);
  b(da ? '★' : '☆', da ? 'Kein Lieblingsfilm mehr' : 'Als Lieblingsfilm merken', () => { liebling = da ? liebling.filter((i) => i !== o.stock) : [...liebling, o.stock]; keep('lieblinge', liebling); kopf(); if (gruppe === LIEB) fachZeigen(); });
  b('A/B', 'Diese Einstellung als A merken und vergleichen', () => { andere = Object.fromEntries(FILM.map((n) => [n, o[n]])); erste = false; kopf(); });
  b('Lupe', 'Korn unter der Lupe', () => info && lupeAuf());
}
async function lupeAuf(u = .5, v = .5) { sperre = true; while (dreht) await pause(20); await lupe(raum, auftrag(), foto, S(), u, v, o.frame === 'NONE' || o.tiff ? null : async () => raum.print(auftrag(o, true), shrink(1500), false, false)); sperre = false; dreh(); }
let tipp = 0; foto.addEventListener('pointerup', (e) => { const t = performance.now(); if (t - tipp < 320 && info) { const r = foto.getBoundingClientRect(); const rahmen = o.frame !== 'NONE'; lupeAuf(rahmen ? .5 : (e.clientX - r.left) / r.width, rahmen ? .5 : (e.clientY - r.top) / r.height); } tipp = t; });

// ---------- Reiter ----------
const LIEB = '★ Lieblinge', ZUL = 'Zuletzt', REZ = 'Rezepte';
['Film', 'Kamera', 'Licht', 'Labor', 'Abzug'].forEach((n, i) => $('#reiter').append(el('button', { textContent: n, role: 'tab', onclick: () => { reiter = i; fachZeigen(); } })));
function fachZeigen() {
  if (!info) return; [...$('#reiter').children].forEach((b, i) => b.setAttribute('aria-selected', i === reiter));
  const at = fach.scrollTop; fach.replaceChildren(...[filme, kameras, lichtFach, laborFach, abzug][reiter]()); fach.scrollTop = at; const s = S(), chip = s.digital;
  for (const r of fach.querySelectorAll('.roller')) { const on = r.querySelector('[aria-checked=true],[aria-selected=true]'); if (on) r.scrollLeft = on.offsetLeft - r.offsetLeft - r.clientWidth / 2 + on.offsetWidth / 2; }
  regalBilder();
}
const sieht = new IntersectionObserver((l) => { for (const e of l) { e.target.zuSehen = e.isIntersecting; if (e.isIntersecting) bestelle(e.target); else wunsch.delete(e.target); } dreh(); }, { root: null, rootMargin: '0px 120px' });
const bestelle = (c) => { const t = c.machart && auftrag({ ...o, ...c.machart(), zoom: 1 }, true); if (!t || c.auftrag === t && c.fertig) return; c.auftrag = t; c.fertig = true; const r = bilder.get(t); r ? put(c, r) : wunsch.set(c, t); };
function regalBilder() { for (const c of fach.querySelectorAll('canvas')) if (c.machart && c.zuSehen) bestelle(c); dreh(); }
/** Ein Bild auf einem Stück Film: das eigene Foto in der Machart [make], darauf die Zeichnung [sign]. */
function zelle(name, note, on, make, sign, go, ganz = false) {
  const c = el('canvas', { width: 3, height: 2 }); c.machart = make; sieht.observe(c);
  return el('button', { className: 'zelle' + (ganz ? ' ganz' : ''), role: 'radio', 'aria-checked': on, onclick: go }, el('div', { className: 'rahmen' }, c, sign), el('b', { textContent: name }), el('i', { textContent: note }));
}
const kurz = (n) => n.replace(/^(Kodak|Fujifilm|Fujicolor|Ilford|Lomography) /, '');
function filme() {
  const shelf = new Map(licht ? katalog.light : katalog.brand), home = () => [...shelf].find(([, l]) => l.includes(o.stock))?.[0] ?? shelf.keys().next().value;
  if (!shelf.has(gruppe) && ![LIEB, REZ].includes(gruppe) && !(gruppe === ZUL && zuletzt.length)) gruppe = home();
  const tabs = [REZ, LIEB, ...(zuletzt.length ? [ZUL] : []), ...shelf.keys()], ids = gruppe === LIEB ? liebling : gruppe === ZUL ? zuletzt : shelf.get(gruppe) || [];
  const cells = gruppe === REZ
    ? [el('button', { className: 'neu', textContent: '＋ Einstellung sichern', onclick: () => { const n = prompt('Name des Rezepts', S().name + (o.body === 'none' || S().digital ? '' : ' · ' + B().name))?.trim(); if (n) { rezepte = [{ name: n, film: Object.fromEntries(FILM.map((k) => [k, o[k]])) }, ...rezepte.filter((r) => r.name !== n)]; keep('rezepte', rezepte); fachZeigen(); } } }),
      ...rezepte.filter((r) => katalog.stocks[r.film.stock]).map((r) => { const on = film({ ...NEU, ...r.film }) === film(o), z = zelle(r.name, on ? 'Nochmal tippen: löschen' : katalog.stocks[r.film.stock].name, on, () => r.film, patrone(katalog.stocks[r.film.stock]), () => { if (!on) setze(r.film, true); else if (confirm(`Rezept „${r.name}“ löschen?`)) { rezepte = rezepte.filter((q) => q !== r); keep('rezepte', rezepte); fachZeigen(); } }); return z; }),
      ...(rezepte.length ? [] : [el('p', { className: 'hinweis', textContent: 'Gefällt dir eine Mischung aus Film, Kamera und Reglern? Sichere sie hier und nimm sie für jedes Foto wieder.' })])]
    : ids.filter((id) => katalog.stocks[id]).map((id) => { const s = katalog.stocks[id]; return zelle(kurz(s.name), s.kind, id === o.stock, () => ({ stock: id }), patrone({ ...s, id }), () => { waehle(id, 'stock'); }); });
  if (!cells.length) cells.push(el('p', { className: 'hinweis', textContent: 'Noch keine Lieblingsfilme. Der Stern neben dem Filmnamen legt sie hier ab.' }));
  return [el('div', { className: 'gruppen' }, el('button', { textContent: licht ? '⇄ Licht' : '⇄ Marke', 'aria-label': `Sortiert nach ${licht ? 'Licht' : 'Marke'}, umschalten`, onclick: () => { keep('nachLicht', licht = !licht); if (![LIEB, REZ, ZUL].includes(gruppe)) gruppe = null; fachZeigen(); } }),
    el('div', { className: 'roller', role: 'tablist' }, ...tabs.map((t) => el('button', { textContent: t.replace('Digital: ', ''), role: 'tab', 'aria-selected': t === gruppe, onclick: () => { gruppe = t; fachZeigen(); } })))), el('div', { className: 'roller regal', role: 'radiogroup' }, ...cells)];
}
/** Wählt Film oder Kamera, ohne das Regal neu zu bauen, sonst spränge es unter dem Finger. */
function waehle(id, was) {
  const i = (was === 'stock' ? (gruppe === LIEB ? liebling : gruppe === ZUL ? zuletzt : new Map(licht ? katalog.light : katalog.brand).get(gruppe)).filter((x) => katalog.stocks[x]) : katalog.bodies.map((b) => b.id)).indexOf(id);
  fach.querySelectorAll('.zelle').forEach((z, k) => z.setAttribute('aria-checked', k === i)); setze({ [was]: id });
}
function kameras() {
  if (S().digital) return [el('p', { className: 'hinweis', textContent: `Die ${S().name} bringt Objektiv und Sensor selbst mit. Andere Kameras gibt es zu jedem Film.` })];
  return [el('div', { className: 'roller regal', role: 'radiogroup', style: 'padding-top:12px' }, ...katalog.bodies.map((b) => zelle(b.name, b.note, b.id === o.body, () => ({ body: b.id }), gehaeuse(b, false), () => waehle(b.id, 'body'), true)))];
}
const blenden = (v) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toLocaleString('de', { minimumFractionDigits: 1, maximumFractionDigits: 2 }), prozent = (v) => Math.round(v * 100) + ' %';
/** Einstellrad: die Skala läuft unter einer festen Nadel. Antippen des Werts stellt ihn zurück. */
function rad(name, key, min, max, step, mitte, form) {
  const c = el('canvas', { role: 'slider', tabIndex: 0, 'aria-label': name, 'aria-valuemin': min, 'aria-valuemax': max }), wert = el('button', { 'aria-label': `${name} zurücksetzen`, onclick: () => stell(mitte) }); let roh = o[key];
  const male = () => {
    const d = Math.min(3, devicePixelRatio), w = c.clientWidth || 360, g = c.getContext('2d'), n = Math.round((max - min) / step), pos = (roh - min) / step; c.width = w * d; c.height = 40 * d; g.scale(d, d); g.lineWidth = 1.5;
    for (let i = 0; i <= n; i++) { const x = w / 2 + (i - pos) * 11; if (x < 0 || x > w) continue; const zero = Math.abs(min + i * step - mitte) < step / 2, big = zero || i % 4 === 0; g.globalAlpha = (1 - Math.abs(x - w / 2) / (w / 2)) * (big ? .9 : .45); g.strokeStyle = zero ? '#ffb52e' : '#f6f2e9'; g.beginPath(); g.moveTo(x, 40); g.lineTo(x, big ? 14 : 24); g.stroke(); }
    g.globalAlpha = 1; g.lineWidth = 2; g.strokeStyle = '#ff6b3d'; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, 40); g.stroke();
    wert.textContent = form(o[key]); wert.className = Math.abs(o[key] - mitte) < step / 2 ? '' : 'anders'; c.setAttribute('aria-valuenow', o[key]); c.setAttribute('aria-valuetext', form(o[key]));
  };
  const stell = (v) => { roh = Math.max(min, Math.min(max, v)); const s = +(min + Math.round((roh - min) / step) * step).toFixed(3); if (Math.abs(s - o[key]) > step / 2) setze({ [key]: s }); male(); };
  let x0 = null; c.onpointerdown = (e) => { x0 = e.clientX; roh = o[key]; c.setPointerCapture(e.pointerId); }; c.onpointermove = (e) => { if (x0 !== null) { const dx = e.clientX - x0; x0 = e.clientX; stell(roh - dx / 11 * step); } }; c.onpointerup = c.onpointercancel = () => { x0 = null; roh = o[key]; male(); };
  c.onkeydown = (e) => { const k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (k) { e.preventDefault(); stell(o[key] + k * step); } };
  setTimeout(male); return el('div', { className: 'rad' }, el('div', {}, name, wert), c);
}
const schalter = (name, key, off = false) => el('button', { className: 'schalter', textContent: name, role: 'switch', 'aria-checked': !off && o[key], disabled: off, onclick: (e) => { setze({ [key]: !o[key] }, reiter === 4); e.currentTarget?.setAttribute('aria-checked', o[key]); } });
const lichtFach = () => [...(blitz() ? [rad(blitz() === 2 ? 'LED-Blitz' : 'Blitz', 'flash', 0, 2, .1, 0, prozent)] : []), rad(S().digital ? 'Belichten (Blenden)' : 'Film belichten (Blenden)', 'ev', -4, 4, .25, 0, blenden), rad('Abzug heller', 'lift', -2, 3, .25, 0, blenden), schalter(S().digital ? 'Weißabgleich ganz ausgleichen' : 'Farbstich vom Labor ausgleichen', 'neutral')];
const laborFach = () => { const c = S().digital; return [rad(c ? 'Empfindlichkeit (Blenden)' : 'Push und Pull (länger oder kürzer entwickeln)', 'push', -1, 3, .5, 0, blenden), ...(!c || S().smear ? [rad(c ? 'Streifen bei Lampen' : 'Lichthof', 'halation', 0, 4, .1, 1, prozent)] : []), rad('Weiches Leuchten', 'bloom', 0, 4, .1, 1, prozent), rad(c ? 'Rauschen' : 'Korn', 'grain', .1, 4, .1, 1, prozent)]; };
const kachel = (on, off, go, ...kids) => el('button', { role: 'radio', 'aria-checked': on, disabled: off, onclick: go }, ...kids);
function abzug() {
  const chip = S().digital, groessen = el('div', { className: 'roller kacheln', role: 'radiogroup' }), mine = stand;
  raum.size(auftrag()).then((r) => { if (mine !== stand) return; pixel = r.lang * r.kurz; if (o.zoom > 1 && pixel * o.zoom ** 2 > MAX()) return setze({ zoom: 1 }, true);
    for (let z = 1; z < 5; z++) if (z === 1 || pixel * z * z <= MAX()) groessen.append(kachel(o.zoom === z, false, () => setze({ zoom: z }, true), el('strong', { textContent: `${Math.max(1, Math.round(pixel * z * z / 1e6))} MP` }), el('small', { textContent: `${(r.mm * 1000 / r.lang / z).toLocaleString('de', { maximumFractionDigits: 1 })} µm je Pixel` }))); }).catch(() => {});
  return [el('h3', { textContent: 'Abzuggröße' }), groessen, el('p', { className: 'hinweis', style: 'padding-top:0', textContent: chip ? '1× ist die echte Auflösung der Kamera, größer ist nur hochgerechnet.' : 'Größer löst das Korn feiner auf. Mehr Motivdetails gibt es nicht.' }),
    el('h3', { textContent: 'Rand' }), el('div', { className: 'roller kacheln', role: 'radiogroup' }, ...Object.entries({ NONE: 'Ohne', PAPER: 'Weiß', CARRIER: 'Schwarz', STRIP: 'Filmstreifen', INSTANT: 'Sofortbild' }).filter(([f]) => !chip || !/STRIP|CARRIER/.test(f)).map(([f, n]) => kachel(o.frame === f, o.tiff, () => setze({ frame: f }, true), rand(f), n))),
    ...(o.frame === 'STRIP' && !chip ? [schalter('Rand belichtet, Motiv läuft über die Löcher', 'exposed', o.tiff)] : []), schalter(chip ? 'Datum einblenden' : 'Datum einbelichten', 'date', o.tiff), schalter('16-Bit-TIFF statt PNG (ohne Rand und Datum)', 'tiff'), stufenRegal()];
}
/** Was unterwegs vom Licht zum Abzug entsteht: Tiefe, Blitz, Schichten, Korn. Antippen speichert die Stufe in der Größe des Abzugs. */
let stufenOffen = false;
function stufenRegal() {
  const alle = katalog.stages[S().digital ? 'digital' : S().mono ? 'mono' : 'color'];
  const gitter = el('div', { className: 'zwischen' }, ...alle.map((s) => { const c = el('canvas', { width: 3, height: 2 }); c.dataset.stufe = s[0]; return el('button', { onclick: () => stufenSichern([s]) }, c, el('strong', { textContent: s[1] }), el('small', { textContent: s[2] })); }));
  const auf = () => { stufenOffen = d.open; regal = d.open ? gitter : null; dreh(); };
  const d = el('details', { open: stufenOffen, ontoggle: auf }, el('summary', { textContent: 'Zwischenstufen: Tiefe, Blitz, Schichten' }), el('p', { className: 'hinweis', textContent: 'Antippen speichert die Stufe in der Größe des Abzugs. Alle liegen genau übereinander.' }), gitter,
    el('button', { className: 'gross', textContent: `Alle ${alle.length} sichern${phone ? ' (3000 Pixel breit)' : ''}`, onclick: () => stufenSichern(alle) }));
  return d;
}

// ---------- Entwickeln ----------
const bad = $('#bad'); bad.oncancel = (e) => e.preventDefault();
const badZeigt = (h, p, balken, ...knoepfe) => { bad.children[0].textContent = h; bad.children[1].textContent = p; bad.children[2].hidden = !balken; bad.children[3].replaceChildren(...knoepfe); if (!bad.open) bad.showModal(); };
/** Lässt nur eine große Arbeit gleichzeitig zu, hält das Display wach und bietet am Ende die Dateien an. [arbeit] liefert { dateien, h, p } oder null nach Abbruch. */
async function imBad(titel, was, arbeit) {
  if (!info || sperre) return; sperre = true; let weiter = true, wach; const start = performance.now(), balken = bad.children[2]; balken.value = 0;
  const ende = () => { bad.close(); sperre = false; busy(false); neu(); }, sek = () => Math.round((performance.now() - start) / 1000);
  badZeigt(titel, was, true, el('button', { className: 'gross leise', textContent: 'Abbrechen', onclick: () => { weiter = false; } }));
  try {
    while (dreht) await pause(20); busy(true); try { wach = await navigator.wakeLock?.request('screen'); } catch { /* Dann eben ohne. */ }
    const step = (p) => { balken.value = p; bad.children[1].textContent = `${Math.round(p * 100)} %  ·  ${sek()} s`; };
    const r = await zaeh(() => arbeit(() => weiter, step)); if (!r) return ende();
    const { dateien } = r, teilbar = phone && navigator.canShare?.({ files: dateien });
    const laden = async () => { for (const d of dateien) { const a = el('a', { href: URL.createObjectURL(d), download: d.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); await pause(250); } };
    badZeigt(r.h, `${r.p}, ${Math.round(dateien.reduce((n, d) => n + d.size, 0) / 1e6)} MB, ${sek()} s.` + (teilbar ? ' Im Menü „Bild sichern“ legt sie in deine Fotos.' : ''), false,
      el('button', { className: 'gross', textContent: teilbar ? 'Sichern' : 'Laden', onclick: async () => { if (!teilbar) return laden(); try { await navigator.share({ files: dateien }); } catch (e) { if (e.name !== 'AbortError') laden(); } } }), el('button', { className: 'gross leise', textContent: 'Fertig', onclick: ende }));
  } catch (e) { badZeigt('Das hat nicht geklappt', `${e.message} Wähle notfalls einen kleineren Abzug.`, false, el('button', { className: 'gross leise', textContent: 'Schließen', onclick: ende })); } finally { wach?.release(); busy(false); }
}
const dateiname = (art, stufe = '') => `Silberkorn ${S().name.replace(/[\/:]/g, '-')} ${new Date().toLocaleString('sv').replace(/[: ]/g, '-')}${stufe && ` ${stufe}`}.${art}`;
$('#entwickeln').onclick = () => imBad(`${S().name} liegt im Bad`, 'Jeder Kristall wird gerechnet. Lass die Seite so lange offen.', async (weiter, step) => {
  if (blitz() && o.flash > 0) await raum.distances(); const text = auftrag();
  const r = o.tiff ? await raum.size(text).then(async (q) => ({ blob: await raum.tiff(text, q.lang * q.kurz * o.zoom ** 2 * 6, weiter, step), ...(info.w < info.h ? { w: q.kurz * o.zoom, h: q.lang * o.zoom } : { w: q.lang * o.zoom, h: q.kurz * o.zoom }) })) : await raum.print(text, 1, true, true, weiter, step);
  if (!r?.blob) return null; zuletzt = [o.stock, ...zuletzt.filter((i) => i !== o.stock)].slice(0, 12); keep('zuletzt', zuletzt);
  return { dateien: [new File([r.blob], dateiname(o.tiff ? 'tif' : 'png'), { type: r.blob.type })], h: 'Der Abzug ist fertig', p: `${r.w} × ${r.h} Pixel, unkomprimiert` };
});
/** Eine Stufe wie ein Abzug unkomprimiert, alle zusammen verlustfrei gepackt: sonst wären es über ein Gigabyte. */
const stufenSichern = (liste) => imBad(liste.length > 1 ? 'Alle Zwischenstufen' : liste[0][1], 'Lass die Seite so lange offen.', async (weiter, step) => {
  await raum.distances(); const viele = liste.length > 1, text = auftrag(viele ? ohne() : o, true), dateien = []; let r;
  for (const [i, s] of liste.entries()) {
    r = await raum.print(text, viele && phone ? shrink(3050) : 1, true, !viele, weiter, (p) => step((i + p) / liste.length), s[0], raum.team.slice(0, phone ? 1 : 2)); if (!r) return null;
    if (viele) { const c = el('canvas'); put(c, r); r.data = null; r.blob = await new Promise((y) => c.toBlob(y, 'image/png')); c.width = c.height = 0; if (!r.blob) throw new Error('Der Speicher reicht nicht für alle Stufen.'); }
    dateien.push(new File([r.blob], dateiname('png', s[3]), { type: 'image/png' }));
  }
  return { dateien, h: viele ? `${liste.length} Zwischenstufen sind fertig` : `${liste[0][1]} ist fertig`, p: `${r.w} × ${r.h} Pixel` };
});

// ---------- Anfang ----------
const waehl = (i) => { i.value = ''; i.click(); }, knips = () => kamera((f) => oeffnen(f), () => waehl($('#iphone')));
$('#holen').onclick = $('#anderes').onclick = () => waehl($('#datei')); $('#knipsen').onclick = $('#nochmal').onclick = knips;
for (const i of ['#datei', '#iphone']) $(i).onchange = (e) => oeffnen(e.target.files[0]);
addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => { e.preventDefault(); if (!sperre) oeffnen(e.dataTransfer.files[0]); });
addEventListener('resize', () => { if (info && (reiter === 2 || reiter === 3)) fachZeigen(); });
try {
  raum = new Dunkelkammer(1); katalog = await raum.katalog(); for (const id in katalog.stocks) katalog.stocks[id].id = id;
  if (!katalog.stocks[o.stock]) o.stock = NEU.stock; o.body = B().id; geladen();
  for (const id of ['cs800t', 'portra400', 'velvia', 'trix', 'ixus400', 'iphone3g']) if (katalog.stocks[id]) $('#reihe').append(patrone(katalog.stocks[id]));
  const alt = await db('readonly', (s) => s.get('letztes')); if (alt && !info && !stand) { if (abgestuerzt) $('#start p').textContent = 'Das letzte Bild hat dem iPhone zu viel Speicher genommen. Silberkorn rechnet jetzt sparsamer.'; await oeffnen(alt, 'wieder'); }
} catch (e) { $('#start p').textContent = /memory/i.test(e.message) ? 'Zu wenig freier Speicher. Schließe andere Tabs und lade die Seite neu.' : `Dieser Browser kann den Filmkern nicht starten. Silberkorn braucht iOS 18.2 oder neuer (${e.message}).`; $('.paar').hidden = true; geladen(); }
if ('serviceWorker' in navigator && !/[?&]frisch/.test(location.search)) navigator.serviceWorker.register('sw.js').catch(() => {});
