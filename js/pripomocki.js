/* =====================================================================
   Razredni zaslon — pripomočki
   Časovnik, besedilo, slika (semafor in kocka ukinjena 1. 12. 2026)
   ===================================================================== */
'use strict';

/* ------------------------------------------------------------------ *
 * ČASOVNIK — svoje okno; teče naprej, tudi ko je okno zaprto
 * ------------------------------------------------------------------ */
const Casovnik = {
  skupno: Shramba.beri('casSkupno', 300), ostalo: 0, tece: false, id: null, zvok: null,

  nastavi(minute) {
    this.ustavi();
    this.skupno = this.ostalo = Math.max(1, Math.round(minute * 60));
    Shramba.pisi('casSkupno', this.skupno);
    this.izris();
  },
  /** ±1 minuta, med tekom ali pred njim. */
  dodaj(minute) {
    const nova = Math.max(60, Math.min(99 * 60, this.ostalo + minute * 60));
    this.skupno = Math.max(this.skupno + (nova - this.ostalo), nova);
    this.ostalo = nova;
    this.izris();
  },
  preklopi() { this.tece ? this.ustavi() : this.zacni(); },

  zacni() {
    if (this.ostalo <= 0) this.ostalo = this.skupno;
    // AudioContext ustvarimo ob kliku — pozneje ga brskalnik ne bi dovolil
    if (!this.zvok) { try { this.zvok = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    this.tece = true;
    clearInterval(this.id);
    this.id = setInterval(() => {
      this.ostalo--;
      if (this.ostalo <= 0) { this.ostalo = 0; this.ustavi(); this.konec(); }
      this.izris();
    }, 1000);
    this.izris();
  },
  ustavi() { this.tece = false; clearInterval(this.id); this.izris(); },
  ponastavi() { this.ustavi(); this.ostalo = this.skupno; this.izris(); },

  konec() {
    obvesti('Čas je potekel!');
    Prevzem.odpri('casovnik');                  // če je bilo okno zaprto, se pokaže
    $('#cas-stevec').classList.add('konec');
    setTimeout(() => $('#cas-stevec').classList.remove('konec'), 6000);
    this.piskni();
  },
  piskni() {
    if (!this.zvok) return;
    try {
      [0, 0.25, 0.5].forEach(zamik => {
        const o = this.zvok.createOscillator(), g = this.zvok.createGain();
        o.connect(g); g.connect(this.zvok.destination);
        o.frequency.value = 880; o.type = 'sine';
        const t = this.zvok.currentTime + zamik;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        o.start(t); o.stop(t + 0.2);
      });
    } catch (e) {}
  },

  zapis(s) {
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  },
  izris() {
    const el = $('#cas-stevec');
    el.textContent = this.zapis(this.ostalo);
    el.classList.toggle('malo', this.ostalo <= 30 && this.ostalo > 0);
    $('#cas-napredek').style.width = (this.skupno ? this.ostalo / this.skupno * 100 : 0) + '%';
    const g = $('#cas-igraj');
    g.innerHTML = ikona(this.tece ? 'premor' : 'igraj') + (this.tece ? 'Premor' : 'Začni');
    g.setAttribute('aria-label', this.tece ? 'Premor' : 'Začni');
    $$('#cas-minute .zeton').forEach(z => z.classList.toggle('on', +z.dataset.min * 60 === this.skupno));
    Okna.osveziDok();
  },
};
Casovnik.ostalo = Casovnik.skupno;

/* ------------------------------------------------------------------ *
 * PRIPOMOČKI NA PLATNU
 * ------------------------------------------------------------------ */

/* --- Besedilo ---
   Navodila za uro: barve in marker, čez cel zaslon (pisava se sama poveča,
   da besedilo zapolni zaslon) in shranjena besedila, ki jih z enim klikom
   pripelješ nazaj. Shranjena so v istem Firebase kot povezave (vidna na vseh
   napravah), kopija ostane še na napravi, da delujejo tudi brez interneta. */

/** Barve za tablo: dobro berljive na belem tudi od zadaj. */
const BARVE_BESEDILA = [
  ['#23262F', 'Črna'], ['#D92D20', 'Rdeča'], ['#2266FF', 'Modra'],
  ['#1E9E3A', 'Zelena'], ['#E8740C', 'Oranžna'], ['#8B3FD9', 'Vijolična'],
];
const MARKER = '#FFE45C';

/** Shranjeno besedilo vsebuje le barve, marker, podčrtano in vrstice — nič drugega. */
function ocistiBesedilo(html) {
  const t = document.createElement('template');
  t.innerHTML = String(html || '');
  const DOVOLJENE = new Set(['B', 'STRONG', 'U', 'SPAN', 'FONT', 'DIV', 'P', 'BR', 'UL', 'OL', 'LI']);
  const SLOGI = ['color', 'background-color', 'text-decoration', 'text-decoration-line'];
  const obdelaj = el => {
    [...el.children].forEach(c => {
      obdelaj(c);
      if (!DOVOLJENE.has(c.tagName)) { c.replaceWith(...c.childNodes); return; }
      const barva = c.tagName === 'FONT' ? c.getAttribute('color') : null;
      const slog = SLOGI.map(s => [s, c.style.getPropertyValue(s)]).filter(([, v]) => v);
      [...c.attributes].forEach(a => c.removeAttribute(a.name));
      slog.forEach(([s, v]) => c.style.setProperty(s, v));
      if (barva) c.setAttribute('color', barva);
    });
  };
  obdelaj(t.content);
  const d = document.createElement('div');
  d.appendChild(t.content);
  return d.innerHTML;
}

/** Shranjeno za pozneje: v Firebase (vidno na vseh napravah), kopija na napravi.
    Brez interneta se shrani le na napravo in gre gor ob naslednjem nalaganju.
    pripravi(podatki) vrne polja, ki se shranijo poleg imena. */
function oblacnaShramba(pot, kljuc, pripravi) {
  return {
    URL: 'https://brihta-455eb-default-rtdb.europe-west1.firebasedatabase.app/' + pot,
    seznam: Shramba.beri(kljuc, []),                 // [{id, ime, …, ts}]

    _shraniLokalno() { Shramba.pisi(kljuc, this.seznam); },
    _uredi() { this.seznam.sort((a, b) => a.ime.localeCompare(b.ime, 'sl')); },

    async nalozi() {
      try {
        const r = await fetch(`${this.URL}.json`, { cache: 'no-store' });
        if (!r.ok) throw new Error(r.status);
        const podatki = await r.json() || {};
        const lokalna = this.seznam.filter(x => x.lokalno);
        this.seznam = Object.entries(podatki).map(([id, v]) => ({ id, ...v }));
        for (const x of lokalna) await this.dodaj(x.ime, x);
      } catch (_) { /* brez interneta: ostane kopija na napravi */ }
      this._uredi();
      this._shraniLokalno();
      return this.seznam;
    },

    async dodaj(ime, podatki) {
      const zapis = { ime, ...pripravi(podatki), ts: Date.now() };
      try {
        const r = await fetch(`${this.URL}.json`, { method: 'POST',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(zapis) });
        if (!r.ok) throw new Error(r.status);
        zapis.id = (await r.json()).name;
      } catch (_) { zapis.id = 'l-' + novId(); zapis.lokalno = true; }
      this.seznam.push(zapis);
      this._uredi();
      this._shraniLokalno();
      return zapis;
    },

    najdi(ime) {
      const k = ime.trim().toLocaleLowerCase('sl');
      return this.seznam.find(x => x.ime.trim().toLocaleLowerCase('sl') === k);
    },

    /** Obstoječi zapis dobi novo vsebino (isti id, ime ostane). */
    async zamenjaj(id, ime, podatki) {
      const zapis = { ime, ...pripravi(podatki), ts: Date.now() };
      if (!id.startsWith('l-')) {
        try {
          const r = await fetch(`${this.URL}/${encodeURIComponent(id)}.json`, { method: 'PUT',
            headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(zapis) });
          if (!r.ok) throw new Error(r.status);
        } catch (_) { return null; }
      }
      const nov = { id, ...zapis, ...(id.startsWith('l-') ? { lokalno: true } : {}) };
      this.seznam = this.seznam.map(x => x.id === id ? nov : x);
      this._shraniLokalno();
      return nov;
    },

    /** Shrani pod imenom; če to ime že obstaja, vpraša in ga prepiše.
        Vrne { zapis, prepisano } ali null, če se ne shrani. */
    async shraniZImenom(ime, podatki) {
      await this.nalozi();                         // imena z vseh naprav
      const obst = this.najdi(ime);
      if (obst) {
        if (!confirm(`»${obst.ime}« že obstaja med shranjenimi.\n\nV redu = prepiši ga s to različico\nPrekliči = ne shrani (lahko izbereš drugo ime)`)) return null;
        const zapis = await this.zamenjaj(obst.id, obst.ime, podatki);
        if (!zapis) { obvesti('Ni povezave — prepisati ni bilo mogoče. Poskusi znova.'); return null; }
        return { zapis, prepisano: true };
      }
      return { zapis: await this.dodaj(ime, podatki), prepisano: false };
    },

    async brisi(id) {
      if (!id.startsWith('l-')) {
        try {
          const r = await fetch(`${this.URL}/${encodeURIComponent(id)}.json`, { method: 'DELETE' });
          if (!r.ok) throw new Error(r.status);
        } catch (_) { obvesti('Brez povezave — ni bilo mogoče izbrisati.'); return false; }
      }
      this.seznam = this.seznam.filter(x => x.id !== id);
      this._shraniLokalno();
      return true;
    },
  };
}

const ShranjenaBesedila = oblacnaShramba('brihta_besedila', 'besedilaShranjena',
  p => ({ html: ocistiBesedilo(typeof p === 'string' ? p : p.html) }));

Platno.registriraj('besedilo', {
  naslov: 'Besedilo',
  velikost: [460, 280],
  celZaslon: true,
  izris(telo, zapis) {
    const p = zapis.podatki;
    p.velikost = p.velikost || 28;
    telo.classList.add('bes-telo');
    telo.innerHTML = `
      <div class="besedilo-orodja">
        <button class="mini manj" title="Manjša pisava" aria-label="Manjša pisava">${ikona('minus')}</button>
        <button class="mini vec"  title="Večja pisava" aria-label="Večja pisava">${ikona('plus')}</button>
        <span class="bes-loc"></span>
        ${BARVE_BESEDILA.map(([b, ime]) =>
          `<button class="bes-barva" data-barva="${b}" style="--b:${b}" title="${ime} (označi besedilo)" aria-label="${ime}"></button>`).join('')}
        <button class="mini bes-marker" title="Marker (označi besedilo)" aria-label="Marker">${ikona('marker')}</button>
        <button class="mini bes-podcrtaj" title="Podčrtaj" aria-label="Podčrtaj"><u>U</u></button>
        <span class="bes-loc"></span>
        <button class="mini bes-alineje" title="Alineje (označi vrstice)" aria-label="Alineje">${ikona('seznam')}</button>
        <button class="mini bes-stevilke" title="Oštevilčen seznam 1. 2. 3. (označi vrstice)" aria-label="Oštevilčen seznam">${ikona('stevilke')}</button>
        <button class="mini bes-pocisti" title="Odstrani barvo in marker" aria-label="Odstrani barvo">${ikona('radirka')}</button>
        <span class="bes-loc"></span>
        <button class="mini bes-shrani" title="Shrani to besedilo za pozneje" aria-label="Shrani besedilo">${ikona('zaznamek')}</button>
        <button class="mini bes-odpri" title="Shranjena besedila" aria-label="Shranjena besedila">${ikona('mapa')}</button>
      </div>
      <div class="pw-besedilo" contenteditable="true" spellcheck="false"
           data-prazno="Klikni in napiši navodila za uro…"></div>
      <div class="bes-knjiznica skrit" role="dialog" aria-label="Shranjena besedila">
        <div class="bes-knjiznica-glava"><b>Shranjena besedila</b>
          <button class="mini bes-knjiznica-zapri" aria-label="Zapri">${ikona('zapri')}</button></div>
        <ul class="bes-seznam"></ul>
      </div>`;

    const bes = telo.querySelector('.pw-besedilo');
    if (p.html != null) bes.innerHTML = ocistiBesedilo(p.html);
    else bes.innerText = p.besedilo || '';          // starejša besedila: le golo besedilo
    bes.style.fontSize = p.velikost + 'px';

    const shrani = () => {
      // prazno polje naj bo res prazno, da se pokaže namig
      if (!bes.textContent.trim() && !bes.querySelector('br + br')) bes.innerHTML = '';
      p.html = bes.innerHTML;
      p.besedilo = bes.innerText;
      shraniStanje();
      if (zapis.el?.classList.contains('cel-zaslon')) prilagodi();
    };
    bes.addEventListener('input', shrani);

    /* --- pisava: v oknu shranjena velikost, čez cel zaslon največja, ki gre --- */
    let celaVelikost = null;
    const prilagodi = () => {
      if (!bes.textContent.trim()) { bes.style.fontSize = '64px'; return; }
      let lo = 16, hi = 400;
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        bes.style.fontSize = m + 'px';
        if (bes.scrollHeight <= bes.clientHeight + 1 && bes.scrollWidth <= bes.clientWidth + 1) lo = m; else hi = m;
      }
      celaVelikost = lo;
      bes.style.fontSize = lo + 'px';
    };
    zapis.prilagodiCelZaslon = cel => {
      if (cel) requestAnimationFrame(() => requestAnimationFrame(prilagodi));
      else { celaVelikost = null; bes.style.fontSize = p.velikost + 'px'; }
    };
    const spremeni = d => {
      if (zapis.el?.classList.contains('cel-zaslon') && celaVelikost) {
        celaVelikost = Math.max(16, celaVelikost + d * 4);
        bes.style.fontSize = celaVelikost + 'px';
        return;
      }
      p.velikost = Math.min(96, Math.max(12, p.velikost + d));
      bes.style.fontSize = p.velikost + 'px';
      shraniStanje();
    };
    telo.querySelector('.manj').addEventListener('click', () => spremeni(-3));
    telo.querySelector('.vec').addEventListener('click',  () => spremeni(+3));

    /* --- barve: izbor v besedilu ostane, ko klikneš gumb --- */
    let izbor = null;
    document.addEventListener('selectionchange', () => {
      const s = getSelection();
      if (s.rangeCount && bes.contains(s.getRangeAt(0).commonAncestorContainer)) izbor = s.getRangeAt(0).cloneRange();
    });
    const orodja = telo.querySelector('.besedilo-orodja');
    orodja.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    const ukaz = (ime, vrednost = null) => {
      bes.focus();
      if (izbor) { const s = getSelection(); s.removeAllRanges(); s.addRange(izbor); }
      document.execCommand('styleWithCSS', false, true);
      document.execCommand(ime, false, vrednost);
      shrani();
    };
    const imaIzbor = () => izbor && !izbor.collapsed;
    telo.querySelectorAll('.bes-barva').forEach(g => g.addEventListener('click', () => {
      // brez izbora: barva velja za to, kar napišeš naprej
      ukaz('foreColor', g.dataset.barva);
    }));
    telo.querySelector('.bes-marker').addEventListener('click', () => {
      if (!imaIzbor()) { obvesti('Najprej označi besedilo, ki ga želiš pobarvati z markerjem.'); return; }
      ukaz('hiliteColor', MARKER);
    });
    telo.querySelector('.bes-podcrtaj').addEventListener('click', () => ukaz('underline'));
    /* seznami: označene vrstice (ali vrstica s kazalko) postanejo alineje ali 1. 2. 3.;
       prazne vrstice vmes ne dobijo svoje alineje. Enter v seznamu doda novo alinejo,
       dvakrat Enter konča seznam. */
    const seznam = ukazIme => {
      ukaz(ukazIme);
      bes.querySelectorAll('li').forEach(li => { if (!li.textContent.trim()) li.remove(); });
      bes.querySelectorAll('ul, ol').forEach(l => { if (!l.children.length) l.remove(); });
      shrani();
    };
    telo.querySelector('.bes-alineje').addEventListener('click', () => seznam('insertUnorderedList'));
    telo.querySelector('.bes-stevilke').addEventListener('click', () => seznam('insertOrderedList'));
    telo.querySelector('.bes-pocisti').addEventListener('click', () => {
      if (!imaIzbor()) { obvesti('Označi besedilo, ki mu želiš odstraniti barvo.'); return; }
      ukaz('removeFormat');
    });

    /* --- shranjena besedila --- */
    const knjiznica = telo.querySelector('.bes-knjiznica');
    const seznamEl = telo.querySelector('.bes-seznam');
    const izrisiSeznam = () => {
      const s = ShranjenaBesedila.seznam;
      seznamEl.innerHTML = s.length ? s.map(x => `
        <li class="bes-postavka">
          <button class="bes-vstavi" data-id="${ubezi(x.id)}">
            <b>${ubezi(x.ime)}</b><span>${ubezi((() => { const d = document.createElement('div');
              d.innerHTML = x.html; return d.textContent.replace(/\s+/g, ' ').slice(0, 90); })())}</span>
          </button>
          <button class="mini bes-izbrisi" data-id="${ubezi(x.id)}" title="Izbriši" aria-label="Izbriši ${ubezi(x.ime)}">${ikona('pospravi')}</button>
        </li>`).join('')
        : `<li class="namig">Še ni shranjenih besedil. Napiši navodilo in klikni ${ikona('zaznamek', 'class="ikona-v-besedilu"')} (Shrani).</li>`;
    };
    const odpriKnjiznico = async () => {
      // premajhno okno se poveča, da je seznam berljiv
      if (!zapis.el.classList.contains('cel-zaslon') && (zapis.w < 440 || zapis.h < 340)) {
        zapis.w = Math.max(zapis.w, 440); zapis.h = Math.max(zapis.h, 340);
        Okna.vObmocje(zapis, 180, 120);
        Object.assign(zapis.el.style, { left: zapis.x + 'px', top: zapis.y + 'px', width: zapis.w + 'px', height: zapis.h + 'px' });
        shraniStanje();
      }
      knjiznica.style.top = (orodja.offsetTop + orodja.offsetHeight + 4) + 'px';
      izrisiSeznam();
      knjiznica.classList.remove('skrit');
      await ShranjenaBesedila.nalozi();
      if (!knjiznica.classList.contains('skrit')) izrisiSeznam();
    };
    telo.querySelector('.bes-odpri').addEventListener('click', () =>
      knjiznica.classList.contains('skrit') ? odpriKnjiznico() : knjiznica.classList.add('skrit'));
    telo.querySelector('.bes-knjiznica-zapri').addEventListener('click', () => knjiznica.classList.add('skrit'));

    telo.querySelector('.bes-shrani').addEventListener('click', async () => {
      if (!bes.textContent.trim()) { obvesti('Najprej napiši besedilo, ki ga želiš shraniti.'); return; }
      // če je besedilo prišlo iz shranjenih (ali je že bilo shranjeno), je predlog isto ime → prepis
      const predlog = p.shranjenoIme || bes.innerText.trim().split('\n')[0].slice(0, 50);
      const ime = (prompt('Ime shranjenega besedila (npr. »Navodila za delo v skupinah«):', predlog) || '').trim();
      if (!ime) return;
      const r = await ShranjenaBesedila.shraniZImenom(ime.slice(0, 80), bes.innerHTML);
      if (!r) return;
      p.shranjenoIme = r.zapis.ime; shraniStanje();
      obvesti(r.prepisano ? `»${r.zapis.ime}« posodobljeno.` : r.zapis.lokalno ? `»${ime}« shranjeno na tej napravi.` : `»${ime}« shranjeno — najdeš ga na vseh napravah.`);
      if (!knjiznica.classList.contains('skrit')) izrisiSeznam();
    });

    seznamEl.addEventListener('click', async e => {
      const izb = e.target.closest('.bes-izbrisi');
      if (izb) {
        const x = ShranjenaBesedila.seznam.find(y => y.id === izb.dataset.id);
        if (x && confirm(`Izbrišem shranjeno besedilo »${x.ime}«?`) && await ShranjenaBesedila.brisi(x.id)) izrisiSeznam();
        return;
      }
      const v = e.target.closest('.bes-vstavi');
      if (!v) return;
      const x = ShranjenaBesedila.seznam.find(y => y.id === v.dataset.id);
      if (!x) return;
      knjiznica.classList.add('skrit');
      // prazno okno se napolni; če v njem že piše kaj, se odpre novo okno
      if (!bes.textContent.trim()) { bes.innerHTML = ocistiBesedilo(x.html); p.shranjenoIme = x.ime; shrani(); }
      else Platno.dodaj('besedilo', { html: ocistiBesedilo(x.html), velikost: p.velikost, shranjenoIme: x.ime });
    });
  },
  obCelZaslon(zapis, cel) { zapis.prilagodiCelZaslon?.(cel); },
});

// čez cel zaslon: ob spremembi velikosti zaslona pisava znova zapolni prostor
window.addEventListener('resize', () => Stanje.platno.forEach(z => {
  if (z.tip === 'besedilo' && z.el?.classList.contains('cel-zaslon')) z.prilagodiCelZaslon?.(true);
}));

/* --- Slika --- */
Platno.registriraj('slika', {
  naslov: 'Slika',
  velikost: [340, 260],
  celZaslon: true,
  izris(telo, zapis) {
    const p = zapis.podatki;
    telo.innerHTML = `<div class="pw-slika"></div>`;
    const polje = telo.querySelector('.pw-slika');

    const pokazi = blob => {
      const img = document.createElement('img');
      img.src = URL.createObjectURL(blob);
      img.alt = 'Slika na platnu';
      polje.innerHTML = ''; polje.appendChild(img);
      return img;
    };

    /** Nova vsebina okna (iz datoteke ali odložišča); stara slika gre iz shrambe.
        prilagodi: okno dobi obliko slike — za posnetke zaslona, npr. urnik. */
    zapis.nastaviSliko = async (blob, prilagodi = false) => {
      if (blob.size > 8 * 1024 * 1024) { obvesti('Slika je prevelika (največ 8 MB).'); return; }
      if (p.slikaId) Slike.brisi(p.slikaId);
      p.slikaId = novId();
      await Slike.shrani(p.slikaId, blob);
      shraniStanje();
      const img = pokazi(blob);
      if (!prilagodi) return;
      await img.decode().catch(() => {});
      const o = Okna.obmocje();
      const razmerje = img.naturalWidth / Math.max(1, img.naturalHeight);
      let w = Math.min(img.naturalWidth + 24, o.w * 0.9), h = w / razmerje + 50;
      if (h > o.h * 0.9) { h = o.h * 0.9; w = (h - 50) * razmerje; }
      // povečano okno na sredino delovnega prostora (med doki, pod glavo)
      Object.assign(zapis, { w: Math.round(w), h: Math.round(h),
        x: Math.round(o.x + (o.w - w) / 2), y: Math.round(o.y + (o.h - h) / 2) });
      Okna.vObmocje(zapis, 180, 120);
      Object.assign(zapis.el.style, { left: zapis.x + 'px', top: zapis.y + 'px', width: zapis.w + 'px', height: zapis.h + 'px' });
      shraniStanje();
    };

    if (p.slikaId) {
      Slike.vzemi(p.slikaId).then(b => b ? pokazi(b) : polje.innerHTML =
        `<p class="namig">Slike ni več v shrambi.</p>`);
    } else {
      polje.innerHTML = `
        <div class="pw-slika-prazno">
          <label class="gumb gumb-s" style="cursor:pointer;">
            ${ikona('slika')} Izberi sliko
            <input type="file" accept="image/*" hidden>
          </label>
          <button class="gumb gumb-s pw-prilepi">Prilepi</button>
          <p class="namig">ali posnetek zaslona prilepi s ⌘V / Ctrl+V</p>
        </div>`;
      polje.querySelector('input').addEventListener('change', e => {
        if (e.target.files[0]) zapis.nastaviSliko(e.target.files[0]);
      });
      polje.querySelector('.pw-prilepi').addEventListener('click', async () => {
        try {
          for (const kos of await navigator.clipboard.read()) {
            const tip = kos.types.find(t => t.startsWith('image/'));
            if (tip) { zapis.nastaviSliko(await kos.getType(tip), true); return; }
          }
          obvesti('V odložišču ni slike — najprej naredi posnetek zaslona.');
        } catch (_) {
          obvesti('Brskalnik ne dovoli branja odložišča — pritisni ⌘V / Ctrl+V.');
        }
      });
    }
  },
  obBrisu(zapis) { if (zapis.podatki.slikaId) Slike.brisi(zapis.podatki.slikaId); },
});
