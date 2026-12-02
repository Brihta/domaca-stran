/* =====================================================================
   Razredni zaslon — večja orodja
   Anketa · miselni vzorec
   ===================================================================== */
'use strict';

/* ==================================================================== *
 * ANKETA (ročna)
 * Brez zaledja: učitelj tapka števce, stolpci rastejo.
 * ==================================================================== */
const BARVE_ANKETE = ['#2266FF', '#55A51C', '#E09900', '#E23B26', '#7A4FBF', '#0FA3A3'];

Platno.registriraj('anketa', {
  naslov: 'Anketa',
  velikost: [340, 300],

  izris(telo, zapis) {
    const p = zapis.podatki;
    if (!p.vprasanje) p.vprasanje = 'Kako vam je šlo?';
    p.pisava = p.pisava || 1;                      // povečava pisave, da se vidi od daleč
    if (!p.moznosti) p.moznosti = [
      { ime: 'Lahko',  st: 0 },
      { ime: 'V redu', st: 0 },
      { ime: 'Težko',  st: 0 },
    ];

    telo.innerHTML = `
      <div class="anketa-vprasanje" contenteditable="true" spellcheck="false"
           data-prazno="Vpiši vprašanje…"></div>
      <div class="anketa-vrstice"></div>
      <div class="anketa-noga">
        <button class="mini a-dodaj" aria-label="Dodaj odgovor">+</button>
        <button class="mini a-manj" aria-label="Odstrani zadnji odgovor">−</button>
        <span style="flex:1"></span>
        <button class="mini a-pisava" data-d="-1" title="Manjša pisava" aria-label="Manjša pisava"><small>A</small>−</button>
        <button class="mini a-pisava" data-d="1"  title="Večja pisava"  aria-label="Večja pisava">A+</button>
        <button class="mini a-nic" aria-label="Ponastavi štetje">0</button>
      </div>`;

    const pisava = () => telo.style.setProperty('--ap', p.pisava);
    pisava();
    telo.querySelectorAll('.a-pisava').forEach(b => b.addEventListener('click', () => {
      p.pisava = Math.round(Math.min(3, Math.max(0.8, p.pisava + b.dataset.d * 0.2)) * 10) / 10;
      pisava(); shraniStanje();
    }));

    const vpr = telo.querySelector('.anketa-vprasanje');
    vpr.textContent = p.vprasanje;
    vpr.addEventListener('input', () => { p.vprasanje = vpr.textContent; shraniStanje(); });

    const risi = () => {
      const najvec = Math.max(1, ...p.moznosti.map(m => m.st));
      telo.querySelector('.anketa-vrstice').innerHTML = p.moznosti.map((m, i) => `
        <div class="anketa-vrstica" data-i="${i}">
          <span class="anketa-ime" contenteditable="true" spellcheck="false">${ubezi(m.ime)}</span>
          <div class="anketa-stolpec">
            <div class="anketa-polnilo" style="width:${(m.st / najvec) * 100}%;
                 background:${BARVE_ANKETE[i % BARVE_ANKETE.length]}"></div>
          </div>
          <span class="anketa-st">${m.st}</span>
          <button class="anketa-manj" aria-label="Odštej pri ${ubezi(m.ime)}">−</button>
        </div>`).join('');

      telo.querySelectorAll('.anketa-vrstica').forEach(v => {
        const i = +v.dataset.i;
        // klik kamorkoli po vrstici prišteje — hitro med uro
        v.addEventListener('click', e => {
          if (e.target.closest('.anketa-manj') || e.target.closest('[contenteditable]')) return;
          p.moznosti[i].st++; shraniStanje(); risi();
        });
        v.querySelector('.anketa-manj').addEventListener('click', () => {
          p.moznosti[i].st = Math.max(0, p.moznosti[i].st - 1); shraniStanje(); risi();
        });
        const ime = v.querySelector('.anketa-ime');
        ime.addEventListener('input', () => { p.moznosti[i].ime = ime.textContent; shraniStanje(); });
      });
    };

    telo.querySelector('.a-dodaj').addEventListener('click', () => {
      if (p.moznosti.length >= 6) { obvesti('Največ šest odgovorov.'); return; }
      p.moznosti.push({ ime: 'Odgovor ' + (p.moznosti.length + 1), st: 0 });
      shraniStanje(); risi();
    });
    telo.querySelector('.a-manj').addEventListener('click', () => {
      if (p.moznosti.length <= 2) { obvesti('Vsaj dva odgovora.'); return; }
      p.moznosti.pop(); shraniStanje(); risi();
    });
    telo.querySelector('.a-nic').addEventListener('click', () => {
      p.moznosti.forEach(m => m.st = 0); shraniStanje(); risi();
    });

    risi();
  },
});

/* ==================================================================== *
 * MISELNI VZOREC
 * Brez posebnih načinov, vse z roko:
 *  · dvoklik (dvojni dotik) na prazno → nova ideja, takoj pišeš
 *  · klik na idejo → pišeš · povleci idejo → premik
 *  · povleci modri krogec ● z ideje na drugo idejo → povezava;
 *    spusti na prazno → nova povezana ideja; klik na krogec → nova ideja ob njej
 *  · Tab med pisanjem → nova povezana ideja, Enter → konec
 *  · klik na črto → povezava izbrisana · prazna ideja izgine sama
 * ==================================================================== */
const BARVE_VOZLISC = ['#2266FF', '#55A51C', '#E09900', '#E23B26', '#7A4FBF', '#0FA3A3', '#C2185B'];
/** Izbor v orodni vrstici ideje: barve vej + rjava, siva, črna. */
const PALETA_VOZLISC = ['#E23B26', '#F2711C', '#E09900', '#55A51C', '#0FA3A3', '#2266FF', '#7A4FBF', '#C2185B', '#8B5A2B', '#6B7280', '#23262F'];
const PALETA_PISAVE = ['#23262F', '#FFFFFF', '#E23B26', '#E09900', '#55A51C', '#2266FF', '#7A4FBF', '#C2185B'];

