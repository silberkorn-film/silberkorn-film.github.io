// Kamera in der App. Wo der Browser echte Fotos mit Blitz auslösen kann, nimmt sie die, sonst ein Videobild mit eingeschalteter Lampe.
const $ = (q) => document.querySelector('#kamera ' + q), ARTEN = ['AUS', 'AUTO', 'AN']; let art = 0, seite = 'environment', strom = null;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const aus = () => { strom?.getTracks().forEach((t) => t.stop()); strom = null; };
/** Mittlere Helligkeit des Sucherbilds, 0 bis 1. */
function hell(v) { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.drawImage(v, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / 768 / 255; }

export async function kamera(fertig, apple) {
  const d = document.querySelector('#kamera'), v = $('video'), sag = (t) => { $('p').textContent = t; }, blitz = $('#blitz'); let spur, kann = {}, foto = null, an = false;
  const zu = () => { aus(); v.srcObject = null; d.close(); }, zeig = () => { blitz.textContent = 'BLITZ ' + ARTEN[art]; blitz.className = art ? 'an' : ''; };
  async function los() {
    aus(); sag('Kamera startet'); foto = null;
    try { strom = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: seite, width: { ideal: 4032 }, height: { ideal: 3024 } } }); } catch (e) { return sag(e.name === 'NotAllowedError' ? 'Safari darf die Kamera nicht benutzen. Erlaube sie über das Seitenmenü neben der Adresse, oder nimm unten die iPhone-Kamera.' : 'Hier ist keine Kamera erreichbar. Unten geht es mit der iPhone-Kamera.'); }
    if (!d.open) return aus(); v.srcObject = strom; v.play().catch(() => {}); spur = strom.getVideoTracks()[0]; kann = spur.getCapabilities?.() ?? {};
    const frei = () => { an = !!(foto?.blitz || kann.torch); blitz.disabled = !an; sag(an || seite === 'user' ? '' : 'Den Blitz gibt Safari hier nicht frei. Mit der iPhone-Kamera unten geht er.'); }; frei();
    // Gibt es erst in neueren Safari-Versionen, und manche Kamera antwortet nie: die Lampe muss trotzdem gleich gehen.
    const meine = spur; try { const i = new ImageCapture(spur), k = await i.getPhotoCapabilities(); if (spur !== meine) return; foto = { i, blitz: k.fillLightMode?.includes('flash'), w: k.imageWidth?.max, h: k.imageHeight?.max }; frei(); } catch { /* Dann Videobild und Lampe. */ }
  }
  $('#zu').onclick = zu; d.oncancel = aus; $('#apple').onclick = () => { zu(); apple(); }; $('#wenden').onclick = () => { seite = seite === 'user' ? 'environment' : 'user'; los(); }; blitz.onclick = () => { art = (art + 1) % 3; zeig(); };
  $('#ausloeser').onclick = async (e) => {
    const knopf = e.currentTarget; if (!v.videoWidth || knopf.disabled) return; knopf.disabled = true;
    try {
      let bild = null;
      if (foto && (foto.blitz || !art)) try { bild = await foto.i.takePhoto({ ...(foto.blitz ? { fillLightMode: ['off', 'auto', 'flash'][art] } : {}), ...(foto.w ? { imageWidth: foto.w, imageHeight: foto.h } : {}) }); } catch { bild = null; }
      if (!bild) {
        // shortcut: AUTO schaut nur auf die Helligkeit des Sucherbilds, die Belichtungswerte verrät Safari nicht. Umstellen, sobald es sie gibt.
        const lampe = kann.torch && (art === 2 || (art === 1 && hell(v) < .24)); if (lampe) { await spur.applyConstraints({ advanced: [{ torch: true }] }); sag('Blitz'); await pause(700);
          // Das Videobild hinkt nach: erst eines nehmen, das sicher schon im Licht entstand.
          for (let i = 0; i < 3; i++) await Promise.race([new Promise((r) => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(r) : setTimeout(r, 60)), pause(400)]); }
        const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); if (lampe) spur.applyConstraints({ advanced: [{ torch: false }] }).catch(() => {});
        bild = await new Promise((r) => c.toBlob(r, 'image/png')); c.width = c.height = 0;
      }
      zu(); fertig(new File([bild], 'Aufnahme', { type: bild.type, lastModified: Date.now() }));
    } catch (e) { sag(`Auslösen ging nicht: ${e.message}`); } finally { knopf.disabled = false; }
  };
  zeig(); d.showModal(); await los();
}
