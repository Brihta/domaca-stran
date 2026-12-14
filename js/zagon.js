/* =====================================================================
   Razredni zaslon — zagon in povezave
   ===================================================================== */
'use strict';

/* ------------------------------------------------------------------ *
 * IKONE V RAZDELKIH
 * ------------------------------------------------------------------ */
function napolniIkone() {
  $$('.orodje').forEach(b => {
    b.insertAdjacentHTML('afterbegin', ikona(b.dataset.ikona));
    b.setAttribute('aria-label', b.dataset.ime);
  });
  $('#cas-ponastavi').innerHTML = ikona('ponastavi');
  Casovnik.izris();
}

/* ------------------------------------------------------------------ *
 * PLOŠČA — razred, prisotnost, velikost, ozadje, tema
 * ------------------------------------------------------------------ */
function izrisiRazrede() {
  const odklenjeno = Razredi.jeOdklenjeno();
  $('#polje-geslo').classList.toggle('skrit', odklenjeno);
  $('#polje-razred').classList.toggle('skrit', !odklenjeno);
  if (!odklenjeno) return;

  const sel = $('#razred');
  sel.innerHTML = '<option value="">Izberi razred…</option>' +
    Razredi.imena().map(c => `<option${c === Stanje.razred ? ' selected' : ''}>${ubezi(c)}</option>`).join('');
}

function izrisiPrisotnost() {
  const ovoj = $('#seznam-imen');
  if (!Stanje.seznam.length) {
    ovoj.innerHTML = '';
    $('#prisotnost-namig').textContent = Razredi.jeOdklenjeno()
      ? 'Izberi razred zgoraj.' : 'Najprej odkleni in izberi razred.';
    return;
  }
  ovoj.innerHTML = Stanje.seznam.map(u =>
    `<span class="znacka-ime${Stanje.odsotni.has(u.id) ? ' odsoten' : ''}" data-id="${u.id}">${ubezi(u.ime)}</span>`
  ).join('');

  const ods = Stanje.odsotni.size;
  $('#prisotnost-namig').textContent = ods
    ? `${ods} odsotnih · ${aktivni().length} bo razporejenih`
    : 'Vsi prisotni.';
}

function izrisiVelikosti() {
  $$('#velikosti .zeton').forEach(z => z.classList.toggle('on', !Stanje.stSkupin && +z.dataset.v === Stanje.velikost));
  $$('#stevila-skupin .zeton').forEach(z => z.classList.toggle('on', +z.dataset.n === Stanje.stSkupin));
}

function izrisiOzadja() {
  $('#ozadja').innerHTML = OZADJA.map((o, i) => {
    const slog = o.tip === 'barva' ? `background:${o.vrednost}` : `background:${o.vrednost}`;
    const izbran = Stanje.ozadje.tip === o.tip && Stanje.ozadje.vrednost === o.vrednost;
    return `<button class="ozadje-gumb${izbran ? ' on' : ''}" data-i="${i}" style="${slog}" title="${ubezi(o.ime)}" aria-label="${ubezi(o.ime)}"></button>`;
  }).join('');
  $$('#ozadja .ozadje-gumb').forEach(g =>
    g.addEventListener('click', () => { uporabiOzadje(OZADJA[+g.dataset.i]); izrisiOzadja(); }));
}

function izrisiTeme() {
  $('#tema').innerHTML = Object.entries(TEME).map(([k, t]) =>
    `<option value="${k}"${k === Skupine.tema ? ' selected' : ''}>${ubezi(t.ime)}</option>`).join('');
}

function izrisiPozdrav() {
  const u = new Date().getHours();
  const del = u < 10 ? 'Dobro jutro' : u < 18 ? 'Dober dan' : 'Dober večer';
  $('#pozdrav').textContent = Stanje.razred ? `${del}, ${Stanje.razred}` : 'Razredni zaslon';
  $('#sola-pod').textContent = Stanje.razred
    ? `${Stanje.razred} · ${aktivni().length} prisotnih` : 'Razredni zaslon';
}

/* ------------------------------------------------------------------ *
 * POVEZAVE
 * ------------------------------------------------------------------ */