const Miselni = {
  vozlisca: Shramba.beri('miselniVozlisca', []),   // [{id,x,y,besedilo,barva}]
  povezave: Shramba.beri('miselniPovezave', []),   // [[id1,id2]]
  izbran: null,
  _el: {},                                         // id → element vozlišča
  m: 1,                                            // povečava na celem zaslonu
  cel: false,
  _baza: null,                                     // velikost polja pred celim zaslonom

  shrani() {
    Shramba.pisi('miselniVozlisca', this.vozlisca);
    Shramba.pisi('miselniPovezave', this.povezave);
  },

  polje() { return $('#miselni-polje'); },
  /** Sloj z idejami in črtami; na celem zaslonu se poveča (ideje ostanejo na svojih mestih). */
  sloj() { return $('#miselni-sloj'); },
  _o: { x: 0, y: 0 },                              // zamik pogleda (v enotah vzorca)
  zoom: Shramba.beri('miselniPogled', null)?.zoom || 1,   // povečava, ki jo izbereš (− / + / kolešček / prsta)
  pan: Shramba.beri('miselniPogled', null)?.pan || { x: 0, y: 0 },   // premik pogleda (vlečenje praznega polja)
  /** Privzeti pogled (100 %, nepremaknjen, v oknu): le tu ideje ostanejo znotraj polja. */
  _prost() { return !this.cel && this.zoom === 1 && !this.pan.x && !this.pan.y; },
  /** Viden del vzorca v enotah vzorca. */
  _min() { return { x: -this._o.x, y: -this._o.y }; },
  _w() { return -this._o.x + this.polje().clientWidth / this.m; },
  _h() { return -this._o.y + this.polje().clientHeight / this.m; },
  /** Točka miške v koordinatah idej (upošteva povečavo). */
  _tocka(e) {
    const r = this.sloj().getBoundingClientRect();
    return { x: (e.clientX - r.left) / this.m, y: (e.clientY - r.top) / this.m };
  },

  /** Nova ideja na (x, y) = sredina ideje v koordinatah polja. */
  dodajNa(x, y, { od = null, pisi = true, slika = null } = {}) {
    const st = this.vozlisca.length;
    const v = { id: novId(), x: 0, y: 0, besedilo: '', barva: this._barvaZaNovo(od, st) };
    if (slika) { Object.assign(v, slika); pisi = false; }
    this.vozlisca.push(v);
    if (od) this.povezave.push([od, v.id]);
    this.izris();
    const el = this._el[v.id];
    v.x = x - el.offsetWidth / 2; v.y = y - el.offsetHeight / 2;
    this._omeji(v, el);
    this.izrisCrt();
    this.shrani();
    if (pisi) this.uredi(v.id, true);
    return v;
  },

  /** Gumb »Dodaj idejo«: ob izbrani ideji, sicer na sredino ali na prosto. */
  dodaj() {
    if (this.izbran && this.vozlisca.some(v => v.id === this.izbran)) return this.dodajOtroka(this.izbran);
    const p = this.polje();
    if (!this.vozlisca.length) return this.dodajNa((this._min().x + this._w()) / 2, (this._min().y + this._h()) / 2);
    // prvo prosto mesto v mreži
    const mn = this._min();
    for (let vr = 0; vr < 8; vr++) for (let st = 0; st < 8; st++) {
      const x = mn.x + 90 + st * 170, y = mn.y + 50 + vr * 90;
      if (x > this._w() - 60 || y > this._h() - 30) continue;
      if (!this._zasedeno(x, y)) return this.dodajNa(x, y);
    }
    return this.dodajNa((this._min().x + this._w()) / 2 + (Math.random() - .5) * 80, (this._min().y + this._h()) / 2 + (Math.random() - .5) * 60);
  },

  /** Nova ideja, povezana s starševsko, na prosto mesto okoli nje. */
  /** Barva nove ideje: veja osrednje ideje dobi svojo, še neuporabljeno barvo; sicer barvo starša. */
  _barvaZaNovo(od, st) {
    if (!od) return BARVE_VOZLISC[st % BARVE_VOZLISC.length];
    const stars = this.vozlisca.find(z => z.id === od);
    if (!stars) return BARVE_VOZLISC[0];
    if (this._sredisce(od) !== od) return stars.barva;
    const sosedje = this.povezave.filter(p => p.includes(od)).map(p => p[0] === od ? p[1] : p[0]);
    const zasedene = [stars.barva, ...sosedje.map(s => this.vozlisca.find(z => z.id === s)?.barva)];
    const prosta = BARVE_VOZLISC.filter(b => b !== stars.barva)
      .sort((a, b) => zasedene.filter(x => x === a).length - zasedene.filter(x => x === b).length);
    return prosta[0];
  },

  /** Osrednja ideja skupine, v kateri je id (od nje so vse druge najbližje). */
  _sredisce(id) {
    const sosedje = {};
    this.vozlisca.forEach(v => { sosedje[v.id] = []; });
    this.povezave.forEach(([a, b]) => { if (sosedje[a] && sosedje[b]) { sosedje[a].push(b); sosedje[b].push(a); } });
    if (!sosedje[id]) return null;
    const bfs = od => {
      const razd = { [od]: 0 }, vrsta = [od];
      while (vrsta.length) {
        const x = vrsta.shift();
        for (const y of sosedje[x]) if (razd[y] === undefined) { razd[y] = razd[x] + 1; vrsta.push(y); }
      }
      return razd;
    };
    const skupina = Object.keys(bfs(id));
    const red = this.vozlisca.map(v => v.id);
    return skupina.map(x => ({ x, ecc: Math.max(...Object.values(bfs(x))), st: sosedje[x].length }))
      .sort((a, b) => a.ecc - b.ecc || b.st - a.st || red.indexOf(a.x) - red.indexOf(b.x))[0].x;
  },

  dodajOtroka(id, opcije = {}) {
    const v = this.vozlisca.find(z => z.id === id), el = this._el[id];
    if (!v || !el) return;
    const cx = v.x + el.offsetWidth / 2, cy = v.y + el.offsetHeight / 2;
    const r = Math.max(170, el.offsetWidth + 50, opcije.slika ? el.offsetWidth / 2 + (opcije.slika.sw || 180) / 2 + 60 : 0);
    // kot proč od drugih povezav, da se veje ne križajo
    const sosedje = this.povezave.filter(p => p.includes(id)).map(p => p[0] === id ? p[1] : p[0]);
    const koti = [0, 45, -45, 90, -90, 135, -135, 180, 22, -22, 67, -67, 112, -112, 157, -157];
    for (const k of koti) {
      const rad = k * Math.PI / 180, x = cx + Math.cos(rad) * r, y = cy + Math.sin(rad) * r * .62;
      const p = this.polje();
      const mn = this._min();
      if (x < mn.x + 60 || y < mn.y + 26 || x > this._w() - 60 || y > this._h() - 26) continue;
      if (!this._zasedeno(x, y) && !sosedje.some(s => this._blizu(s, x, y))) return this.dodajNa(x, y, { od: id, ...opcije });
    }
    return this.dodajNa(cx + r * .7, cy + 70, { od: id, ...opcije });
  },

  _zasedeno(x, y) { return this.vozlisca.some(v => this._blizu(v.id, x, y)); },
  _blizu(id, x, y) {
    const v = this.vozlisca.find(z => z.id === id), el = this._el[id];
    if (!v || !el) return false;
    return Math.abs(v.x + el.offsetWidth / 2 - x) < el.offsetWidth / 2 + 70 && Math.abs(v.y + el.offsetHeight / 2 - y) < el.offsetHeight / 2 + 30;
  },
  _omeji(v, el) {
    const p = this.polje();
    if (this._prost()) {
      v.x = Math.round(Math.min(Math.max(0, v.x), Math.max(0, this._w() - el.offsetWidth)));
      v.y = Math.round(Math.min(Math.max(0, v.y), Math.max(0, this._h() - el.offsetHeight)));
    } else { v.x = Math.round(v.x); v.y = Math.round(v.y); }
    el.style.left = v.x + 'px'; el.style.top = v.y + 'px';
  },

  odstrani(id) {
    this.vozlisca = this.vozlisca.filter(v => v.id !== id);
    this.povezave = this.povezave.filter(([a, b]) => a !== id && b !== id);
    if (this.izbran === id) this.izbran = null;
    this.shrani(); this.izris();
  },

  povezi(a, b) {
    if (a === b) return;
    if (this.povezave.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) {
      obvesti('Ideji sta že povezani. Klik na črto povezavo izbriše.'); return;
    }
    this.povezave.push([a, b]);
    this.shrani(); this.izrisCrt(); this._znacka();
  },

  odstraniPovezavo(i) {
    this.povezave.splice(i, 1);
    this.shrani(); this.izrisCrt(); this._znacka();
  },

  pocisti() {
    if (this.vozlisca.length && !confirm('Izbrišem cel miselni vzorec?')) return;
    this.vozlisca = []; this.povezave = []; this.izbran = null; this._nastaviIme(null);
    this.shrani(); this.izris();
  },

  izberi(id) {
    this.izbran = id;
    Object.entries(this._el).forEach(([k, el]) => el.classList.toggle('izbran', k === id));
    this._orodna();
  },

  /** Urejanje besedila ideje; nova (prazna) ideja izgine, če ostane prazna. */
  uredi(id, oznaciVse = false) {
    const el = this._el[id], v = this.vozlisca.find(z => z.id === id);
    if (!el || !v) return;
    this.izberi(id);
    const bes = el.querySelector('.mv-besedilo');
    el.classList.add('pisem');
    bes.contentEditable = 'true';
    bes.focus();
    const r = document.createRange();
    r.selectNodeContents(bes);
    if (!oznaciVse) r.collapse(false);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  },

  _koncajUrejanje(el, v) {
    const bes = el.querySelector('.mv-besedilo');
    if (bes.contentEditable !== 'true') return;
    bes.contentEditable = 'false';
    el.classList.remove('pisem');
    v.besedilo = bes.innerText.trim();
    if (!v.besedilo && !v.slika) {
      // prazna ideja izgine; brez ponovnega izrisa, da klik na drugo idejo deluje
      this.vozlisca = this.vozlisca.filter(z => z.id !== v.id);
      this.povezave = this.povezave.filter(([a, b]) => a !== v.id && b !== v.id);
      if (this.izbran === v.id) this.izbran = null;
      el.remove(); delete this._el[v.id];
      this.shrani(); this.izrisCrt(); this._znacka();
      return;
    }
    bes.textContent = v.besedilo;
    this.shrani(); this.izrisCrt();
  },

  _znacka() {
    $('#miselni-znacka').textContent = `${this.vozlisca.length} idej · ${this.povezave.length} povezav`;
  },

  izris() {
    const polje = this.sloj();
    polje.querySelectorAll('.mv-vozlisce').forEach(e => e.remove());
    this._el = {};

    this.vozlisca.forEach(v => {
      const el = document.createElement('div');
      el.className = 'mv-vozlisce' + (this.izbran === v.id ? ' izbran' : '') + (v.polno ? ' polno' : '') + (v.slika ? ' ima-sliko' : '');
      el.dataset.id = v.id;
      el.style.cssText = `left:${v.x}px; top:${v.y}px; --vb:${v.barva}` + (v.barvaBesedila ? `; --vp:${v.barvaBesedila}` : '');
      el.innerHTML = `${v.slika ? `<img class="mv-slika" src="${v.slika}" alt="" draggable="false" style="width:${v.sw || 180}px; aspect-ratio:${v.sr || 1}">
        <span class="mv-velikost" title="Povleci za velikost slike" aria-hidden="true"></span>` : ''}
        <span class="mv-besedilo" spellcheck="false" data-prazno="${v.slika ? 'Napis (neobvezno)' : 'Napiši idejo'}">${ubezi(v.besedilo)}</span>
        <button class="mv-brisi" title="Izbriši idejo" aria-label="Izbriši idejo">×</button>
        <button class="mv-barvaj" title="Pobarvaj — glavna veja (klikni še enkrat za navadno)" aria-label="Pobarvaj idejo"></button>
        <span class="mv-rocaj" title="Povleci do druge ideje (ali klikni za novo)" aria-hidden="true"></span>`;
      polje.appendChild(el);
      this._el[v.id] = el;

      const bes = el.querySelector('.mv-besedilo');
      bes.addEventListener('input', () => { v.besedilo = bes.innerText; this.shrani(); this.izrisCrt(); });
      bes.addEventListener('keydown', e => {
        e.stopPropagation();          // tipke med pisanjem ne smejo sprožiti bližnjic za izbrano idejo
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); bes.blur(); }
        else if (e.key === 'Escape') { e.preventDefault(); bes.blur(); }
        else if (e.key === 'Tab') {
          e.preventDefault();
          const prazna = !bes.innerText.trim();
          bes.blur();
          if (!prazna) this.dodajOtroka(v.id);
        }
      });
      bes.addEventListener('blur', () => this._koncajUrejanje(el, v));

      el.querySelector('.mv-brisi').addEventListener('click', e => { e.stopPropagation(); this.odstrani(v.id); });
      el.querySelector('.mv-brisi').addEventListener('pointerdown', e => e.stopPropagation());
      const barvaj = el.querySelector('.mv-barvaj');
      barvaj.addEventListener('pointerdown', e => e.stopPropagation());
      barvaj.addEventListener('click', e => {
        e.stopPropagation();
        v.polno = !v.polno;
        el.classList.toggle('polno', v.polno);
        this.shrani(); this.izrisCrt();
      });

      if (v.slika) this._velikostSlike(el, v);
      this._vlecenje(el, v);
      this._povezovanje(el, v);
    });

    this.izrisCrt();
    this._znacka();
  },

  /** Vleci idejo za premik; klik brez premika = pisanje. */
  _vlecenje(el, v) {
    let zx = 0, zy = 0, vlecem = false, premaknil = false, skupina = [];

    el.addEventListener('pointerdown', e => {
      if (e.button > 0 || e.target.closest('.mv-brisi, .mv-rocaj, .mv-barvaj, .mv-velikost')) return;
      if (el.classList.contains('pisem') && e.target.closest('.mv-besedilo')) return;   // premik kazalke v besedilu
      e.preventDefault();
      vlecem = true; premaknil = false;
      el.setPointerCapture(e.pointerId);
      zx = e.clientX; zy = e.clientY;
      // z idejo gredo tudi njene veje (Shift: samo ta ideja)
      const ids = [v.id, ...(e.shiftKey ? [] : this._veje(v.id))];
      skupina = ids.map(id => ({ v: this.vozlisca.find(z => z.id === id), el: this._el[id] }))
        .filter(g => g.v && g.el).map(g => ({ ...g, sx: g.v.x, sy: g.v.y }));
      this.izberi(v.id);
    });

    el.addEventListener('pointermove', e => {
      if (!vlecem) return;
      const dx = (e.clientX - zx) / this.m, dy = (e.clientY - zy) / this.m;
      if (!premaknil && Math.hypot(dx, dy) * this.m < 5) return;
      premaknil = true;
      el.classList.add('vlecem');
      // vsa skupina se premakne enako; ustavi se, ko bi katera ideja zapustila polje
      let ddx = dx, ddy = dy;
      const mx = 0, my = 0;
      if (this._prost()) for (const g of skupina) {
        ddx = Math.min(Math.max(ddx, mx - g.sx), this._w() - g.el.offsetWidth - g.sx);
        ddy = Math.min(Math.max(ddy, my - g.sy), this._h() - g.el.offsetHeight - g.sy);
      }
      for (const g of skupina) {
        g.v.x = Math.round(g.sx + ddx); g.v.y = Math.round(g.sy + ddy);
        g.el.style.left = g.v.x + 'px'; g.el.style.top = g.v.y + 'px';
      }
      this.izrisCrt();
    });

    const konec = e => {
      if (!vlecem) return;
      vlecem = false;
      el.classList.remove('vlecem');
      try { el.releasePointerCapture(e.pointerId); } catch (_) {}
      if (premaknil) { this.shrani(); return; }
      if (e.type === 'pointerup') this.uredi(v.id);
    };
    el.addEventListener('pointerup', konec);
    el.addEventListener('pointercancel', konec);
  },

  /** Veje ideje: ideje, ki so z osrednjo idejo povezane samo prek nje.
      Osrednja ideja je tista, od katere so vse druge najbližje (središče vzorca);
      ta se premika sama. */
  _veje(id) {
    const sosedje = {};
    this.vozlisca.forEach(v => { sosedje[v.id] = []; });
    this.povezave.forEach(([a, b]) => { if (sosedje[a] && sosedje[b]) { sosedje[a].push(b); sosedje[b].push(a); } });
    const bfs = (od, brez = null) => {
      const razd = { [od]: 0 }, vrsta = [od];
      while (vrsta.length) {
        const x = vrsta.shift();
        for (const y of sosedje[x]) if (y !== brez && razd[y] === undefined) { razd[y] = razd[x] + 1; vrsta.push(y); }
      }
      return razd;
    };
    const skupina = Object.keys(bfs(id));
    if (skupina.length < 2) return [];
    const red = this.vozlisca.map(v => v.id);
    const sredisce = skupina.map(x => ({ x, ecc: Math.max(...Object.values(bfs(x))), st: sosedje[x].length }))
      .sort((a, b) => a.ecc - b.ecc || b.st - a.st || red.indexOf(a.x) - red.indexOf(b.x))[0].x;
    if (sredisce === id) return [];
    const doseg = bfs(sredisce, id);
    return skupina.filter(x => x !== id && doseg[x] === undefined);
  },

  /** Krogec ●: povleci na drugo idejo (povezava) ali na prazno (nova povezana ideja). */
  _povezovanje(el, v) {
    const rocaj = el.querySelector('.mv-rocaj');
    let aktivno = false, zx = 0, zy = 0, premaknil = false, cilj = null;

    const tocka = e => this._tocka(e);
    const ciljPod = e => {
      const pod = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList?.contains('mv-vozlisce'));
      return pod && pod !== el ? pod : null;
    };

    rocaj.addEventListener('pointerdown', e => {
      e.stopPropagation(); e.preventDefault();
      if (document.activeElement?.isContentEditable) document.activeElement.blur();
      aktivno = true; premaknil = false;
      zx = e.clientX; zy = e.clientY;
      rocaj.setPointerCapture(e.pointerId);
      this.izberi(v.id);
    });

    rocaj.addEventListener('pointermove', e => {
      if (!aktivno) return;
      if (!premaknil && Math.hypot(e.clientX - zx, e.clientY - zy) < 6) return;
      premaknil = true;
      this.polje().classList.add('povezujem');
      const novCilj = ciljPod(e);
      if (novCilj !== cilj) { cilj?.classList.remove('cilj'); cilj = novCilj; cilj?.classList.add('cilj'); }
      const t = tocka(e);
      const k = this._sredina(v.id);
      const tc = cilj ? this._sredina(cilj.dataset.id) : t;
      let l = $('#miselni-crte .mv-zacasna');
      if (!l) {
        $('#miselni-crte').insertAdjacentHTML('beforeend', '<line class="mv-zacasna"/>');
        l = $('#miselni-crte .mv-zacasna');
      }
      l.setAttribute('x1', k.x); l.setAttribute('y1', k.y);
      l.setAttribute('x2', tc.x); l.setAttribute('y2', tc.y);
      l.style.stroke = v.barva;
    });

    const konec = e => {
      if (!aktivno) return;
      aktivno = false;
      try { rocaj.releasePointerCapture(e.pointerId); } catch (_) {}
      this.polje().classList.remove('povezujem');
      $('#miselni-crte .mv-zacasna')?.remove();
      const c = cilj; cilj?.classList.remove('cilj'); cilj = null;
      if (e.type !== 'pointerup') return;
      if (!premaknil) { this.dodajOtroka(v.id); return; }       // klik na krogec
      const nad = c || ciljPod(e);
      if (nad) { this.povezi(v.id, nad.dataset.id); return; }
      const t = tocka(e), p = this.polje();
      const mn = this._min();
      if (t.x < mn.x || t.y < mn.y || t.x > this._w() || t.y > this._h()) return;
      this.dodajNa(t.x, t.y, { od: v.id });
    };
    rocaj.addEventListener('pointerup', konec);
    rocaj.addEventListener('pointercancel', konec);
  },

  _sredina(id) {
    const v = this.vozlisca.find(z => z.id === id), el = this._el[id];
    if (!v || !el) return { x: 0, y: 0 };
    return { x: v.x + el.offsetWidth / 2, y: v.y + el.offsetHeight / 2 };
  },

  /** Črte: vidna in široka nevidna (za klik), da jo zlahka zadeneš. */
  izrisCrt() {
    const svg = $('#miselni-crte');
    if (!svg) return;
    svg.innerHTML = this.povezave.map(([a, b], i) => {
      if (!this._el[a] || !this._el[b]) return '';
      const p = this._sredina(a), q = this._sredina(b);
      const barva = this.vozlisca.find(z => z.id === a)?.barva || '#999';
      return `<g class="mv-povezava" data-i="${i}">
        <title>Klikni, da povezavo izbrišeš</title>
        <line class="mv-crta-klik" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>
        <line class="mv-crta" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" style="--vb:${barva}"/></g>`;
    }).join('');
    this._orodna();
  },

  /** Polje: dvoklik ali dvojni dotik na prazno = nova ideja; klik na črto = brisanje. */
  poveziPolje() {
    const polje = this.polje();
    let zadnji = { t: 0, x: 0, y: 0 };
    polje.addEventListener('pointerdown', e => {
      const crta = e.target.closest?.('.mv-povezava');
      if (crta) { e.preventDefault(); this.odstraniPovezavo(+crta.dataset.i); obvesti('Povezava izbrisana.'); return; }
      if (e.target !== polje && e.target.id !== 'miselni-crte' && e.target.id !== 'miselni-sloj') return;
      if (document.activeElement?.isContentEditable) document.activeElement.blur();
      this.izberi(null);
      const { x, y } = this._tocka(e);
      const zdaj = Date.now();
      if (zdaj - zadnji.t < 400 && Math.hypot(x - zadnji.x, y - zadnji.y) < 30 && !prsti.size) {
        e.preventDefault();
        zadnji.t = 0;
        this.dodajNa(x, y);
        return;
      }
      zadnji = { t: zdaj, x, y };
      // vlečenje praznega polja premakne pogled; dva prsta povečata/pomanjšata
      prsti.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { polje.setPointerCapture(e.pointerId); } catch (_) {}
    });
    const prsti = new Map();
    let premik = false;
    polje.addEventListener('pointermove', e => {
      const prej = prsti.get(e.pointerId);
      if (!prej) return;
      const zdaj = { x: e.clientX, y: e.clientY };
      if (prsti.size === 1) {
        if (!premik && Math.hypot(zdaj.x - prej.x, zdaj.y - prej.y) < 5) return;
        premik = true;
        polje.classList.add('premikam');
        this.pan.x += (zdaj.x - prej.x) / this.m;
        this.pan.y += (zdaj.y - prej.y) / this.m;
        prsti.set(e.pointerId, zdaj);
        this._umeri();
      } else if (prsti.size === 2) {
        const [a, b] = [...prsti.entries()].map(([id, t]) => id === e.pointerId ? zdaj : t);
        const [a0, b0] = [...prsti.values()];
        const d0 = Math.hypot(a0.x - b0.x, a0.y - b0.y), d1 = Math.hypot(a.x - b.x, a.y - b.y);
        prsti.set(e.pointerId, zdaj);
        if (d0 > 10) {
          const r = polje.getBoundingClientRect();
          this.povecaj(this.zoom * d1 / d0, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        }
        premik = true;
      }
    });
    const konecPrsta = e => {
      if (!prsti.delete(e.pointerId)) return;
      if (!prsti.size) { premik = false; polje.classList.remove('premikam'); this._shraniPogled(); }
    };
    polje.addEventListener('pointerup', konecPrsta);
    polje.addEventListener('pointercancel', konecPrsta);
    // kolešček / sled: premik; s Ctrl ali ščipom na sledilni ploščici: povečava okrog kazalca
    polje.addEventListener('wheel', e => {
      if (e.target.closest('.mv-knjiznica')) return;
      e.preventDefault();
      const r = polje.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) this.povecaj(this.zoom * Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
      else { this.pan.x -= e.deltaX / this.m; this.pan.y -= e.deltaY / this.m; this._umeri(); }
      clearTimeout(this._kolescek); this._kolescek = setTimeout(() => this._shraniPogled(), 300);
    }, { passive: false });
    $('#mv-manj').addEventListener('click', () => this.povecaj(this.zoom / 1.25));
    $('#mv-vec').addEventListener('click', () => this.povecaj(this.zoom * 1.25));
    $('#mv-odstotek').addEventListener('click', () => this.ponastaviPogled());
    $('#mv-prilagodi').addEventListener('click', () => this.prilagodi());
    // izbrana ideja: Delete/Backspace jo izbriše, Tab doda povezano
    document.addEventListener('keydown', e => {
      if (!this.izbran || !Prevzem.jeOdprto('miselni')) return;
      if (e.target.matches?.('input, textarea, [contenteditable="true"]')) return;
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.odstrani(this.izbran); }
      else if (e.key === 'Tab') { e.preventDefault(); this.dodajOtroka(this.izbran); }
      else if (e.key === 'Enter') { e.preventDefault(); this.uredi(this.izbran); }
    });
    // ob spremembi velikosti okna ideje ostanejo v polju
    new ResizeObserver(() => {
      if (!polje.clientWidth) return;            // skrito okno: nič ne premikaj
      // ideje ostanejo na svojih mestih; če kaj ni vidno, se pogled pomanjša
      this._umeri();
      if (this._prost()) this.prilagodi(true);
      this.izrisCrt();
    }).observe(polje);
  },

  /* ---------------- cel zaslon ---------------- */

  /** Vzorec čez cel zaslon: vse se sorazmerno poveča, da ga vidi ves razred;
      urejaš lahko naprej (dvoklik, krogec, vlečenje). */
  preklopiCel(vklop = !this.cel) {
    if (vklop === this.cel) return;
    const el = $('#prevzem-miselni');
    if (vklop) {
      const p = this.polje();
      this._baza = { w: p.clientWidth, h: p.clientHeight };
      this.cel = true;
      el.classList.add('mv-cel');
      const zahtevaj = el.requestFullscreen || el.webkitRequestFullscreen;
      if (zahtevaj) Promise.resolve(zahtevaj.call(el)).catch(() => {});
    } else {
      this.cel = false;
      el.classList.remove('mv-cel');
      if ((document.fullscreenElement || document.webkitFullscreenElement) === el)
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      this._baza = null;
    }
    // platno gre nad glavo in doke (kjer brskalnik celega zaslona ne zna, npr. iPad)
    document.body.classList.toggle('pripomocek-cel', this.cel || !!$('.pw.cel-zaslon'));
    this.zoom = 1; this.pan = { x: 0, y: 0 };
    const g = $('#miselni-cel');
    g.textContent = this.cel ? '✕ Zapri cel zaslon' : 'Cel zaslon';
    requestAnimationFrame(() => { this._umeri(); if (!this.cel) this.prilagodi(true); this.izrisCrt(); });
  },

  /** Pogled: na celem zaslonu se vzorec najprej raztegne čez zaslon, nato velja tvoja povečava
      in premik. Ideje imajo ves čas ista mesta, spreminja se le pogled. */
  _umeri() {
    const s = this.sloj(), p = this.polje();
    const W = p.clientWidth, H = p.clientHeight;
    if (!W) return;
    const b = this._baza || { w: W, h: H };
    const prilagoditev = this._baza ? Math.min(W / b.w, H / b.h) : 1;
    const m = this.m = prilagoditev * this.zoom;
    this._o = { x: (W / m - b.w) / 2 + this.pan.x, y: (H / m - b.h) / 2 + this.pan.y };
    if (Math.abs(m - 1) < 1e-6 && Math.abs(this._o.x) < .5 && Math.abs(this._o.y) < .5) {
      this.m = 1; this._o = { x: 0, y: 0 }; s.removeAttribute('style');
    } else Object.assign(s.style, {
      width: b.w + 'px', height: b.h + 'px', left: '0px', top: '0px',
      transform: `scale(${m}) translate(${this._o.x}px, ${this._o.y}px)`,
    });
    this._orodna();
    const o = $('#mv-odstotek');
    if (o) { o.textContent = Math.round(this.zoom * 100) + ' %'; o.title = 'Nazaj na 100 %'; }
  },

  /** Povečava okrog točke (sx, sy) v polju; brez točke okrog sredine. */
  povecaj(nov, sx, sy) {
    const p = this.polje();
    if (sx === undefined) { sx = p.clientWidth / 2; sy = p.clientHeight / 2; }
    const x = sx / this.m - this._o.x, y = sy / this.m - this._o.y;    // točka vzorca pod kazalcem
    this.zoom = Math.min(4, Math.max(0.25, nov));
    if (Math.abs(this.zoom - 1) < 0.04) this.zoom = 1;
    this._umeri();
    // ista točka vzorca ostane pod kazalcem
    this.pan.x += (sx / this.m - x) - this._o.x;
    this.pan.y += (sy / this.m - y) - this._o.y;
    this._umeri();
    this._shraniPogled();
  },

  ponastaviPogled() {
    this.zoom = 1; this.pan = { x: 0, y: 0 };
    this._umeri();
    this.izrisCrt(); this._shraniPogled();
  },

  /** Pokaži cel vzorec: povečava in premik tako, da so vse ideje vidne. */
  prilagodi(samoCeNiVidno = false) {
    const p = this.polje(), W = p.clientWidth, H = p.clientHeight;
    const ids = this.vozlisca.filter(v => this._el[v.id]);
    if (!W || !ids.length) { if (!samoCeNiVidno) this.ponastaviPogled(); return; }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    ids.forEach(v => {
      const el = this._el[v.id];
      x0 = Math.min(x0, v.x); y0 = Math.min(y0, v.y);
      x1 = Math.max(x1, v.x + el.offsetWidth); y1 = Math.max(y1, v.y + el.offsetHeight);
    });
    const mn = this._min();
    if (samoCeNiVidno && x0 >= mn.x && y0 >= mn.y && x1 <= this._w() && y1 <= this._h()) return;
    const rob = 30;
    const b = this._baza || { w: W, h: H };
    const prilagoditev = this._baza ? Math.min(W / b.w, H / b.h) : 1;
    const spodaj = 46;                               // prostor za gumbe povečave
    const m = Math.min(W / (x1 - x0 + 2 * rob), (H - spodaj) / (y1 - y0 + 2 * rob), 2.5 * prilagoditev);
    this.zoom = m / prilagoditev;
    // središče vzorca na sredino polja
    this.pan = { x: 0, y: 0 };
    this._umeri();
    this.pan.x = (W / m) / 2 - (x0 + x1) / 2 - this._o.x;
    this.pan.y = ((H - spodaj) / m) / 2 - (y0 + y1) / 2 - this._o.y;
    this._umeri();
    this._shraniPogled();
  },

  _shraniPogled() {
    if (this.cel) return;                          // cel zaslon začne vsakič s celim vzorcem
    Shramba.pisi('miselniPogled', { zoom: this.zoom, pan: this.pan });
  },

  /* ---------------- shranjeni vzorci ---------------- */

  shramba: oblacnaShramba('brihta_miselni', 'miselniShranjeni', p => ({
    vozlisca: p.vozlisca.map(({ id, x, y, besedilo, barva, polno, barvaBesedila, slika, sw, sr }) =>
      ({ id, x, y, besedilo, barva, polno: !!polno, barvaBesedila: barvaBesedila || null, slika: slika || null, sw: sw || null, sr: sr || null })),
    povezave: p.povezave || [],
  })),

  /** Ime shranjenega vzorca, na katerem delaš (za prepis ob ponovnem »Shrani«). */
  trenutnoIme: Shramba.beri('miselniIme', null),
  _nastaviIme(ime) { this.trenutnoIme = ime; Shramba.pisi('miselniIme', ime); },

  async shraniKot() {
    if (!this.vozlisca.length) { obvesti('Vzorec je prazen — najprej dodaj ideje.'); return; }
    // predlog imena: ideja z največ povezavami (navadno osrednja)
    const st = id => this.povezave.filter(p => p.includes(id)).length;
    const glavna = [...this.vozlisca].sort((a, b) => st(b.id) - st(a.id))[0];
    // vzorec, ki je bil naložen ali že shranjen, predlaga isto ime → prepis namesto nove kopije
    if (!this.trenutnoIme) {
      await this.shramba.nalozi();
      const moje = new Set(this.vozlisca.map(v => v.id));
      const pod = this.shramba.seznam.map(x => ({ x, n: (x.vozlisca || []).filter(v => moje.has(v.id)).length }))
        .filter(o => o.n >= Math.max(2, (o.x.vozlisca || []).length / 2)).sort((a, b) => b.n - a.n)[0];
      if (pod) this._nastaviIme(pod.x.ime);
    }
    const ime = (prompt('Ime shranjenega miselnega vzorca:', this.trenutnoIme || glavna?.besedilo || '') || '').trim();
    if (!ime) return;
    const r = await this.shramba.shraniZImenom(ime.slice(0, 80), { vozlisca: this.vozlisca, povezave: this.povezave });
    if (!r) return;
    this._nastaviIme(r.zapis.ime);
    obvesti(r.prepisano ? `»${r.zapis.ime}« posodobljen — nova različica je na vseh napravah.`
      : r.zapis.lokalno ? `»${ime}« shranjeno na tej napravi.` : `»${ime}« shranjeno — najdeš ga na vseh napravah.`);
    if (!$('#miselni-knjiznica').classList.contains('skrit')) this._izrisiKnjiznico();
  },

  async odpriKnjiznico() {
    const k = $('#miselni-knjiznica');
    if (!k.classList.contains('skrit')) { k.classList.add('skrit'); return; }
    this._izrisiKnjiznico();
    k.classList.remove('skrit');
    await this.shramba.nalozi();
    if (!k.classList.contains('skrit')) this._izrisiKnjiznico();
  },

  _izrisiKnjiznico() {
    const s = this.shramba.seznam;
    $('#miselni-seznam').innerHTML = s.length ? s.map(x => `
      <li class="bes-postavka">
        <button class="bes-vstavi" data-id="${ubezi(x.id)}">
          <b>${ubezi(x.ime)}</b><span>${ubezi((x.vozlisca || []).map(v => v.besedilo).join(' · ').slice(0, 90))}</span>
        </button>
        <button class="gumb gumb-s mv-shrani-sem${x.ime === this.trenutnoIme ? ' trenutni' : ''}" data-id="${ubezi(x.id)}" title="Shrani vzorec, ki je zdaj na zaslonu, sem (prepiše to različico)">💾 Shrani sem</button>
        <button class="mini bes-izbrisi" data-id="${ubezi(x.id)}" title="Izbriši" aria-label="Izbriši ${ubezi(x.ime)}">${ikona('pospravi')}</button>
      </li>`).join('')
      : `<li class="namig">Še ni shranjenih vzorcev. Naredi vzorec in klikni »Shrani«.</li>`;
  },

  async _klikVKnjiznici(e) {
    const sem = e.target.closest('.mv-shrani-sem');
    if (sem) {
      const x = this.shramba.seznam.find(y => y.id === sem.dataset.id);
      if (!x) return;
      if (!this.vozlisca.length) { obvesti('Vzorec na zaslonu je prazen.'); return; }
      if (!confirm(`Shranim vzorec, ki je zdaj na zaslonu, v »${x.ime}«?\nPrejšnja različica »${x.ime}« se prepiše.`)) return;
      const z = await this.shramba.zamenjaj(x.id, x.ime, { vozlisca: this.vozlisca, povezave: this.povezave });
      if (!z) { obvesti('Ni povezave — shranjevanje ni uspelo. Poskusi znova.'); return; }
      this._nastaviIme(x.ime);
      this._izrisiKnjiznico();
      obvesti(`»${x.ime}« posodobljen — nova različica je na vseh napravah.`);
      return;
    }
    const izb = e.target.closest('.bes-izbrisi');
    if (izb) {
      const x = this.shramba.seznam.find(y => y.id === izb.dataset.id);
      if (x && confirm(`Izbrišem shranjeni vzorec »${x.ime}«?`) && await this.shramba.brisi(x.id)) this._izrisiKnjiznico();
      return;
    }
    const v = e.target.closest('.bes-vstavi');
    const x = v && this.shramba.seznam.find(y => y.id === v.dataset.id);
    if (!x) return;
    if (this.vozlisca.length && !confirm(`Odprem »${x.ime}«?\n\nVzorec, ki je zdaj na zaslonu, se zamenja. Če ga želiš obdržati, klikni Prekliči in ga najprej shrani (💾 Shrani sem ali Shrani).`)) return;
    $('#miselni-knjiznica').classList.add('skrit');
    this._nastaviIme(x.ime);
    this.vozlisca = (x.vozlisca || []).map(v => ({ ...v }));
    this.povezave = (x.povezave || []).map(p => [...p]);
    this.izbran = null;
    this.izris();
    // vzorec, narejen na večjem zaslonu, gre v vidno polje
    requestAnimationFrame(() => {
      this.prilagodi(true);
      this.izrisCrt(); this.shrani();
    });
  },

  /* ---------------- orodna vrstica izbrane ideje ---------------- */

  /** Nad izbrano idejo: barva ideje (z vejami), polno, barva pisave; pri sliki še ozadje. */
  _orodna() {
    const tb = $('#mv-orodna');
    if (!tb) return;
    const v = this.izbran && this.vozlisca.find(z => z.id === this.izbran), el = v && this._el[v.id];
    if (!v || !el || el.classList.contains('vlecem')) { tb.classList.add('skrit'); return; }
    tb.querySelectorAll('[data-barva]').forEach(b => b.classList.toggle('on', b.dataset.barva === v.barva));
    tb.querySelectorAll('[data-pisava]').forEach(b => b.classList.toggle('on', b.dataset.pisava === (v.barvaBesedila || '')));
    $('#mv-or-polno').classList.toggle('on', !!v.polno);
    tb.querySelector('.mv-or-slika').classList.toggle('skrit', !v.slika);
    $('#mv-ozadje-nazaj').classList.toggle('skrit', !this._prejsnjeSlike[v.id]);
    $('#mv-ozadje-ui').disabled = !!this._uiDela;
    tb.classList.remove('skrit');
    const p = this.polje().getBoundingClientRect(), r = el.getBoundingClientRect();
    const sir = tb.offsetWidth, vis = tb.offsetHeight;
    let x = r.left - p.left + r.width / 2 - sir / 2;
    let y = r.top - p.top - vis - 12;
    if (y < 6) y = r.bottom - p.top + 12;                  // premalo prostora zgoraj: pod idejo
    x = Math.max(6, Math.min(x, p.width - sir - 6));
    y = Math.max(6, Math.min(y, p.height - vis - 6));
    tb.style.left = x + 'px'; tb.style.top = y + 'px';
  },

  /** Nova barva ideje; njene veje v isti (stari) barvi gredo z njo. */
  nastaviBarvo(barva) {
    const v = this.vozlisca.find(z => z.id === this.izbran);
    if (!v) return;
    const stara = v.barva;
    [v.id, ...this._veje(v.id)].forEach(id => {
      const z = this.vozlisca.find(x => x.id === id);
      if (z && (z === v || z.barva === stara)) { z.barva = barva; this._el[id]?.style.setProperty('--vb', barva); }
    });
    this.shrani(); this.izrisCrt();
  },

  nastaviPisavo(barva) {
    const v = this.vozlisca.find(z => z.id === this.izbran), el = v && this._el[v.id];
    if (!v) return;
    v.barvaBesedila = barva || null;
    if (barva) el.style.setProperty('--vp', barva); else el.style.removeProperty('--vp');
    this.shrani(); this._orodna();
  },

  preklopiPolno() {
    const v = this.vozlisca.find(z => z.id === this.izbran), el = v && this._el[v.id];
    if (!v) return;
    v.polno = !v.polno;
    el.classList.toggle('polno', v.polno);
    this.shrani(); this.izrisCrt();
  },

  poveziOrodno() {
    const tb = $('#mv-orodna');
    tb.querySelector('[data-za="okvir"]').innerHTML = PALETA_VOZLISC.map(b =>
      `<button class="mv-or-b" data-barva="${b}" style="--b:${b}" title="Barva ideje"></button>`).join('');
    tb.querySelector('[data-za="pisava"]').innerHTML =
      `<button class="mv-or-b samodejno" data-pisava="" title="Samodejno">A</button>` +
      PALETA_PISAVE.map(b => `<button class="mv-or-b" data-pisava="${b}" style="--b:${b}" title="Barva pisave"></button>`).join('');
    // gumbi ne vzamejo fokusa — med pisanjem ostaneš v besedilu
    tb.addEventListener('pointerdown', e => e.stopPropagation());
    tb.addEventListener('mousedown', e => e.preventDefault());
    tb.addEventListener('click', e => {
      const g = e.target.closest('button');
      if (!g) return;
      if (g.dataset.barva) this.nastaviBarvo(g.dataset.barva);
      else if (g.dataset.pisava !== undefined) this.nastaviPisavo(g.dataset.pisava);
      else if (g.id === 'mv-or-polno') this.preklopiPolno();
      else if (g.id === 'mv-ozadje') this.odstraniOzadje(this.izbran);
      else if (g.id === 'mv-ozadje-nazaj') this.vrniOzadje(this.izbran);
      else if (g.id === 'mv-ozadje-ui') this.pametnoOzadje(this.izbran);
      this._orodna();
    });
  },

  /* ---------------- slike ---------------- */

  _prejsnjeSlike: {},                              // id → slika pred odstranitvijo ozadja (ta seja)
  aktiven: false,                                  // zadnji klik je bil v miselnem vzorcu (za Ctrl+V)

  /** Slika iz odložišča ali datoteke: pomanjšana (do 600 px) v podatke, ki se shranijo z vzorcem. */
  async _pripraviSliko(blob) {
    const bmp = await createImageBitmap(blob);
    const k = Math.min(1, 600 / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(bmp, 0, 0, w, h);
    return { slika: this._vPodatke(c), sr: +(w / h).toFixed(4), sw: Math.round(Math.min(220, w)) };
  },
  _vPodatke(c) {
    const webp = c.toDataURL('image/webp', 0.86);
    return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png');
  },

  /** Ctrl+V ali spuščena datoteka: slika ob izbrani ideji (povezana) ali na sredino / na mesto spusta. */
  async dodajSliko(blob, tocka = null) {
    if (!blob || !blob.type.startsWith('image/')) return;
    if (blob.size > 15 * 1024 * 1024) { obvesti('Slika je prevelika.'); return; }
    let s;
    try { s = await this._pripraviSliko(blob); } catch (_) { obvesti('Te slike ni bilo mogoče prebrati.'); return; }
    const izb = !tocka && this.izbran && this.vozlisca.some(v => v.id === this.izbran) ? this.izbran : null;
    let v;
    if (izb) v = this.dodajOtroka(izb, { slika: s });
    else {
      const mn = this._min();
      const t = tocka || { x: (mn.x + this._w()) / 2, y: (mn.y + this._h()) / 2 };
      v = this.dodajNa(t.x, t.y, { slika: s });
    }
    if (v) { this.izberi(v.id); obvesti('Slika dodana. Ozadje odstraniš v vrstici nad njo (✂️ ali ✨).'); }
  },

  /** Ročaj v kotu slike: povleci za velikost. */
  _velikostSlike(el, v) {
    const rocaj = el.querySelector('.mv-velikost'), img = el.querySelector('.mv-slika');
    let zx = 0, sw = 0, vlecem = false;
    rocaj.addEventListener('pointerdown', e => {
      e.stopPropagation(); e.preventDefault();
      vlecem = true; zx = e.clientX; sw = v.sw || img.offsetWidth;
      rocaj.setPointerCapture(e.pointerId);
      this.izberi(v.id);
    });
    rocaj.addEventListener('pointermove', e => {
      if (!vlecem) return;
      v.sw = Math.round(Math.min(900, Math.max(50, sw + (e.clientX - zx) / this.m)));
      img.style.width = v.sw + 'px';
      this.izrisCrt();
    });
    const konec = e => {
      if (!vlecem) return;
      vlecem = false;
      try { rocaj.releasePointerCapture(e.pointerId); } catch (_) {}
      this.shrani();
    };
    rocaj.addEventListener('pointerup', konec);
    rocaj.addEventListener('pointercancel', konec);
  },

  /** Odstrani enobarvno ozadje: od robov slike se »razlije« čez barve, ki so podobne ozadju
      (bela, enobarvna, prozorna). Pri fotografijah z razgibanim ozadjem ne deluje. */
  async odstraniOzadje(id) {
    const v = this.vozlisca.find(z => z.id === id);
    if (!v?.slika) return;
    const img = new Image();
    img.src = v.slika;
    await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const slika = g.getImageData(0, 0, w, h), d = slika.data;
    const raz = (i, r, gg, b) => Math.hypot(d[i] - r, d[i + 1] - gg, d[i + 2] - b);

    // barve ozadja: najpogostejše barve na robu slike
    const rob = [];
    for (let x = 0; x < w; x++) rob.push(x, (h - 1) * w + x);
    for (let y = 1; y < h - 1; y++) rob.push(y * w, y * w + w - 1);
    const stetje = new Map();
    rob.forEach(px => {
      const i = px * 4;
      if (d[i + 3] < 20) return;
      const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4);
      const z = stetje.get(k) || { n: 0, r: 0, g: 0, b: 0 };
      z.n++; z.r += d[i]; z.g += d[i + 1]; z.b += d[i + 2];
      stetje.set(k, z);
    });
    const ozadja = [...stetje.values()].filter(z => z.n >= rob.length * 0.08)
      .map(z => [z.r / z.n, z.g / z.n, z.b / z.n]);
    const MEJA = 42;
    const jeOzadje = i => d[i + 3] < 20 || ozadja.some(([r, gg, b]) => raz(i, r, gg, b) < MEJA);

    // razlivanje od robov
    const odstrani = new Uint8Array(w * h), vrsta = new Int32Array(w * h);
    let glava = 0, rep = 0;
    rob.forEach(px => { if (!odstrani[px] && jeOzadje(px * 4)) { odstrani[px] = 1; vrsta[rep++] = px; } });
    while (glava < rep) {
      const px = vrsta[glava++], x = px % w, y = (px - x) / w;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const n = ny * w + nx;
        if (!odstrani[n] && jeOzadje(n * 4)) { odstrani[n] = 1; vrsta[rep++] = n; }
      }
    }
    if (rep < w * h * 0.03) {
      obvesti('Ozadja ni bilo mogoče prepoznati — deluje pri slikah z enobarvnim (npr. belim) ozadjem.');
      return;
    }
    // prozorno ozadje, mehak rob, obrez na predmet
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let px = 0; px < w * h; px++) {
      const i = px * 4;
      if (odstrani[px]) { d[i + 3] = 0; continue; }
      const x = px % w, y = (px - x) / w;
      if ((x > 0 && odstrani[px - 1]) || (x < w - 1 && odstrani[px + 1]) || (y > 0 && odstrani[px - w]) || (y < h - 1 && odstrani[px + w]))
        d[i + 3] = Math.min(d[i + 3], 170);
      if (d[i + 3] > 10) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    }
    if (x1 < 0) { obvesti('Po odstranitvi ozadja ni ostalo ničesar.'); return; }
    g.putImageData(slika, 0, 0);
    const ow = x1 - x0 + 3, oh = y1 - y0 + 3;
    const o = document.createElement('canvas');
    o.width = ow; o.height = oh;
    o.getContext('2d').drawImage(c, x0 - 1, y0 - 1, ow, oh, 0, 0, ow, oh);

    this._prejsnjeSlike[id] = { slika: v.slika, sr: v.sr, sw: v.sw };
    v.slika = this._vPodatke(o);
    v.sw = Math.round((v.sw || 180) * ow / w);
    v.sr = +(ow / oh).toFixed(4);
    this.izris(); this.izberi(id); this.shrani();
    obvesti('Ozadje odstranjeno. ↩ Vrni ga povrne.');
  },

  vrniOzadje(id) {
    const v = this.vozlisca.find(z => z.id === id), prej = this._prejsnjeSlike[id];
    if (!v || !prej) return;
    Object.assign(v, prej);
    delete this._prejsnjeSlike[id];
    this.izris(); this.izberi(id); this.shrani();
  },

  /* ---------------- pametno odstranjevanje ozadja (umetna inteligenca) ----------------
     Model RMBG-1.4 (BRIA AI; prosto za nekomercialno rabo, npr. pouk) teče v brskalniku
     prek Transformers.js — slika ne zapusti računalnika. Prvič se prenese ~45 MB,
     nato ga brskalnik hrani in je naslednjič takoj na voljo. */

  _uiObljuba: null,
  _uiDela: false,

  _uiGumb(besedilo) {
    const g = $('#mv-ozadje-ui');
    if (g) g.textContent = besedilo || '✨ Pametno';
  },

  _ui() {
    if (!this._uiObljuba) this._uiObljuba = (async () => {
      const t = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
      t.env.allowLocalModels = false;
      const napredek = p => {
        if (p.status === 'progress' && /\.onnx$/.test(p.file || '')) this._uiGumb(`✨ Prenašam ${Math.round(p.progress)} %`);
      };
      const model = await t.AutoModel.from_pretrained('briaai/RMBG-1.4',
        { config: { model_type: 'custom' }, dtype: 'q8', progress_callback: napredek });
      const processor = await t.AutoProcessor.from_pretrained('briaai/RMBG-1.4', { config: {
        do_normalize: true, do_pad: false, do_rescale: true, do_resize: true,
        image_mean: [0.5, 0.5, 0.5], image_std: [1, 1, 1], feature_extractor_type: 'ImageFeatureExtractor',
        resample: 2, rescale_factor: 0.00392156862745098, size: { width: 1024, height: 1024 },
      } });
      return { t, model, processor };
    })().catch(e => { this._uiObljuba = null; throw e; });
    return this._uiObljuba;
  },

  async pametnoOzadje(id) {
    const v = this.vozlisca.find(z => z.id === id);
    if (!v?.slika || this._uiDela) return;
    this._uiDela = true;
    this._orodna();
    this._uiGumb(this._uiObljuba ? '✨ Izrezujem …' : '✨ Pripravljam …');
    if (!this._uiObljuba) obvesti('Prvič se prenese model (~45 MB) — to traja kakšno minuto. Naslednjič gre takoj.');
    try {
      const { t, model, processor } = await this._ui();
      this._uiGumb('✨ Izrezujem …');
      const slika = await t.RawImage.fromURL(v.slika);
      const { pixel_values } = await processor(slika);
      const { output } = await model({ input: pixel_values });
      const maska = await t.RawImage.fromTensor(output[0].mul(255).to('uint8')).resize(slika.width, slika.height);

      const img = new Image();
      img.src = v.slika;
      await img.decode();
      const w = img.naturalWidth, h = img.naturalHeight;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, w, h);
      const pod = g.getImageData(0, 0, w, h), d = pod.data, m = maska.data, kanali = maska.channels || 1;
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let px = 0; px < w * h; px++) {
        const a = Math.min(d[px * 4 + 3], m[px * kanali]);
        d[px * 4 + 3] = a;
        if (a > 20) { const x = px % w, y = (px - x) / w; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      }
      if (x1 < 0) { obvesti('Na sliki ni bilo mogoče najti predmeta.'); return; }
      g.putImageData(pod, 0, 0);
      const ow = x1 - x0 + 3, oh = y1 - y0 + 3;
      const o = document.createElement('canvas');
      o.width = ow; o.height = oh;
      o.getContext('2d').drawImage(c, x0 - 1, y0 - 1, ow, oh, 0, 0, ow, oh);

      if (!this.vozlisca.includes(v)) return;          // ideja je bila medtem izbrisana
      this._prejsnjeSlike[id] = { slika: v.slika, sr: v.sr, sw: v.sw };
      v.slika = this._vPodatke(o);
      v.sw = Math.round((v.sw || 180) * ow / w);
      v.sr = +(ow / oh).toFixed(4);
      this.izris(); this.izberi(id); this.shrani();
      obvesti('Predmet izrezan. ↩ Vrni povrne prvotno sliko.');
    } catch (e) {
      console.warn('Pametno odstranjevanje ozadja', e);
      obvesti('Pametno odstranjevanje ni uspelo (ni interneta ali brskalnik tega ne zmore).');
    } finally {
      this._uiDela = false;
      this._uiGumb();
      this._orodna();
    }
  },
};
