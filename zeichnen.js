// Alle Zeichnungen: Patronen, Kameras, Ränder. Farben und Formen wie in der Android-App.
const tins = { cs800t: '17181C E8392B', cs400d: '17181C F08A24', cs50d: '17181C 3FA7D6', csbwxx: '17181C E9E5DA', v500t: '243A5E F2B705', v200t: '2F4B74 F2B705', v250d: '7A2E1F F2B705', v50d: '8A6B1D F7E3A1', verita: '3B5C4A F2B705', portra160: '6C5B9E F4C430', portra400: '514187 F4C430', portra800: '372B63 F4C430', ektar: 'C5341F F4C430', gold: 'F0A500 C5341F', ultramax: 'F4C430 1F4E9C', colorplus: 'F4C430 C5341F', proimage: 'E4B21B 2C7A5B', velvia: '2F7A3E D9293A', velvia100: '2F7A3E E0703A', provia: '2F7A3E 3B7DD8', astia: '2F7A3E E7A6B8', e100: '1E5AA8 F4C430', e100vs: '1E5AA8 E0453A', k64: 'F4C430 B3261E', k25: 'F4C430 7A1C16', trix: 'F4C430 2E2E2E', hp5: 'E9E5DA 1F7A4C', fp4: 'E9E5DA 2563A8', panf: 'E9E5DA B98A2E', neon: '2A1245 FF3DB0', blau: '0E1D42 46B4FF', redscale: '7A1408 FF8A2B', purple: '5A2A86 D9B8FF', turquoise: '0F6F78 8CF0E6', metropolis: '4A4F55 C8CDD2', aero: 'B3123F FFB3C7', phoenix: 'D8431F FFC62E' };
const tin = (s) => (tins[s.id] || (s.group === 'Sofortbild' ? `EDEAE2 ${s.mono ? '35363A' : '3BA3D0'}` : s.mono && s.name.startsWith('Kodak') ? 'F4C430 35363A' : s.mono ? '35363A E9E5DA' : s.name.startsWith('Fuji') ? '237A4B E9F3EA' : s.group === 'Dia Kodak' ? '1E5AA8 F4C430' : s.name.startsWith('Kodak') ? 'F4C430 B3261E' : s.name.startsWith('Agfa') ? 'D8431F F2F2F2' : '5B4A3A F0C987')).split(' ').map((c) => '#' + c);
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.className = 'zeichen'; return [c, c.getContext('2d')]; };

