// Lupe: vom ganzen Foto stufenlos bis ins Korn, als letzte Stufe die einzelnen Kristalle.
const FARBEN = ['#d8452e', '#58ad4e', '#3f6fd8'], NAMEN = ['Rot', 'Grün', 'Blau'], pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Kommt erst zurück, wenn die Lupe zu ist. [ohneRand]: liefert die Vorschau ohne Filmrand, wenn die gezeigte einen hat. */
export function lupe(raum, text, foto, film, u, v, ohneRand) {
  return new Promise(async (ende) => {
    const d = document.querySelector('#lupe'), c = d.querySelector('canvas'), g = c.getContext('2d'), sag = (t) => { d.querySelector('p').textContent = t; }, stufen = d.querySelector('.stufen'), schichten = d.querySelector('.schichten');
    let basis = foto, maas, k = 0, flicken = null, offen = true, zug = 0, kristalle = null, dreh = .5, kipp = .95, nah = 1, an = [true, true, true], latent = false, rechnet = Promise.resolve();
    d.showModal(); sag('Negativ wird unter die Lupe gelegt'); stufen.replaceChildren(); schichten.replaceChildren(); g.clearRect(0, 0, c.width, c.height);
    const dpr = Math.min(2, devicePixelRatio), W = () => c.width, H = () => c.height; const groesse = () => { c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr; }; groesse();
    const zu = async () => { offen = false; zug++; removeEventListener('resize', neu); d.close(); await rechnet; ende(); }; d.oncancel = (e) => { e.preventDefault(); zu(); };
    const neu = () => { groesse(); k = Math.max(k, fit()); male(); hol(); };
    const fit = () => Math.min(W() / maas.w, H() / maas.h);
    const grenze = () => { k = Math.max(fit(), Math.min(12, k)); const a = W() / 2 / k / maas.w, b = H() / 2 / k / maas.h; u = a >= .5 ? .5 : Math.max(a, Math.min(1 - a, u)); v = b >= .5 ? .5 : Math.max(b, Math.min(1 - b, v)); };
    function male() {
      if (kristalle) return maleKristalle(); g.fillStyle = '#080706'; g.fillRect(0, 0, W(), H()); grenze(); const x = W() / 2 - u * maas.w * k, y = H() / 2 - v * maas.h * k; g.imageSmoothingEnabled = true; g.drawImage(basis, x, y, maas.w * k, maas.h * k);
      if (flicken) { g.imageSmoothingEnabled = k / flicken.z < 1; g.drawImage(flicken.c, x + flicken.x / flicken.z * k, y + flicken.y / flicken.z * k, flicken.c.width / flicken.z * k, flicken.c.height / flicken.z * k); }
      [...stufen.children].forEach((b) => b.k && b.setAttribute('aria-selected', Math.abs(k / b.k() - 1) < .06));
    }
    /** Rechnet den Ausschnitt mit echtem Korn nach, sobald die Finger ruhen. */
    async function hol() {
      const mein = ++zug; if (kristalle || k <= fit() * 1.05) { sag(kristalle ? '' : 'Doppelt tippen, wo du ins Korn schauen willst'); return; }
      sag(film.digital ? 'Sensor wird ausgelesen' : 'Korn wird berechnet'); await pause(260); await rechnet; if (mein !== zug) return;
      const z = k >= 3 ? 4 : k >= 1.5 ? 2 : 1, bw = maas.w * z, bh = maas.h * z, x = Math.max(0, Math.floor(u * bw - W() / 2 / k * z)), y = Math.max(0, Math.floor(v * bh - H() / 2 / k * z)), w = Math.min(bw - x, Math.ceil(W() / k * z) + 1), h = Math.min(bh - y, Math.ceil(H() / k * z) + 1);
      // Verkleinert gezeigt wären das zu viele Pixel für einen Wimpernschlag, dann reicht die Vorschau.
      if (w * h > 7e6) { sag('Näher heran zeigt das Korn'); return; }
      rechnet = raum.patch(text, z, x, y, w, h, () => mein === zug).then((r) => { if (!r || mein !== zug) return; const q = document.createElement('canvas'); q.width = w; q.height = h; q.getContext('2d').putImageData(new ImageData(r.data, w, h), 0, 0); flicken = { c: q, x, y, z }; male(); sag(`1 cm hier sind ${(maas.micron / k * dpr * 38).toLocaleString('de', { maximumFractionDigits: 0 })} µm auf dem ${film.digital ? 'Sensor' : 'Film'}`); }).catch((e) => { if (offen && mein === zug) sag(e.message); });
    }
    function maleKristalle() {
      const { side, list } = kristalle, w = W(), h = H(), q = Math.min(w, h) / side * .62 * nah, cs = Math.cos(dreh), sn = Math.sin(dreh), ct = Math.cos(kipp), st = Math.sin(kipp); g.fillStyle = '#080706'; g.fillRect(0, 0, w, h);
      for (const [x0, y0, z, r0, l, da] of list) {
        if (!an[l] || !da && !latent) continue; const x = x0 - side / 2, y = y0 - side / 2, sx = w / 2 + (x * cs - y * sn) * q, sy = h / 2 + ((x * sn + y * cs) * st + (z - 6.5) * ct) * q, r = r0 * q; if (sx < -r || sx > w + r || sy < -r || sy > h + r) continue;
        const f = 1 - z / 26, m = film.mono ? [216, 210, 200] : [[216, 69, 46], [88, 173, 78], [63, 111, 216]][l]; g.fillStyle = da ? `rgb(${m.map((n) => n * f | 0).join()})` : `rgba(${m.join()},.19)`; g.beginPath(); g.ellipse(sx, sy, r, r * (.3 + .7 * st), 0, 0, 7); g.fill();
      }
      g.fillStyle = '#f6f2e9'; const y = h - 74 * dpr; g.fillRect(16 * dpr, y, 5 * q, 2 * dpr); g.font = `${13 * dpr}px Barlow`; g.fillText('5 Tausendstel Millimeter', 16 * dpr, y - 6 * dpr);
    }
    async function kristallStufe(e) {
      zug++; await rechnet; sag('Kristalle werden gezählt'); try { kristalle = await raum.crystals(text, u, v); } catch (x) { return sag(x.message); } if (!offen) return; nah = 1; const da = kristalle.list.filter((q) => q[5]).length, n = (i) => i.toLocaleString('de');
      male(); sag(film.digital ? `Jede Säule ist eine Fotodiode, so voll wie das Licht hell war (${n(da)} von ${n(kristalle.list.length)} Paketen Elektronen). Ziehen dreht.` : `${n(da)} von ${n(kristalle.list.length)} Kristallen haben hier Licht gefangen. Ziehen dreht, zwei Finger vergrößern.`);
      const b = (t, farbe, get, set) => { const q = document.createElement('button'); q.textContent = t; q.style.setProperty('--c', farbe); q.setAttribute('role', 'switch'); q.setAttribute('aria-checked', get()); q.onclick = () => { set(!get()); q.setAttribute('aria-checked', get()); male(); }; return q; };
      schichten.replaceChildren(...(film.mono ? [] : [2, 1, 0].map((i) => b(NAMEN[i], FARBEN[i], () => an[i], (x) => { an[i] = x; }))), b(film.digital ? 'Leerer Platz' : 'Unbelichtete', '#968e81', () => latent, (x) => { latent = x; })); [...stufen.children].forEach((s) => s.setAttribute('aria-selected', s === e.target));
    }
    const zeiger = new Map(); let letzter = 0, weg = 0;
    c.onpointerdown = (e) => { zeiger.set(e.pointerId, e); c.setPointerCapture(e.pointerId); weg = 0; zug++; };
    c.onpointermove = (e) => {
      const alt = zeiger.get(e.pointerId); if (!alt || !maas) return; const p = [...zeiger.values()], dx = (e.clientX - alt.clientX) * dpr, dy = (e.clientY - alt.clientY) * dpr; weg += Math.abs(dx) + Math.abs(dy);
      if (p.length === 2) { const o = p.find((q) => q.pointerId !== e.pointerId), f = Math.hypot(e.clientX - o.clientX, e.clientY - o.clientY) / Math.max(1, Math.hypot(alt.clientX - o.clientX, alt.clientY - o.clientY)); if (kristalle) nah = Math.max(.6, Math.min(12, nah * f)); else um((e.clientX + o.clientX) / 2 * dpr, (e.clientY + o.clientY) / 2 * dpr, f); }
      if (p.length === 1 && kristalle) { dreh -= dx / W() * 3; kipp = Math.max(.15, Math.min(1.57, kipp + dy / H() * 2)); } else if (!kristalle) { u -= dx / p.length / k / maas.w; v -= dy / p.length / k / maas.h; }
      zeiger.set(e.pointerId, e); male();
    };
    /** Vergrößert um [f], der Punkt (x, y) bleibt unter dem Finger. */
    const um = (x, y, f) => { const alt = k; k = Math.max(fit(), Math.min(12, k * f)); u += (x - W() / 2) * (1 / alt - 1 / k) / maas.w; v += (y - H() / 2) * (1 / alt - 1 / k) / maas.h; };
    c.onpointerup = c.onpointercancel = (e) => { zeiger.delete(e.pointerId); if (!maas || zeiger.size) return; const t = performance.now(); if (weg < 12 && !kristalle) { if (t - letzter < 320) { um(e.clientX * dpr, e.clientY * dpr, k < 1.9 ? Math.max(2 / k, 1.01) : fit() / k); male(); letzter = 0; } else letzter = t; } if (!kristalle) hol(); };
    c.onwheel = (e) => { e.preventDefault(); if (!maas) return; if (kristalle) nah = Math.max(.6, Math.min(12, nah * Math.exp(-e.deltaY / 300))); else { um(e.clientX * dpr, e.clientY * dpr, Math.exp(-e.deltaY / 300)); hol(); } male(); };
    const knopf = (t, go, ziel) => { const b = document.createElement('button'); b.textContent = t; b.onclick = go; b.k = ziel; stufen.append(b); };
    const auf = (ziel) => () => { kristalle = null; schichten.replaceChildren(); k = ziel(); male(); hol(); };
    knopf('✕', zu); stufen.lastChild.setAttribute('aria-label', 'Lupe schließen');
    try {
      if (ohneRand) { const r = await ohneRand(); basis = document.createElement('canvas'); basis.width = r.w; basis.height = r.h; basis.getContext('2d').putImageData(new ImageData(r.data, r.w, r.h), 0, 0); }
      maas = await raum.measure(text); if (!offen) return; k = fit(); knopf('Ganz', auf(fit), fit); for (const s of [1, 2, 4, 8]) knopf(s + '×', auf(() => s), () => s); knopf(film.digital ? 'Elektronen' : 'Kristalle', kristallStufe); addEventListener('resize', neu); male(); hol();
    } catch (e) { sag(e.message); }
  });
}