function poveziPlosco() {
  $('#plosca-zapri').addEventListener('click', () => Plosca.zapri());
  $('#zastor').addEventListener('click', () => Plosca.zapri());

  const odkleni = () => {
    const g = $('#geslo').value;
    if (!g) { obvesti('Vpiši geslo.'); return; }
    if (!Razredi.odkleni(g)) { obvesti('Napačno geslo.'); return; }
    $('#geslo').value = '';
    izrisiRazrede();
    obvesti('Sezname sem odklenil do konca seje.');
  };
  $('#odkleni').addEventListener('click', odkleni);
  $('#geslo').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); odkleni(); } });

  $('#razred').addEventListener('change', e => {
    if (!e.target.value) return;
    if (!Razredi.nalozi(e.target.value)) { obvesti('Tega razreda ni v podatkih.'); return; }
    izrisiPrisotnost(); izrisiPozdrav(); Zreb.obSpremembiRazreda(true); Pustolovscina.izris();
    obvesti(`Naložen ${Stanje.razred} — ${Stanje.seznam.length} učencev`);
  });

  $('#seznam-imen').addEventListener('click', e => {
    const z = e.target.closest('.znacka-ime');
    if (!z) return;
    const id = z.dataset.id;
    Stanje.odsotni.has(id) ? Stanje.odsotni.delete(id) : Stanje.odsotni.add(id);
    shraniStanje(); izrisiPrisotnost(); izrisiPozdrav(); Zreb.obSpremembiRazreda(false); Pustolovscina.izris();
  });

  $$('#velikosti .zeton').forEach(z => z.addEventListener('click', () => {
    Stanje.velikost = +z.dataset.v; Stanje.stSkupin = null; shraniStanje(); izrisiVelikosti();
  }));
  $$('#stevila-skupin .zeton').forEach(z => z.addEventListener('click', () => {
    Stanje.stSkupin = +z.dataset.n; shraniStanje(); izrisiVelikosti();
  }));

  $('#tema').addEventListener('change', e => {
    Skupine.tema = e.target.value;
    Shramba.pisi('tema', Skupine.tema);
    Skupine.izris();
  });

  $('#ozadje-datoteka').addEventListener('change', async e => {
    const dat = e.target.files[0];
    if (!dat) return;
    if (dat.size > 8 * 1024 * 1024) { obvesti('Slika je prevelika (največ 8 MB).'); return; }
    const id = novId();
    await Slike.shrani(id, dat);
    await uporabiOzadje({ tip: 'slika', vrednost: id, ime: 'Lastna slika' });
    izrisiOzadja();
    obvesti('Ozadje nastavljeno.');
  });

  $('#ustvari').addEventListener('click', () => { Skupine.ustvari(); Plosca.zapri(); });
}