export function patrone(s) {
  if (s.digital) return geraet(s);
  const w = 172, h = 200, [c, g] = sheet(w, h), [base, stripe] = tin(s), body = w * .7;
  const box = (f, x, y, bw, bh, r = 0) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, bw, bh, r); g.fill(); };
  const metal = (y) => { const m = g.createLinearGradient(0, y, 0, y + h * .1); m.addColorStop(0, '#8D8B86'); m.addColorStop(.5, '#D9D6CE'); m.addColorStop(1, '#77756F'); return m; };
  box('#3A2A20', body * .9, h * .2, w - body * .9, h * .66);
  for (let i = 0; i < 3; i++) for (const y of [.235, .79]) box('#0B0A09', body + w * .03 + i * w * .09, h * y, w * .045, w * .05, 1);
  box('#111', body * .36, 0, body * .28, h * .1, 3); box(metal(h * .08), 0, h * .08, body, h * .1, 3); box(metal(h * .88), 0, h * .88, body, h * .1, 3);
  box(base, w * .02, h * .17, body - w * .04, h * .72); box(stripe, w * .02, h * .62, body - w * .04, h * .14);
  const r = g.createLinearGradient(0, 0, body, 0); r.addColorStop(0, '#0009'); r.addColorStop(.22, '#fff4'); r.addColorStop(.45, '#0000'); r.addColorStop(1, '#000000a0'); box(r, w * .02, h * .17, body - w * .04, h * .72); return c;
}
function geraet(s) {
  const w = 172, h = 200, [c, g] = sheet(w, h);
  const box = (f, x, y, bw, bh, r) => { g.fillStyle = f; g.beginPath(); g.roundRect(w * x, h * y, w * bw, h * bh, w * r); g.fill(); };
  const dot = (f, x, y, r) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const lens = (x, y, r) => { x *= w; y *= h; r *= w; dot('#8D8B86', x, y, r); dot('#0B0A0C', x, y, r * .8); dot('#2B3A66', x, y, r * .5); dot('#fffc', x - r * .25, y - r * .25, r * .13); };
  const phones = s.group === 'Digital: Handys';
  if (s.id === 'gameboy') { box('#BDB9AE', .18, .04, .64, .92, .07); box('#55525F', .25, .11, .5, .38, .04); box('#8B9A3B', .32, .16, .36, .27, .01); box('#26252B', .27, .62, .18, .06, .01); box('#26252B', .33, .57, .06, .16, .01); dot('#9B2355', w * .68, h * .62, w * .05); dot('#9B2355', w * .58, h * .68, w * .05); }
  else if (phones || s.group === 'Digital: iPhones') { box('#9A9892', .24, .03, .52, .94, .11); box(phones ? '#5C626B' : '#1C1C20', .265, .05, .47, .9, .09); lens(.38, .16, .075); if (s.flash > 0) dot('#FFF3C4', w * .53, h * .16, w * .025); }
  else if (s.group.endsWith('Klassiker')) { box('#232326', .02, .26, .96, .58, .08); box('#232326', .32, .13, .36, .22, .06); box('#3A3A3F', .04, .3, .18, .5, .05); dot('#B3261E', w * .86, h * .36, w * .025); lens(.52, .57, .26); }
  else { box(s.id === 'quicktake' || s.id === 'mavica' ? '#6E7075' : '#B9BBC0', .02, .24, .96, .56, .09); box('#0003', .02, .62, .96, .18, .09); box('#FFF3C4', .12, .31, .2, .09, .02); box('#17171A', .4, .31, .13, .08, .02); lens(.63, .54, .2); }
  return c;
}
export function gehaeuse(b, on) {
  const w = 136, h = 96, [c, g] = sheet(w, h), square = b.aspect >= .9 && b.aspect <= 1.3; g.strokeStyle = g.fillStyle = on ? '#ff6b3d' : '#ddd5c8'; g.lineWidth = 5;
  const line = (x, y, bw, bh, r) => { g.beginPath(); g.roundRect(x, y, bw, bh, r); g.stroke(); };
  if (b.id === 'none') { line(w * .2, h * .22, w * .6, h * .56, 10); g.beginPath(); g.moveTo(w * .2, h * .78); g.lineTo(w * .8, h * .22); g.stroke(); return c; }
  const bw = w * (b.aspect > 2 ? .92 : square ? .62 : .84), bh = h * (square ? .7 : .52), x = (w - bw) / 2, y = (h - bh) / 2 + h * .06, r = bh * (.26 + b.soft * .04);
  line(x, y, bw, bh, 10); line(w / 2 - bw * .16, y - h * .11, bw * .32, h * .11, 5); g.fillRect(x + bw * .08, y - h * .05, bw * .12, h * .05);
  for (const k of [1, .5]) { g.beginPath(); g.arc(w / 2, y + bh * .52, r * k, 0, 7); g.stroke(); }
  if (b.leak) { g.fillStyle = '#ff6b3d'; g.beginPath(); g.arc(x + bw * .88, y + bh * .2, 6, 0, 7); g.fill(); } return c;
}
export function rand(f) {
  const w = 120, h = 84, [c, g] = sheet(w, h), P = '#F6F2E9', K = '#0D0B0A', B = '#7D6A52', box = (q, x, y, r, b) => { g.fillStyle = q; g.fillRect(w * x, h * y, w * (r - x), h * (b - y)); };
  if (f === 'NONE') box(B, 0, 0, 1, 1); else if (f === 'INSTANT') { box(P, .16, 0, .84, 1); box(B, .22, .08, .78, .74); }
  else if (f === 'STRIP') { box(K, 0, 0, 1, 1); box(B, .04, .24, .96, .76); for (let i = 0; i < 6; i++) for (const y of [.07, .82]) box(P, .05 + i * .16, y, .12 + i * .16, y + .11); }
  else { box(P, 0, 0, 1, 1); if (f === 'CARRIER') { box(K, .08, .11, .92, .89); box(B, .13, .18, .87, .82); } else box(B, .08, .11, .92, .89); }
  return c;
}
