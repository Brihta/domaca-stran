# Domača stran (brihta.github.io/domaca-stran)

Ob vsaki objavi povečaj `CACHE` v `sw.js` (npr. `zaslon-v96` → `zaslon-v97`).

## Pustolovščina: novi junaki (Nino, 16. 12. 2026)

- Junak ima 6 stopenj (`POTI` v `js/pustolovscina.js`), slike `assets/junaki/<mapa>/nivo_1-6.jpg` 520×520,
  izvirniki v `viri/<Ime>/` z `IZVOR.txt`.
- **Starost mora rasti od stopnje do stopnje.** Junak na višji stopnji nikoli ne sme biti videti mlajši ali
  manjši kot na nižji (otroci to opazijo). Zadnja stopnja je odrasel lik (žival odrasla, ne mladič).
  Vsako stopnjo zato rišeš z referenco PREJŠNJE stopnje in v pozivu izrecno napišeš starost
  (»older than the reference, about N years old, never younger or smaller«).
- Pred objavo naredi pregled vseh 6 slik v vrsti in preveri obraze; če je katera mlajša, jo nariši znova.
- Teme in barve, ki jih Nino določi (npr. »roza tema«), veljajo za vseh 6 stopenj.