/** Dok: okrogle ikone ob robovih odpirajo orodja. */
function poveziDok() {
  $$('.orodje[data-okno]').forEach(b => b.addEventListener('click', () => {
    const ime = b.dataset.okno;
    Prevzem.odpri(ime);
  }));
  $$('.orodje[data-dodaj]').forEach(b => b.addEventListener('click', () => Platno.dodaj(b.dataset.dodaj)));
  $('.orodje[data-plosca]').addEventListener('click', () => Plosca.odpri());
  // Telefon: spodaj le najpogostejša orodja, ⋯ odpre mrežo vseh.
  // (Dok, ki se drsi vodoravno, se na iPhonu tepe s potegom za menjavo aplikacij.)
  const dok = $('.dok'), vec = $('#dok-vec');
  const razpri = da => {
    dok.classList.toggle('razprt', da);
    vec.dataset.ime = da ? 'Zapri' : 'Vsa orodja';
    vec.querySelector('svg').outerHTML = ikona(da ? 'zapri' : 'vec');
  };
  vec.addEventListener('click', () => razpri(!dok.classList.contains('razprt')));
  dok.addEventListener('click', e => {
    if (dok.classList.contains('razprt') && e.target.closest('.orodje') && e.target !== vec && !vec.contains(e.target)) razpri(false);
  });
  document.addEventListener('pointerdown', e => {
    if (dok.classList.contains('razprt') && !dok.contains(e.target)) razpri(false);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') razpri(false); });

  $('#pospravi').addEventListener('click', () => {
    if (!Prevzem.odprti.length && !Stanje.platno.length) { obvesti('Ni odprtih orodij.'); return; }
    if (!confirm('Zaprem vsa orodja? Besedila, slike in ankete na platnu bodo odstranjeni.')) return;
    Okna.pospravi();
  });
}

function poveziCasovnik() {
  $$('#cas-minute .zeton').forEach(z =>
    z.addEventListener('click', () => Casovnik.nastavi(+z.dataset.min)));
  $('#cas-igraj').addEventListener('click', () => Casovnik.preklopi());
  $('#cas-ponastavi').addEventListener('click', () => Casovnik.ponastavi());
  $('#cas-manj').addEventListener('click', () => Casovnik.dodaj(-1));
  $('#cas-vec').addEventListener('click', () => Casovnik.dodaj(+1));
}

function poveziSkupine() {
  $('#skupine-mesaj').addEventListener('click', () => Skupine.ustvari());
  $('#skupine-nastavi').addEventListener('click', () => Plosca.odpri());
}

function poveziOrodja() {

  // pustolovščina
  $('#q-ponastavi').addEventListener('click', () => Pustolovscina.ponastaviVse());
  $('#q-dodeli').addEventListener('click', () => Pustolovscina.odpriDodelitev());
  $('#q-izbira-zapri').addEventListener('click', () => Pustolovscina.zapriIzbiro());
  $('#q-ogled').addEventListener('click', () => Pustolovscina.preklopiOgled());
  $('#q-izhod').addEventListener('click', () => Pustolovscina.preklopiOgled());
  $('#q-cel').addEventListener('click', () => Pustolovscina.preklopiCel());
  // brskalnik je zapustil cel zaslon (Esc): tudi pustolovščina gre nazaj v okno
  const obIzhoduQ = () => {
    if (Pustolovscina.cel && (document.fullscreenElement || document.webkitFullscreenElement) !== $('#prevzem-quest'))
      Pustolovscina.preklopiCel(false);
  };
  document.addEventListener('fullscreenchange', obIzhoduQ);
  document.addEventListener('webkitfullscreenchange', obIzhoduQ);

  // Izbirnik junakov je premakljiv. Skupnega pripomočka ne uporabimo, ker
  // omejuje na pozitivne odmike, tu pa je treba okno znati dvigniti navzgor.
  poveziPremikIzbirnika();

  // Ob spremembi velikosti okna je treba mrežo junakov znova razporediti.
  let cas = null;
  window.addEventListener('resize', () => {
    clearTimeout(cas);
    cas = setTimeout(() => Pustolovscina._razporedi(), 120);
  });
  $('#q-izbira').addEventListener('click', e => {
    if (e.target.id === 'q-izbira') Pustolovscina.zapriIzbiro();
  });

  // miselni vzorec
  $('#miselni-dodaj').addEventListener('click', () => Miselni.dodaj());
  $('#miselni-pocisti').addEventListener('click', () => Miselni.pocisti());
  Miselni.poveziPolje();
  Miselni.poveziOrodno();
  document.addEventListener('pointerdown', e => { Miselni.aktiven = !!e.target.closest?.('#prevzem-miselni'); }, true);
  // slika, povlečena z računalnika v vzorec
  $('#miselni-polje').addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  $('#miselni-polje').addEventListener('drop', e => {
    const dat = [...(e.dataTransfer?.files || [])].find(f => f.type.startsWith('image/'));
    if (!dat) return;
    e.preventDefault();
    Miselni.aktiven = true;
    Miselni.dodajSliko(dat, Miselni._tocka(e));
  });
  $('#miselni-cel').addEventListener('click', () => Miselni.preklopiCel());
  $('#miselni-shrani').addEventListener('click', () => Miselni.shraniKot());
  $('#miselni-odpri').addEventListener('click', () => Miselni.odpriKnjiznico());
  $('#miselni-knjiznica-zapri').addEventListener('click', () => $('#miselni-knjiznica').classList.add('skrit'));
  $('#miselni-seznam').addEventListener('click', e => Miselni._klikVKnjiznici(e));
  // brskalnik je zapustil cel zaslon (Esc): tudi vzorec gre nazaj v okno
  const obIzhoduMv = () => {
    if (Miselni.cel && (document.fullscreenElement || document.webkitFullscreenElement) !== $('#prevzem-miselni')) Miselni.preklopiCel(false);
  };
  document.addEventListener('fullscreenchange', obIzhoduMv);
  document.addEventListener('webkitfullscreenchange', obIzhoduMv);
}

/** Premikanje izbirnika junakov; dovoljen je tudi odmik navzgor. */
function poveziPremikIzbirnika() {
  const okno = $('.q-izbira-box');
  const rocaj = $('.q-izbira-glava');
  let zx = 0, zy = 0, sx = 0, sy = 0, dx = 0, dy = 0, vlecem = false;

  rocaj.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    vlecem = true;
    try { rocaj.setPointerCapture(e.pointerId); } catch (_) {}
    zx = e.clientX; zy = e.clientY; sx = dx; sy = dy;
  });
  rocaj.addEventListener('pointermove', e => {
    if (!vlecem) return;
    const p = $('#platno');
    dx = Math.min(Math.max(sx + e.clientX - zx, -p.clientWidth  / 2), p.clientWidth  / 2);
    dy = Math.min(Math.max(sy + e.clientY - zy, -p.clientHeight + 60), p.clientHeight - 80);
    okno.style.transform = `translate(${dx}px, ${dy}px)`;
  });
  const konec = e => {
    if (!vlecem) return;
    vlecem = false;
    try { rocaj.releasePointerCapture(e.pointerId); } catch (_) {}
  };
  rocaj.addEventListener('pointerup', konec);
  rocaj.addEventListener('pointercancel', konec);
}

/** ⌘V / Ctrl+V s sliko v odložišču: v izbrano okno Slika (zamenja staro)
    ali v novo okno, ki se prilagodi obliki slike. */
