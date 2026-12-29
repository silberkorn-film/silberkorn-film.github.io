// Ein Worker = eine eigene Dunkelkammer. Aufträge kommen als { id, name, args }, Antwort { id, wert }, dazwischen beliebig viele { id, teil }.
let kern;

/** Die Seite lädt jede Datei einmal und reicht sie allen Workern, siehe datei() in kern.js. */
const load = async (blob) => new Uint8Array(await blob.arrayBuffer());
let los; const daten = new Promise((r) => los = r), start = (async () => {
  kern = await import('./kern/kern.mjs');
  const fonts = [['arimo', '400 700'], ['vt323', '400'], ['pressstart', '400']].map(([n, weight]) => new FontFace(n, `url(${new URL(`./schrift/${n}.ttf`, import.meta.url)})`, { weight }).load().then((f) => self.fonts.add(f)));
  const [films, nikon] = await Promise.all([daten.then((d) => load(d[0])), daten.then((d) => load(d[1])), ...fonts]);
  kern.provide('/films.bin', films); kern.provide('/nikon.txt', nikon);
})();
const send = (id, teil, buffers) => postMessage({ id, teil }, buffers);
const jobs = {
  karten: (_, edge) => kern.maps(edge),
  katalog: () => kern.catalog(),
  negativ: async (_, blob, edge) => kern.openRaw(new Uint8Array(await blob.arrayBuffer()), edge),
  bild: (_, w, h) => kern.openPicture(w, h),
  kachel: (_, data, x, y, w) => kern.tile(data, x, y, w),
  fertig: (_, ...a) => kern.pictureDone(...a),
  async tiefe(_, netz, schnell) { if (schnell) kern.quick(await load(schnell)); kern.provide('/tiefe.bin', await load(netz)); return kern.depth(() => {}); },
  setzeTiefe: (_, d) => kern.setDepth(d),
  entwickle: (id, ...a) => kern.develop(...a, (x, y, w, h, d) => send(id, { x, y, w, h, d }, [d.buffer])),
  stufe: (id, ...a) => kern.stage(...a, (x, y, w, h, d) => send(id, { x, y, w, h, d }, [d.buffer])),
  async portraet(_, blob) { return kern.portrait(new Uint8Array(await blob.arrayBuffer())); },
  gemessen: (_, ...a) => kern.measured(...a),
  entwickle16: (id, ...a) => kern.develop16(...a, (at, d) => send(id, { at, d }, [d.buffer])),
  papier: (_, text, shrink, keep = false) => kern.paper(text, shrink, keep),
  lege: (_, d, x, y, w, h) => kern.lay(d, x, y, w, h),
  schluss: (id, png) => kern.finish(png, (d) => send(id, d, [d.buffer])),
  stueck: (id, ...a) => kern.patch(...a, (d) => send(id, d, [d.buffer])),
  kristalle: (_, ...a) => kern.crystals(...a),
  masse: (_, ...a) => kern.measure(...a),
  abzug: (_, ...a) => kern.printed(...a),
};
onmessage = async ({ data: { id, name, args } }) => {
  if (name === 'daten') return los(args);
  try {
    await start; let wert = await jobs[name](id, ...args);
    if (typeof wert === 'string') { wert = JSON.parse(wert); if (wert.fehler) throw new Error(wert.fehler); }
    postMessage({ id, wert });
  } catch (e) { postMessage({ id, fehler: e.message || String(e) }); }
};
