/* =====================================================================
   Razredni zaslon — jedro
   Stanje, shramba, šolski zvonec, ikone, ogrodje lebdečih pripomočkov.
   Brez zunanjih knjižnic. Klasična skripta (ne modul), da deluje tudi s file://.
   ===================================================================== */
'use strict';

/* ------------------------------------------------------------------ *
 * IKONE — vgrajene, da PWA ostane samozadosten brez interneta.
 * ------------------------------------------------------------------ */
const IKONE = {
  domov:    '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  skupine:  '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5"/><path d="M15.5 20c0-2.3 1.6-3.6 4-3.6"/>',
  casovnik: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9 2h6"/>',
  besedilo: '<path d="M4 6V4h16v2"/><path d="M12 4v16"/><path d="M9 20h6"/>',
  kopiraj:  '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  zreb:     '<path d="M3 12a9 9 0 1 0 9-9"/><path d="M12 3v9l6 4"/>',
  slika:    '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/>',
  ozadje:   '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 14l4-4 4 4"/><path d="M14 12l3-3 4 4"/>',
  anketa:   '<path d="M5 20V10"/><path d="M12 20V4"/><path d="M19 20v-7"/>',
  quest:    '<path d="M12 3l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9z"/>',
  miselni:  '<circle cx="12" cy="5" r="2.6"/><circle cx="5" cy="18" r="2.6"/><circle cx="19" cy="18" r="2.6"/><path d="M12 7.6 6.6 15.8"/><path d="M12 7.6l5.4 8.2"/><path d="M7.6 18h8.8"/>',
  vec:      '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  nastavi:  '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 9 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 9a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
  zapri:    '<path d="M18 6 6 18M6 6l12 12"/>',
  celzaslon:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  okno:     '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  igraj:    '<path d="M7 4v16l13-8z"/>',
  premor:   '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  ponastavi:'<path d="M3 12a9 9 0 1 0 2.6-6.4"/><path d="M3 4v5h5"/>',
  plus:     '<path d="M12 5v14M5 12h14"/>',
  minus:    '<path d="M5 12h14"/>',
  povezava: '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4z"/><path d="M8.5 9h7M8.5 12.5h4.5"/>',
  poslji:   '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  trakci:   '<rect x="3" y="11" width="11" height="7" rx="1"/><rect x="14" y="11" width="7" height="7" rx="1"/><path d="M3 8q0-2 2-2h5q2 0 2-2q0 2 2 2h5q2 0 2 2"/>',
  sponka:   '<path d="M21 11.5 12.5 20a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L10.2 17.7a1.7 1.7 0 0 1-2.4-2.4L15.5 7.6"/>',
  pospravi: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
  zvok:     '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/>',
  tiho:     '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/>',
  seznam:   '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  premik:   '<path d="M12 3v18M3 12h18"/><path d="m9 6 3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
  sredina:  '<circle cx="12" cy="12" r="3"/><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/>',
  marker:   '<path d="m9 11 6-6 4 4-6 6"/><path d="M9 11l-3 3v3h3l3-3"/><path d="M4 21h16"/>',
  radirka:  '<path d="m7 21-4-4 10-10 7 7-7 7z"/><path d="M8 12l7 7"/><path d="M13 21h8"/>',
  stevilke: '<path d="M10 6h11M10 12h11M10 18h11"/><path d="M4 4h1.5v5"/><path d="M3.5 14.5a1.5 1.5 0 1 1 2.6 1L3.5 19h3"/>',
  mapa:     '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  zaznamek: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  mesaj:    '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6"/><path d="M4 4l5 5"/>',
};
function ikona(ime, atrib = '') {
  const d = IKONE[ime] || '';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${atrib}>${d}</svg>`;
}

/* ------------------------------------------------------------------ *
 * ŠOLSKI ZVONEC — OŠ Šempeter v Sav. dol., Publikacija 5.2
 * ------------------------------------------------------------------ */
const ZVONEC = [
  ['Predura',         '07:30', '08:15'],
  ['1. ura',          '08:20', '09:05'],
  ['2. ura',          '09:10', '09:55'],
  ['odmor za malico', '09:55', '10:15'],
  ['3. ura',          '10:15', '11:00'],
  ['4. ura',          '11:05', '11:50'],
  ['5. ura',          '11:55', '12:40'],
  ['6. ura',          '12:45', '13:30'],
  ['odmor za kosilo', '13:30', '13:50'],
  ['7. ura',          '13:50', '14:35'],
  ['8. ura',          '14:40', '15:25'],
];
const vMinute = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const jeOdmor = ime => ime.startsWith('odmor');
/** "1. ura" -> "1. ure"  (rodilnik za predlog "do") */
const rodilnik = ime => ime.replace(/ura$/i, 'ure').replace(/^Predura$/, 'predure');

function stanjeZvonca(zdaj = new Date()) {
  const n = zdaj.getHours() * 60 + zdaj.getMinutes();
  const dan = zdaj.getDay();
  if (dan === 0 || dan === 6) return { num: 'Vikend', rest: '', prikazi: false };

  for (let i = 0; i < ZVONEC.length; i++) {
    const [ime, od, doo] = ZVONEC[i];
    const a = vMinute(od), b = vMinute(doo);

    if (n >= a && n < b) {
      const ostalo = b - n;
      if (jeOdmor(ime)) return { num: 'Odmor', rest: `še ${ostalo} min`, prikazi: true, odmor: true };
      const nasl = ZVONEC[i + 1];
      const kam = nasl && jeOdmor(nasl[0]) ? 'do odmora'
                : nasl ? `do ${rodilnik(nasl[0])}` : 'do konca pouka';
      return { num: ime, rest: `še ${ostalo} min ${kam}`, prikazi: true };
    }
    // 5-minutni premor med urama (ni v tabeli, a obstaja)
    if (i > 0) {
      const prej = vMinute(ZVONEC[i - 1][2]);
      if (n >= prej && n < a) return { num: 'Premor', rest: `${a - n} min do ${rodilnik(ime)}`, prikazi: true, odmor: true };
    }
  }
  if (n < vMinute(ZVONEC[0][1]))
    return { num: 'Pred poukom', rest: `začetek ob ${ZVONEC[0][1].replace(':', '.')}`, prikazi: true };
  return { num: 'Pouk je končan', rest: '', prikazi: true };
}

/* ------------------------------------------------------------------ *
 * SHRAMBA
 * localStorage za majhno stanje (zaslon_*), IndexedDB za slike.
 * ------------------------------------------------------------------ */
const Shramba = {
  beri(kljuc, privzeto) {
    try {
      const v = localStorage.getItem('zaslon_' + kljuc);
      return v === null ? privzeto : JSON.parse(v);
    } catch (e) { return privzeto; }
  },
  pisi(kljuc, vrednost) {
    try { localStorage.setItem('zaslon_' + kljuc, JSON.stringify(vrednost)); }
    catch (e) { obvesti('Shramba je polna — slike shranjujem drugam.'); }
  },
  brisi(kljuc) { try { localStorage.removeItem('zaslon_' + kljuc); } catch (e) {} },
};

/** Slike so lahko večMB — localStorage ima ~5 MB, zato IndexedDB. */
const Slike = {
  _db: null,
  async odpri() {
    if (this._db) return this._db;
    this._db = await new Promise((res, rej) => {
      const z = indexedDB.open('zaslon-slike', 1);
      z.onupgradeneeded = () => z.result.createObjectStore('slike');
      z.onsuccess = () => res(z.result);
      z.onerror = () => rej(z.error);
    });
    return this._db;
  },
  async shrani(id, blob) {
    const db = await this.odpri();
    return new Promise((res, rej) => {
      const t = db.transaction('slike', 'readwrite');
      t.objectStore('slike').put(blob, id);
      t.oncomplete = res; t.onerror = () => rej(t.error);
    });
  },
  async vzemi(id) {
    const db = await this.odpri();
    return new Promise((res, rej) => {
      const t = db.transaction('slike', 'readonly');
      const z = t.objectStore('slike').get(id);
      z.onsuccess = () => res(z.result || null);
      z.onerror = () => rej(z.error);
    });
  },
  async brisi(id) {
    const db = await this.odpri();
    return new Promise(res => {
      const t = db.transaction('slike', 'readwrite');
      t.objectStore('slike').delete(id);
      t.oncomplete = res;
    });
  },
};

/* ------------------------------------------------------------------ *
 * OZADJA
 * ------------------------------------------------------------------ */
const VESOLJE =
  'radial-gradient(ellipse at 22% 28%, #35296B 0%, transparent 55%),' +
  'radial-gradient(ellipse at 78% 72%, #4A2F6E 0%, transparent 52%),' +
  'linear-gradient(160deg,#0E0C24 0%,#1A1440 46%,#241A4D 100%)';

const OZADJA = [
  { tip:'preliv', vrednost:VESOLJE, ime:'Vesolje', vesolje:true, temno:true },
  { tip:'preliv', vrednost:'linear-gradient(160deg,#0B3C5D,#1D6FA5 55%,#2E9CC9)', ime:'Globina',  temno:true },
  { tip:'preliv', vrednost:'linear-gradient(160deg,#134E2A,#2E8B4A 60%,#6BC17E)', ime:'Gozd',     temno:true },
  { tip:'preliv', vrednost:'linear-gradient(160deg,#5B2333,#A8334C 60%,#E0697F)', ime:'Zarja',    temno:true },
  { tip:'barva',  vrednost:'#2B3040', ime:'Temno sivo', temno:true },
  { tip:'preliv', vrednost:'linear-gradient(135deg,#EFE337,#EDC92D)', ime:'Šolsko rumeno', temno:false },
  { tip:'barva',  vrednost:'#F6F8FC', ime:'Svetlo', temno:false },
  { tip:'barva',  vrednost:'#FFFFFF', ime:'Belo',   temno:false },
];
const OZADJE_PRIVZETO = OZADJA[0];

/** Besedilo nad ozadjem mora ostati berljivo — na svetlem preklopimo na temno. */
function nastaviBesediloNadOzadjem(temno) {
  const k = document.documentElement.style;
  k.setProperty('--na-ozadju', temno ? '#FFFFFF' : '#23262F');
  k.setProperty('--na-ozadju-senca',
    temno ? '0 2px 10px rgba(0,0,0,.5)' : '0 1px 3px rgba(255,255,255,.75)');
}

/* ------------------------------------------------------------------ *
 * STANJE
 * ------------------------------------------------------------------ */
const Stanje = {
  razred:   Shramba.beri('razred', null),
  seznam:   [],                                   // [{id, ime}]
  odsotni:  new Set(),                            // napolni se ob nalaganju razreda
  velikost: Shramba.beri('velikost', 4),
  stSkupin: Shramba.beri('stSkupin', null),       // izbrano število skupin; sicer velja velikost
  ozadje:   Shramba.beri('ozadje', OZADJE_PRIVZETO),
  platno:   Shramba.beri('platno', []),
};

function aktivni() { return Stanje.seznam.filter(u => !Stanje.odsotni.has(u.id)); }

function shraniStanje() {
  Shramba.pisi('razred', Stanje.razred);
  // Odsotne hranimo po IMENIH — id-ji se ob vsakem nalaganju ustvarijo na novo.
  Shramba.pisi('odsotniImena',
    Stanje.seznam.filter(u => Stanje.odsotni.has(u.id)).map(u => u.ime));
  Shramba.pisi('velikost', Stanje.velikost);
  Shramba.pisi('stSkupin', Stanje.stSkupin);
  Shramba.pisi('ozadje', Stanje.ozadje);
  Shramba.pisi('platno', Stanje.platno.map(p => ({ ...p, el: undefined })));
}

/* ------------------------------------------------------------------ *
 * POMOŽNO
 * ------------------------------------------------------------------ */
const $  = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const novId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function ubezi(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

let obvestiloCas = null;
function obvesti(sporocilo) {
  const el = $('#obvestilo');
  el.textContent = sporocilo;
  el.classList.add('vidno');
  clearTimeout(obvestiloCas);
  obvestiloCas = setTimeout(() => el.classList.remove('vidno'), 2200);
}

/** Enako kot v obstoječi aplikaciji: XOR s ponovljenim geslom + base64. */
function odkodiraj(base64, geslo) {
  try {
    const podatki = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
    const kljuc = new TextEncoder().encode(geslo);
    const rez = new Uint8Array(podatki.length);
    for (let i = 0; i < podatki.length; i++) rez[i] = podatki[i] ^ kljuc[i % kljuc.length];
    return JSON.parse(new TextDecoder().decode(rez));
  } catch (e) { return null; }
}

/* Razredi ostanejo odklenjeni do konca seje — geslo se ne vpisuje vsako uro. */
const Razredi = {
  podatki: null,
  odkleni(geslo) {
    const d = odkodiraj(ENCRYPTED_CLASSES, geslo);
    if (!d) return false;
    this.podatki = d;
    try { sessionStorage.setItem('zaslon_razredi', JSON.stringify(d)); } catch (e) {}
    return true;
  },
  obnovi() {
    try {
      const d = JSON.parse(sessionStorage.getItem('zaslon_razredi'));
      if (d) { this.podatki = d; return true; }
    } catch (e) {}
    return false;
  },
  jeOdklenjeno() { return this.podatki !== null; },
  imena() { return this.podatki ? Object.keys(this.podatki) : []; },
  nalozi(razred) {
    if (!this.podatki || !this.podatki[razred]) return false;
    Stanje.razred = razred;
    Stanje.seznam = this.podatki[razred].map(ime => ({ id: novId(), ime }));
    Stanje.odsotni.clear();
    shraniStanje();
    return true;
  },
};

/* ------------------------------------------------------------------ *
 * VLEČENJE IN VELIKOST — skupno za lebdeče pripomočke in prevzeme
 * ------------------------------------------------------------------ */
const Vleci = {
  /** geo je objekt z x/y; ob koncu pokličemo obKoncu(). */
  premik(rocaj, el, geo, obKoncu, prezri = '', dovoljeno = () => true) {
    let zx = 0, zy = 0, sx = 0, sy = 0, vlecem = false;
    rocaj.addEventListener('pointerdown', e => {
      if (!dovoljeno()) return;
      if (prezri && e.target.closest(prezri)) return;
      vlecem = true;
      try { rocaj.setPointerCapture(e.pointerId); } catch (_) {}
      zx = e.clientX; zy = e.clientY; sx = geo.x; sy = geo.y;
    });
    rocaj.addEventListener('pointermove', e => {
      if (!vlecem) return;
      const p = $('#platno'), vrh = Okna.obmocje().y;   // glava ostane vidna
      geo.x = Math.min(Math.max(0, sx + e.clientX - zx), p.clientWidth  - 60);
      geo.y = Math.min(Math.max(vrh, sy + e.clientY - zy), p.clientHeight - 40);
      el.style.left = geo.x + 'px'; el.style.top = geo.y + 'px';
    });
    const konec = e => {
      if (!vlecem) return;
      vlecem = false;
      try { rocaj.releasePointerCapture(e.pointerId); } catch (_) {}
      obKoncu?.();
    };
    rocaj.addEventListener('pointerup', konec);
    rocaj.addEventListener('pointercancel', konec);
  },

  /** geo je objekt z w/h. */
  velikost(rocaj, el, geo, obKoncu, najmanjW = 180, najmanjH = 120, obSpremembi, dovoljeno = () => true) {
    let zx = 0, zy = 0, sw = 0, sh = 0, vlecem = false;
    rocaj.addEventListener('pointerdown', e => {
      if (!dovoljeno()) return;
      vlecem = true; e.stopPropagation();
      try { rocaj.setPointerCapture(e.pointerId); } catch (_) {}
      zx = e.clientX; zy = e.clientY; sw = geo.w; sh = geo.h;
    });
    rocaj.addEventListener('pointermove', e => {
      if (!vlecem) return;
      geo.w = Math.max(najmanjW, sw + e.clientX - zx);
      geo.h = Math.max(najmanjH, sh + e.clientY - zy);
      el.style.width = geo.w + 'px'; el.style.height = geo.h + 'px';
      obSpremembi?.();
    });
    const konec = e => {
      if (!vlecem) return;
      vlecem = false;
      try { rocaj.releasePointerCapture(e.pointerId); } catch (_) {}
      obKoncu?.();
    };
    rocaj.addEventListener('pointerup', konec);
    rocaj.addEventListener('pointercancel', konec);
  },
};

/* ------------------------------------------------------------------ *
 * OGRODJE LEBDEČIH PRIPOMOČKOV (platno)
 * ------------------------------------------------------------------ */
const Platno = {
  /** Registrirani tipi: { naslov, privzetaVelikost, izris(telo, pw), obnovi(pw) } */
  tipi: {},

  registriraj(tip, opis) { this.tipi[tip] = opis; },

  dodaj(tip, podatki = {}, polozaj = null) {
    const opis = this.tipi[tip];
    if (!opis) return null;
    const sirina  = polozaj?.w ?? opis.velikost?.[0] ?? 280;
    const visina  = polozaj?.h ?? opis.velikost?.[1] ?? 200;
    const mesto = Okna.prostor(sirina, visina);   // prosto mesto, ne na kup
    const zapis = {
      id: polozaj?.id ?? novId(),
      tip,
      x: polozaj?.x ?? mesto.x,
      y: polozaj?.y ?? mesto.y,
      w: sirina, h: visina,
      podatki,
    };
    // Obnova obstoječih gre skozi _ustvari(), zato tu vedno dodamo nov zapis.
    this._ustvari(zapis);
    Stanje.platno.push(zapis);
    shraniStanje();
    Okna.vOspredje(zapis.el);
    Okna.osveziDok();
    zapis.el.querySelector('[contenteditable]')?.focus();   // besedilo: takoj pišeš
    return zapis;
  },

  _ustvari(zapis) {
    const opis = this.tipi[zapis.tip];
    Okna.vObmocje(zapis, 180, 120);
    const el = document.createElement('div');
    el.className = 'pw';
    el.dataset.id = zapis.id;
    el.style.cssText = `left:${zapis.x}px;top:${zapis.y}px;width:${zapis.w}px;height:${zapis.h}px`;
    el.innerHTML = `
      <div class="pw-glava">
        <span class="pw-naslov">${ubezi(opis.naslov)}</span>
        <div class="pw-gumbi">
          ${opis.celZaslon ? `<button class="pw-gumb cel" aria-label="Čez cel zaslon" title="Čez cel zaslon">${ikona('celzaslon')}</button>` : ''}
          <button class="pw-gumb zapri" aria-label="Zapri ${ubezi(opis.naslov)}">${ikona('zapri')}</button>
        </div>
      </div>
      <div class="pw-telo"></div>
      <div class="pw-rocaj" aria-hidden="true"></div>`;
    $('#platno').appendChild(el);
    zapis.el = el;

    opis.izris(el.querySelector('.pw-telo'), zapis);

    el.querySelector('.zapri').addEventListener('click', () => this.odstrani(zapis.id));
    el.querySelector('.pw-gumb.cel')?.addEventListener('click', () => this.preklopiCelZaslon(el));
    el.addEventListener('pointerdown', () => Okna.vOspredje(el));
    this._omogociVlecenje(el, zapis);
    this._omogociVelikost(el, zapis);
    return el;
  },

  _omogociVlecenje(el, zapis) {
    Vleci.premik(el.querySelector('.pw-glava'), el, zapis, () => shraniStanje(), '.pw-gumb',
                 () => !el.classList.contains('cel-zaslon'));
  },

  _omogociVelikost(el, zapis) {
    Vleci.velikost(el.querySelector('.pw-rocaj'), el, zapis, () => shraniStanje(),
                   180, 120, () => this.tipi[zapis.tip].obVelikosti?.(zapis),
                   () => !el.classList.contains('cel-zaslon'));
  },

  /** Okno čez cel zaslon (brez brskalnika, glave in dokov), da ga vidi ves razred.
      Kjer brskalnik tega ne zna (iPhone), okno vsaj prekrije celo stran. */
  preklopiCelZaslon(el) {
    const zahtevaj = el.requestFullscreen || el.webkitRequestFullscreen;
    const izhod = document.exitFullscreen || document.webkitExitFullscreen;
    const trenutni = document.fullscreenElement || document.webkitFullscreenElement;
    if (el.classList.contains('cel-zaslon')) {
      if (trenutni === el) izhod.call(document);
      else this._oznaciCelZaslon(el, false);
      return;
    }
    this._oznaciCelZaslon(el, true);
    if (zahtevaj) {
      Promise.resolve(zahtevaj.call(el)).catch(() => {});
      const obIzhodu = () => {
        if ((document.fullscreenElement || document.webkitFullscreenElement) === el) return;
        this._oznaciCelZaslon(el, false);
        document.removeEventListener('fullscreenchange', obIzhodu);
        document.removeEventListener('webkitfullscreenchange', obIzhodu);
      };
      document.addEventListener('fullscreenchange', obIzhodu);
      document.addEventListener('webkitfullscreenchange', obIzhodu);
    }
  },

  _oznaciCelZaslon(el, cel) {
    el.classList.toggle('cel-zaslon', cel);
    // platno je svoj sloj pod glavo in doki — med celim zaslonom gre nad njih
    document.body.classList.toggle('pripomocek-cel', !!$('.pw.cel-zaslon'));
    const z = Stanje.platno.find(p => p.el === el);
    if (z) this.tipi[z.tip].obCelZaslon?.(z, cel);
    const b = el.querySelector('.pw-gumb.cel');
    if (!b) return;
    b.innerHTML = ikona(cel ? 'okno' : 'celzaslon');
    b.title = cel ? 'Nazaj v okno (Esc)' : 'Čez cel zaslon';
    b.setAttribute('aria-label', b.title);
  },

  odstrani(id) {
    const i = Stanje.platno.findIndex(p => p.id === id);
    if (i < 0) return;
    const zapis = Stanje.platno[i];
    this.tipi[zapis.tip].obBrisu?.(zapis);
    zapis.el?.remove();
    Stanje.platno.splice(i, 1);
    shraniStanje();
    Okna.osveziDok();
  },

  obnoviVse() {
    // ukinjeni pripomočki (npr. kocka) iz starega stanja odpadejo
    Stanje.platno = Stanje.platno.filter(z => this.tipi[z.tip]);
    Stanje.platno.forEach(z => this._ustvari(z));
  },
};

/* ------------------------------------------------------------------ *
 * OKNA — skupno za vse, kar plava na platnu (okna orodij in pripomočki)
 * ------------------------------------------------------------------ */
const Okna = {
  z: 20,

  /** Kliknjeno okno gre na vrh. Platno je svoj sloj, zato z-index ne uide nad glavo. */
  vOspredje(el) {
    $$('.pw.izbran, .prevzem.izbran').forEach(p => p.classList.remove('izbran'));
    el.classList.add('izbran');
    if (+el.style.zIndex === this.z) return;
    el.style.zIndex = ++this.z;
    // vrstni red si zapomnimo, da je po ponovnem nalaganju enak
    const pw = Stanje.platno.find(p => p.el === el);
    if (pw) { pw.z = this.z; shraniStanje(); }
    const ime = el.id.startsWith('prevzem-') && el.id.slice(8);
    if (ime && Prevzem.geo[ime]) { Prevzem.geo[ime].z = this.z; Prevzem.shraniGeo(); }
  },

  /** Po zagonu: okna in pripomočki v enakem vrstnem redu kot ob zadnjem obisku. */
  obnoviVrstniRed() {
    [...Stanje.platno.map(p => ({ el: p.el, z: p.z || 0 })),
     ...Prevzem.odprti.map(ime => ({ el: Prevzem.el(ime), z: Prevzem.geo[ime]?.z || 0 }))]
      .sort((a, b) => a.z - b.z)
      .forEach(o => this.vOspredje(o.el));
  },

  /** Delovni prostor: platno brez glave zgoraj in dokov ob robovih. */
  obmocje() {
    const p = $('#platno'), cs = getComputedStyle(document.documentElement);
    const v = ime => parseFloat(cs.getPropertyValue(ime)) || 0;
    const varno = this.varniRob();
    const l = v('--rob-levo'), d = v('--rob-desno');
    const z = v('--rob-zgoraj') + varno.z, s = v('--rob-spodaj') + varno.s;
    return { x: l, y: z, w: p.clientWidth - l - d, h: p.clientHeight - z - s };
  },

  /** Varni rob iPhona (ura in baterija zgoraj, pas za menjavo aplikacij spodaj). */
  varniRob() {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
    document.body.appendChild(d);
    const cs = getComputedStyle(d);
    const r = { z: parseFloat(cs.paddingTop) || 0, s: parseFloat(cs.paddingBottom) || 0 };
    d.remove();
    return r;
  },

  /** Po spremembi velikosti zaslona (ali na telefonu) okno potegnemo nazaj v delovni prostor. */
  vObmocje(g, najW, najH) {
    const p = $('#platno'), o = this.obmocje();
    g.w = Math.max(najW, Math.min(g.w, p.clientWidth - 16));
    g.h = Math.max(najH, Math.min(g.h, o.h));
    g.x = Math.min(Math.max(0, g.x), Math.max(0, p.clientWidth - g.w));
    g.y = Math.min(Math.max(o.y, g.y), Math.max(o.y, o.y + o.h - g.h));
  },

  /** Kam postaviti novo okno: na mesto, kjer najmanj prekrije že odprta —
      tako se orodja razporedijo drugo ob drugo, namesto da se zlagajo na kup. */
  prostor(w, h) {
    const o = this.obmocje();
    w = Math.min(w, o.w); h = Math.min(h, o.h);
    const zasedeno = [...$$('.pw'), ...$$('.prevzem.odprt:not(.cel-zaslon)')].map(el => ({
      x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight,
    }));
    const prekrivanje = (x, y) => zasedeno.reduce((vsota, r) =>
      vsota + Math.max(0, Math.min(x + w, r.x + r.w) - Math.max(x, r.x))
            * Math.max(0, Math.min(y + h, r.y + r.h) - Math.max(y, r.y)), 0);

    const sx = o.x + (o.w - w) / 2, sy = o.y + (o.h - h) / 2;
    let naj = { x: sx, y: sy, p: prekrivanje(sx, sy), d: 0 };
    const korak = 24;
    for (let y = o.y; y <= o.y + o.h - h; y += korak) {
      for (let x = o.x; x <= o.x + o.w - w; x += korak) {
        const p = prekrivanje(x, y), d = Math.hypot(x - sx, y - sy);
        if (p < naj.p - 1 || (Math.abs(p - naj.p) <= 1 && d < naj.d)) naj = { x, y, p, d };
      }
    }
    return { x: Math.round(Math.max(0, naj.x)), y: Math.round(Math.max(0, naj.y)) };
  },

  /** Ikone v doku pokažejo, katera orodja so odprta. */
  osveziDok() {
    $$('.orodje[data-okno]').forEach(b => {
      const ime = b.dataset.okno;
      b.classList.toggle('on', Prevzem.odprti.includes(ime) || (ime === 'casovnik' && Casovnik.tece));
    });
    $$('.orodje[data-dodaj]').forEach(b =>
      b.classList.toggle('on', Stanje.platno.some(p => p.tip === b.dataset.dodaj)));
  },

  /** Zapre vsa okna in odstrani vse pripomočke. */
  pospravi() {
    [...Prevzem.odprti].forEach(ime => Prevzem.zapri(ime));
    [...Stanje.platno].forEach(p => Platno.odstrani(p.id));
  },
};

/* ------------------------------------------------------------------ *
 * PREVZEM — večja orodja, vsako v svojem oknu; odprtih je lahko več.
 * ------------------------------------------------------------------ */
const Prevzem = {
  geo: Shramba.beri('prevzemGeo', {}),        // { skupine:{x,y,w,h,cel}, … }
  odprti: Shramba.beri('odprtaOkna', []).filter(i => i !== 'semafor'),   // vrstni red = kdo je bil zadnji na vrhu
  pripravljeni: new Set(),

  /** Privzete velikosti — vsako orodje dobi, kar potrebuje, ne cel zaslon. */
  VELIKOSTI: {
    skupine: [760, 480], zreb: [780, 520], casovnik: [380, 270],
    miselni: [720, 480], quest: [980, 620],
  },
  /** Orodja, ki se privzeto odprejo čez ves prostor — rabijo ga. */
  celZaslonPrivzeto: new Set(['quest']),

  privzetaGeo(ime) {
    const o = Okna.obmocje();
    const [sw, sh] = this.VELIKOSTI[ime] || [640, 440];
    const w = Math.min(sw, o.w - 16), h = Math.min(sh, o.h - 16);
    return { ...Okna.prostor(w, h), w, h, cel: this.celZaslonPrivzeto.has(ime) };
  },

  shraniGeo() { Shramba.pisi('prevzemGeo', this.geo); },
  shraniOdprte() { Shramba.pisi('odprtaOkna', this.odprti); },

  el(ime) { return document.getElementById('prevzem-' + ime); },
  jeOdprto(ime) { return this.odprti.includes(ime); },

  odpri(ime) {
    const el = this.el(ime);
    if (!el) return;

    // že odprto: le na vrh in rahlo pomigaj, da se vidi, kje je
    if (this.jeOdprto(ime) && el.classList.contains('odprt')) {
      Okna.vOspredje(el);
      el.classList.remove('pomigaj'); void el.offsetWidth; el.classList.add('pomigaj');
      return;
    }

    if (!this.geo[ime]) this.geo[ime] = this.privzetaGeo(ime);
    if (this.geo[ime].cel === undefined) this.geo[ime].cel = this.celZaslonPrivzeto.has(ime);
    if (!this.pripravljeni.has(ime)) { this._omogoci(el, ime); this.pripravljeni.add(ime); }

    el.classList.add('odprt');
    this._uporabiGeo(el, this.geo[ime]);
    Okna.vOspredje(el);
    if (!this.jeOdprto(ime)) { this.odprti.push(ime); this.shraniOdprte(); }
    this._osveziGumbe(ime);
    Okna.osveziDok();
    this._obVelikosti(ime);
  },

  zapri(ime) {
    const el = this.el(ime);
    el?.classList.remove('odprt', 'izbran');
    this.odprti = this.odprti.filter(i => i !== ime);
    this.shraniOdprte();
    Okna.osveziDok();
  },

  /** Ob zagonu odpremo okna, ki so bila odprta ob zadnjem obisku, v istem vrstnem redu. */
  obnovi() {
    const prej = [...this.odprti];
    this.odprti = [];
    prej.forEach(ime => this.odpri(ime));
  },

  _uporabiGeo(el, g) {
    el.classList.toggle('cel-zaslon', !!g.cel);
    if (g.cel) { el.style.left = el.style.top = el.style.width = el.style.height = ''; return; }

    Okna.vObmocje(g, 240, 160);
    Object.assign(el.style, { left: g.x + 'px', top: g.y + 'px', width: g.w + 'px', height: g.h + 'px' });
  },

  _omogoci(el, ime) {
    const g = () => this.geo[ime];
    // Geo objekt se ob "ponastavi" zamenja, zato ga vlečenje bere prek posrednika.
    const posrednik = {
      get x() { return g().x; }, set x(v) { g().x = v; },
      get y() { return g().y; }, set y(v) { g().y = v; },
      get w() { return g().w; }, set w(v) { g().w = v; },
      get h() { return g().h; }, set h(v) { g().h = v; },
    };
    el.addEventListener('pointerdown', () => Okna.vOspredje(el));
    Vleci.premik(el.querySelector('.prevzem-glava'), el, posrednik, () => this.shraniGeo(),
                 'button, .zetoni, select, input, label', () => !g().cel);
    const rocaj = el.querySelector('.prevzem-rocaj');
    if (rocaj) Vleci.velikost(rocaj, el, posrednik, () => this.shraniGeo(), 240, 160, null, () => !g().cel);

    el.querySelector('[data-zapri-prevzem]')?.addEventListener('click', () => this.zapri(ime));
    el.querySelector('[data-cel-zaslon]')?.addEventListener('click', () => this.preklopiCelZaslon(ime));
    el.querySelector('[data-ponastavi-okvir]')?.addEventListener('click', () => this.ponastaviGeo(ime));

    // Vsebina (kolo, junaki, velike številke) se prilagodi velikosti okna.
    new ResizeObserver(() => this._obVelikosti(ime)).observe(el);
  },

  _obVelikosti(ime) {
    const el = this.el(ime);
    if (!el?.classList.contains('odprt')) return;
    el.style.setProperty('--okno-h', el.clientHeight + 'px');
    if (ime === 'quest') Pustolovscina._razporedi();
    if (ime === 'zreb') Zreb.izrisKolesa();
  },

  /** Preklop med oknom in celim delovnim prostorom. */
  preklopiCelZaslon(ime) {
    const g = this.geo[ime];
    if (!g) return;
    g.cel = !g.cel;
    this._uporabiGeo(this.el(ime), g);
    this.shraniGeo();
    this._osveziGumbe(ime);
  },

  _osveziGumbe(ime) {
    const g = this.geo[ime], el = this.el(ime);
    const b = el.querySelector('[data-cel-zaslon]');
    if (b) {
      b.textContent = g.cel ? '❐' : '⛶';
      b.title = g.cel ? 'Pomanjšaj v okno' : 'Čez ves prostor';
    }
    el.querySelector('[data-ponastavi-okvir]')?.classList.toggle('skrit', !!g.cel);
  },

  /** Nazaj na privzeto velikost — če uporabnik okno "zgubi". */
  ponastaviGeo(ime) {
    this.geo[ime] = { ...this.privzetaGeo(ime), cel: false };
    this._uporabiGeo(this.el(ime), this.geo[ime]);
    this.shraniGeo();
    this._osveziGumbe(ime);
  },

  /** Zgornje okno (za tipko Escape). */
  zgornje() {
    return this.odprti
      .map(ime => ({ ime, z: +this.el(ime).style.zIndex || 0 }))
      .sort((a, b) => b.z - a.z)[0]?.ime || null;
  },
};

/* ------------------------------------------------------------------ *
 * PLOŠČA (nastavitve)
 * ------------------------------------------------------------------ */
const Plosca = {
  odpri() { $('#plosca').classList.add('odprt'); $('#zastor').classList.add('odprt'); },
  zapri() { $('#plosca').classList.remove('odprt'); $('#zastor').classList.remove('odprt'); },
};

/* ------------------------------------------------------------------ *
 * GLAVA — ura in šolski zvonec
 * ------------------------------------------------------------------ */
const DNEVI  = ['nedelja','ponedeljek','torek','sreda','četrtek','petek','sobota'];
const MESECI = ['januar','februar','marec','april','maj','junij','julij','avgust',
                'september','oktober','november','december'];

function osveziGlavo() {
  const d = new Date();
  $('#ura-t').textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  $('#ura-d').textContent = `${DNEVI[d.getDay()]}, ${d.getDate()}. ${MESECI[d.getMonth()]}`;

  const s = stanjeZvonca(d);
  const chip = $('#ura-chip');
  chip.classList.toggle('skrit', !s.prikazi);
  $('#ura-num').textContent  = s.num;
  $('#ura-rest').textContent = s.rest;
  $('#ura-num').style.color = s.odmor ? 'var(--brand-orange)' : 'var(--brand-blue-dk)';
}

/* ------------------------------------------------------------------ *
 * OZADJE
 * ------------------------------------------------------------------ */
async function uporabiOzadje(oz) {
  Stanje.ozadje = oz;
  const p = $('#platno');
  p.style.background = '';
  p.style.backgroundImage = '';
  p.classList.remove('vesolje');

  if (oz.tip === 'barva' || oz.tip === 'preliv') {
    p.style.background = oz.vrednost;
    if (oz.vesolje) p.classList.add('vesolje');
    nastaviBesediloNadOzadjem(oz.temno !== false);
  }

  if (oz.tip === 'slika') {
    const blob = await Slike.vzemi(oz.vrednost);
    if (blob) {
      p.style.backgroundImage = `url(${URL.createObjectURL(blob)})`;
      nastaviBesediloNadOzadjem(true);   // fotografije so praviloma temnejše od besedila
    } else {
      p.style.background = VESOLJE;      // slika je izginila iz shrambe
      p.classList.add('vesolje');
      nastaviBesediloNadOzadjem(true);
    }
  }
  shraniStanje();
}