function poveziLepljenje() {
  document.addEventListener('paste', async e => {
    // V urejljivo besedilo samo golo besedilo — prilepljen HTML prinese svojo
    // pisavo in okvir, ki se potem ne odzivata na − / +.
    if (e.target.closest?.('[contenteditable]')) {
      e.preventDefault();
      document.execCommand('insertText', false, e.clipboardData?.getData('text/plain') || '');
      return;
    }
    if (e.target.closest?.('input, textarea')) return;
    const dat = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/'));
    if (!dat) return;
    e.preventDefault();
    // zadnji klik je bil v miselnem vzorcu: slika gre v vzorec
    if (Miselni.aktiven && Prevzem.jeOdprto('miselni')) { Miselni.dodajSliko(dat); return; }
    const izbrana = Stanje.platno.find(p => p.tip === 'slika' && p.el?.classList.contains('izbran'));
    const cilj = izbrana || Platno.dodaj('slika');
    await cilj.nastaviSliko(dat, !izbrana);
    obvesti(izbrana ? 'Slika zamenjana.' : 'Slika prilepljena.');
  });
}

function poveziTipke() {
  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea, [contenteditable]')) return;
    if (e.key === 'Escape') {
      if (Zreb.predstavitev) Zreb.preklopiPredstavitev(false);
      else if ($('#q-slavje').classList.contains('vidno')) $('#q-slavje').classList.remove('vidno');
      else if (Pustolovscina.cel) Pustolovscina.preklopiCel(false);
      else if ($('#plosca').classList.contains('odprt')) Plosca.zapri();
      else if (Prevzem.zgornje()) Prevzem.zapri(Prevzem.zgornje());
    }
  });
}

/* ------------------------------------------------------------------ *
 * POSODOBITEV — tap na logotip naloži najnovejšo različico strani.
 * Počisti predpomnilnik aplikacije in datoteke strani prenese na novo
 * (GitHub Pages jih sicer pusti v brskalniku do 10 minut). Podatki v
 * localStorage (okna, besedila, razred) ostanejo.
 * ------------------------------------------------------------------ */
async function posodobiStran() {
  const logo = $('#osvezi');
  if (logo.classList.contains('osvezujem')) return;
  logo.classList.add('osvezujem');
  obvesti('Posodabljam stran …');
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg?.update();
    }
    if ('caches' in window) await Promise.all((await caches.keys()).map(k => caches.delete(k)));
    const datoteke = [location.href.split('#')[0],
      ...$$('script[src]').map(s => s.src), ...$$('link[rel="stylesheet"]').map(l => l.href), 'sw.js']
      .filter(u => new URL(u, location.href).origin === location.origin);
    await Promise.all(datoteke.map(u => fetch(u, { cache: 'reload' }).catch(() => {})));
  } catch (_) {}
  location.reload();
}

/* ------------------------------------------------------------------ *
 * ZAGON
 * ------------------------------------------------------------------ */
function zagon() {
  napolniIkone();

  Razredi.obnovi();
  // seznam učencev obnovimo, če je razred še odklenjen v tej seji
  if (Razredi.jeOdklenjeno() && Stanje.razred && Razredi.podatki[Stanje.razred]) {
    const odsotniPrej = Shramba.beri('odsotniImena', []);
    Stanje.seznam = Razredi.podatki[Stanje.razred].map(ime => ({ id: novId(), ime }));
    Stanje.odsotni = new Set(Stanje.seznam.filter(u => odsotniPrej.includes(u.ime)).map(u => u.id));
  }

  izrisiRazrede();
  izrisiPrisotnost();
  izrisiVelikosti();
  izrisiOzadja();
  izrisiTeme();
  izrisiPozdrav();

  Skupine.izris();
  Miselni.izris();
  Pustolovscina.preseli();
  Pustolovscina.izris();

  uporabiOzadje(Stanje.ozadje);

  poveziPlosco();
  poveziDok();
  poveziCasovnik();
  poveziSkupine();
  Zreb.povezi();
  poveziOrodja();
  poveziTipke();
  poveziLepljenje();
  $('#osvezi').addEventListener('click', posodobiStran);
  $('#osvezi').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); posodobiStran(); } });
  Povezave.povezi();

  // postavitev z zadnjega obiska: pripomočki in odprta okna
  Platno.obnoviVse();
  Prevzem.obnovi();
  Okna.obnoviVrstniRed();
  Okna.osveziDok();
  window.addEventListener('resize', () =>
    Prevzem.odprti.forEach(ime => Prevzem._uporabiGeo(Prevzem.el(ime), Prevzem.geo[ime])));

  osveziGlavo();
  setInterval(osveziGlavo, 15000);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', zagon);
