# Domača stran — OŠ Šempeter v Savinjski dolini

### 👉 [brihta.github.io/domaca-stran](https://brihta.github.io/domaca-stran/)

Razredni zaslon za interaktivno tablo: orodja za uro na enem mestu,
v slovenščini in prilagojeno naši šoli.

---

## Kaj zna

| Orodje | Kaj naredi |
|---|---|
| **Skupine** | razdeli razred v pare, trojke ali ekipe |
| **Žreb** | izbere učenca; z možnostjo, da vsak pride na vrsto enkrat na krog; gumb **Pop-up** da samo kolo v plavajoče okno, ki je vedno na vrhu (Chrome, Edge) |
| **Časovnik** | odštevanje za nalogo, z zvokom ob koncu |
| **Urnik** | ure so že iz šolskega zvonca, vpišeš le predmet |
| **Pustolovščina** | učenci zbirajo točke in razvijajo svojega junaka |
| **Besedilo** | navodila za uro: barve, marker, čez cel zaslon (pisava sama zapolni zaslon), shranjena besedila za ponovno uporabo |
| **Slika, Anketa** | lebdijo na platnu, premakljivi in raztegljivi |
| **Miselni vzorec** | dvoklik = nova ideja, povleci ● na drugo idejo = povezava, Tab = naslednja ideja, klik na črto = brisanje |

Zgoraj sta ves čas ura in **šolski zvonec**: zaslon sam ve, katera ura teče
in koliko je še do odmora.

## Kako se uporablja

1. Odpri povezavo zgoraj.
2. Ploščica **Razred** → vpiši geslo → izberi razred.
   Geslo se vpiše enkrat in velja do konca seje.
3. Označi odsotne in klikni ploščico orodja.

Vsa orodja so ploščice na domačem zaslonu — orodne vrstice ni.
Razporejevalnik z naprednimi možnostmi (zaklepanje skupin, pari „ne skupaj",
izvoz CSV) je na `skupine.html`.

### Namestitev na tablo

Stran je PWA — v brskalniku jo lahko namestiš kot aplikacijo in deluje
tudi brez povezave.

## Zasebnost

Seznami učencev so zaščiteni z geslom, ki ga tu ne objavljamo.
Točke, urnik in nastavitve ostanejo **na napravi** (`localStorage`),
nikamor se ne pošiljajo.

> **Opomba za vzdrževanje:** zaščita seznamov je zakrivanje (XOR), ne pravo
> šifriranje. Dokler je repozitorij javen, je to vredno imeti v mislih —
> možnosti so opisane v `NACRT-zaslon.md`.

## Za razvoj

```
index.html      razredni zaslon (domača stran)
skupine.html    razporejevalnik skupin
css/zaslon.css
js/jedro.js         stanje, shramba, šolski zvonec, ogrodje oken
js/skupine.js       razporejanje
js/pripomocki.js    časovnik, besedilo (in shranjena besedila), slika
js/orodja.js        urnik, anketa, miselni vzorec
js/pustolovscina.js točke in junaki
js/razredi.js       šifrirani seznami
assets/junaki/      10 poti × 6 nivojev
```

### Dodajanje slik junaka

```bash
python3 orodja/kadriraj.py ~/Desktop/Pustolovščina/"Kralj Artur" vitez
```

Slik ne spreminja — poišče le, kje v sliki je lik, vzame kvadraten izrez
in ga zmeri na 520×520. Z `--obrnjeno`, kadar je prva datoteka najvišji nivo.
Nato je treba pri tisti poti v `js/pustolovscina.js` dodati
`svojeOzadje: true, pripona: 'jpg'` in dvigniti različico v `sw.js`.

Brez orodij za gradnjo — dovolj je statični strežnik.
Ob spremembi datotek je treba dvigniti različico v `sw.js`,
sicer service worker postreže staro.

Načrta: [`NACRT-zaslon.md`](NACRT-zaslon.md) · [`NACRT-pripomocki.md`](NACRT-pripomocki.md)
