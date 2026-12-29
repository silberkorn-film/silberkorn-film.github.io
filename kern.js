// Verteilt die Arbeit auf mehrere Worker. Alle rechnen am selben Bild, jeder an anderen Bändern, das Ergebnis ist Bit für Bit wie von einem.

/** Jede große Datei kommt nur einmal aus dem Netz, als Blob teilen sie sich alle Worker. Nach einem Fehler darf der nächste Versuch neu laden. */
const geholt = {}, datei = (name) => geholt[name] ??= fetch(new URL('./daten/' + name, import.meta.url)).then((r) => { if (!r.ok) throw new Error(`Die Filmdaten ließen sich nicht laden (${r.status}).`); return r.blob(); }).catch((e) => { delete geholt[name]; throw e; });

class Worker1 {
  constructor() { this.wait = new Map(); this.n = 0; this.busy = 0; this.start(); }
  start() {
    this.w = new Worker(new URL('./werker.js', import.meta.url), { type: 'module' });
    this.w.onmessage = ({ data: m }) => { const j = this.wait.get(m.id); if (!j) return; if ('teil' in m) return j.part?.(m.teil); this.wait.delete(m.id); this.busy--; m.fehler !== undefined ? j.no(new Error(m.fehler)) : j.yes(m.wert); };
    this.w.onerror = (e) => { for (const j of this.wait.values()) j.no(new Error(e.message || 'Der Browser hat die Dunkelkammer beendet.')); this.wait.clear(); this.busy = 0; };
    const w = this.w; Promise.all([datei('films.bin'), datei('nikon.txt')]).then((args) => w.postMessage({ name: 'daten', args }), (e) => w.onerror(e));
  }
  call(name, args = [], part, move = []) { const id = ++this.n; this.busy++; return new Promise((yes, no) => { this.wait.set(id, { yes, no, part }); this.w.postMessage({ id, name, args }, move); }); }
  stop() { this.w.terminate(); for (const j of this.wait.values()) j.no(new Error('abgebrochen')); this.wait.clear(); this.busy = 0; }
}

export class Dunkelkammer {
  constructor(count) { this.team = Array.from({ length: count }, () => new Worker1()); }
  all(name, ...args) { return Promise.all(this.team.map((w) => w.call(name, args))); }
  katalog() { return this.team[0].call('katalog'); }

  /** Öffnet NEF und DNG direkt vom Sensor, alles andere so, wie der Browser es zeigt. */
  async open(file, edge) {
    this.source = [file, edge]; this.depth = null; this.deep = null;
    const exif = await readExif(file);
    if (/\.(nef|dng)$/i.test(file.name || '')) try { const [r] = await this.all('negativ', file, edge); return { ...exif, ...r, raw: true }; } catch (e) { if (/abgebrochen/.test(e.message)) throw e; this.why = e.message; }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url;
      try { await img.decode(); } catch { throw new Error(this.why || 'Dieses Bildformat kann der Browser nicht lesen.'); }
      const k = Math.min(1, edge ? edge / Math.max(img.naturalWidth, img.naturalHeight) : 1), w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k), T = 1024;
      const c = document.createElement('canvas'); c.width = Math.min(T, w); c.height = Math.min(T, h);
      let g = c.getContext('2d', { willReadFrequently: true, colorSpace: 'display-p3' }); const wide = g.getContextAttributes?.().colorSpace === 'display-p3';
      g.imageSmoothingQuality = 'high'; await this.all('bild', w, h);
      for (let y = 0; y < h; y += T) for (let x = 0; x < w; x += T) {
        const tw = Math.min(T, w - x), th = Math.min(T, h - y); g.clearRect(0, 0, T, T); g.drawImage(img, -x, -y, w, h);
        await this.all('kachel', g.getImageData(0, 0, tw, th).data, x, y, tw);
      }
      c.width = c.height = 0; const [r] = await this.all('fertig', wide, exif.focal35 || 0, exif.aperture || 0, exif.ev ?? NaN); await this.portrait(file).catch(() => {}); return { ...exif, ...r, raw: false };
    } finally { URL.revokeObjectURL(url); }
  }

  /** Porträtfotos tragen Entfernungen, die das Handy gemessen hat. Sie gelten statt der geschätzten. */
  async portrait(file) {
    const d = await this.team[0].call('portraet', [file]); if (!d) return; const url = URL.createObjectURL(new Blob([d]));
    try { const i = new Image(); i.src = url; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
      await this.team[0].call('gemessen', [g.getImageData(0, 0, c.width, c.height).data, c.width, c.height]); c.width = c.height = 0; } finally { URL.revokeObjectURL(url); }
  }
  /** Der Blitz braucht die Entfernungen im Foto: ein Worker schätzt sie einmal, alle bekommen sie. */
  distances() { return this.deep ??= Promise.all([datei('tiefe.bin'), datei('../schnell.wasm')]).then((d) => this.team[0].call('tiefe', d)).then((d) => Promise.all(this.team.slice(1).map((w) => w.call('setzeTiefe', [d])))); }

  /** Wer fertig ist, holt sich das nächste Band. Falsch, wenn [alive] zwischendurch nein sagt. */
  async bands(name, args, part, alive, team = this.team) {
    let next = 0, end = false;
    await Promise.all(team.map(async (w) => { while (!end && alive()) if (!(await w.call(name, [...args, next++, 1e6], part)).mehr) end = true; })); return alive();
  }
  /** Ganzes Bild mit allen Workern, oder die Zwischenstufe [stufe]. Ohne [png] kommt { w, h, data } als RGBA, sonst { w, h, blob }. Null nach Abbruch. */
  async print(text, shrink, grains, png, alive = () => true, progress = () => {}, stufe = null, team = this.team) {
    const first = this.team[0], laid = []; let done = 0; const { zeilen } = await first.call('papier', [text, shrink, !!stufe]);
    // Jedes Band kommt gleich aufs Papier, sonst läge das ganze Bild zweimal im Speicher.
    if (!await this.bands(stufe ? 'stufe' : 'entwickle', [text, shrink, stufe ?? grains], (t) => { laid.push(first.call('lege', [t.d, t.x, t.y, t.w, t.h], null, [t.d.buffer])); progress(Math.min(1, (done += t.h) / zeilen)); }, alive, team)) { await Promise.all(laid); return null; }
    await Promise.all(laid); const parts = []; const r = await first.call('schluss', [png], (d) => parts.push(png ? new Blob([d]) : d));
    return png ? { ...r, blob: new Blob(parts, { type: 'image/png' }) } : { ...r, data: new Uint8ClampedArray(parts[0].buffer) };
  }
  /** Kleines Bild auf einem einzelnen Worker, fürs Filmregal. */
  async small(w, text, shrink) {
    const strips = []; await w.call('papier', [text, shrink]); await w.call('entwickle', [text, shrink, false, 0, 1], (t) => strips.push(t));
    for (const t of strips) await w.call('lege', [t.d, t.x, t.y, t.w, t.h], null, [t.d.buffer]);
    let data; const r = await w.call('schluss', [false], (d) => { data = d; }); return { ...r, data: new Uint8ClampedArray(data.buffer) };
  }
  /** [bytes]: erwartete Größe, nur für den Fortschritt. */
  async tiff(text, bytes, alive, progress) {
    const parts = new Map(); let n = 0;
    if (!await this.bands('entwickle16', [text], ({ at, d }) => { if (!parts.has(at)) parts.set(at, new Blob([d])); progress(Math.min(1, (n += d.length) / bytes)); }, alive)) return null;
    return new Blob([...parts.keys()].sort((a, b) => a - b).map((k) => parts.get(k)), { type: 'image/tiff' });
  }
  /** Ausschnitt für die Lupe, in Streifen auf alle verteilt. Null nach Abbruch. */
  async patch(text, zoom, x, y, w, h, alive = () => true) {
    const data = new Uint8ClampedArray(w * h * 4), S = 96; let next = 0;
    await Promise.all(this.team.map(async (t) => { while (next < h && alive()) { const a = next, n = Math.min(S, h - a); next += n; await t.call('stueck', [text, zoom, x, y + a, w, n], (d) => data.set(d, a * w * 4)); } }));
    return alive() ? { w, h, data } : null;
  }
  crystals(...a) { return this.team[0].call('kristalle', a); }
  size(text) { return this.team[0].call('abzug', [text]); }
  stop() { for (const w of this.team) w.stop(); }
  measure(text) { return this.team[0].call('masse', [text]); }
}

/** Kamera, Zeit, Brennweite, Blende und Helligkeit aus den Aufnahmedaten. Sucht nur den EXIF-Block, egal in welcher Dateiart. */
export async function readExif(file) {
  const out = {}; try {
    const b = new Uint8Array(await file.slice(0, 1 << 20).arrayBuffer()), v = new DataView(b.buffer); let t = -1;
    if ((b[0] === 0x49 && b[1] === 0x49) || (b[0] === 0x4d && b[1] === 0x4d)) t = 0;
    else for (let i = 0; i < b.length - 14; i++) if (b[i] === 0x45 && b[i + 1] === 0x78 && b[i + 2] === 0x69 && b[i + 3] === 0x66 && !b[i + 4] && !b[i + 5] && (b[i + 6] === 0x49 || b[i + 6] === 0x4d)) { t = i + 6; break; }
    if (t < 0) return out;
    const le = b[t] === 0x49, u16 = (o) => v.getUint16(t + o, le), u32 = (o) => v.getUint32(t + o, le), tags = {};
    const dir = (o) => { for (let i = 0, n = u16(o); i < n; i++) { const e = o + 2 + 12 * i, tag = u16(e), type = u16(e + 2), c = u32(e + 4);
      if (type === 2) { const p = c > 4 ? u32(e + 8) : e + 8; tags[tag] ??= new TextDecoder().decode(b.subarray(t + p, t + p + c)).replace(/\0.*$/s, '').trim(); }
      else if (type === 3) tags[tag] ??= u16(e + 8); else if (type === 4) tags[tag] ??= u32(e + 8); else if (type === 5) { const p = u32(e + 8); tags[tag] ??= u32(p) / u32(p + 4); } } };
    dir(u32(4)); if (tags[0x8769]) dir(tags[0x8769]);
    if (tags[0x110]) out.camera = tags[0x110]; const d = tags[0x9003] || tags[0x132]; if (/^\d{4}:\d\d:\d\d \d\d:\d\d:\d\d/.test(d || '')) out.captured = d.slice(0, 10).replaceAll(':', '-') + 'T' + d.slice(11, 19);
    if (tags[0xa405] > 0) out.focal35 = tags[0xa405]; if (tags[0x829d] > 0) out.aperture = tags[0x829d];
    if (out.aperture && tags[0x829a] > 0 && tags[0x8827] > 0) out.ev = Math.log2(out.aperture ** 2 / tags[0x829a] * 100 / tags[0x8827]);
  } catch { /* Ohne Aufnahmedaten geht es auch. */ } return out;
}
