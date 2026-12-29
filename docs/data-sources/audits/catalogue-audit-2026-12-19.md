# Katalógus-ellenőrzés, 2026-12-19

Gépi, csak olvasó ellenőrzés a https://safetoswim-api.gregsolutions.dev nyilvános API-ján keresztül (`scripts/audit-catalogue.mjs`). LLM nem vett részt benne.
A hullámmodell tényleges lefedettségét, a part/víz oldalát és a forrás és a víztest egyezését nem vizsgálja: ezek a napi kutatás feladatai.

## Összesítés

| | Helyszín |
| --- | ---: |
| Összes | 21100 |
| Hiba és figyelmeztetés nélkül | 6699 |
| Hibával | 0 |
| Figyelmeztetéssel | 14401 |
| Mért adattal (nem csak modell vagy éves minősítés) | 165 |
| Lehetséges duplikátum-párok | 164 |

## Problémák típus szerint

| Probléma | Súlyosság | Helyszín |
| --- | --- | ---: |
| Hiányzó parttájolás (`missing_sea_bearing`) | warning | 14241 |
| A mérő forrás nem elérhető (`source_unavailable`) | warning | 455 |
| Tengeri helyszín hullámmodell nélkül (`no_marine_model`) | warning | 1 |

## Lefedettség országonként

Hány helyszínnek van már adott adatfajtája. „Kutatva” = a napi kutatás már megvizsgálta (registry.json). A parttájolás csak a tengeri helyszíneknél számít.

| Ország | Helyszín (tenger/tó) | Éves minősítés | Friss vízminőség | Vízhőmérséklet (mért) | Viharjelzés | Szél (mért) | Hullámmodell | Parttájolás | Webkamera | Napi szennyezési kockázat | Strandőr-infó | Lezárt (éves) | Kutatva |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Italy | 5455 (4782/673) | 5455 | 0 | 0 | 0 | 0 | 4782 | 41/4782 | 0 | 0 | 0 | 0 | 60 |
| France | 2660 (1816/844) | 2660 | 0 | 0 | 0 | 0 | 1816 | 69/1816 | 2 | 0 | 0 | 0 | 98 |
| Germany | 2239 (346/1893) | 2239 | 0 | 0 | 0 | 0 | 346 | 45/346 | 3 | 0 | 0 | 0 | 90 |
| Spain | 2034 (1925/109) | 2034 | 0 | 0 | 0 | 0 | 1925 | 44/1925 | 0 | 0 | 0 | 0 | 45 |
| Greece | 1734 (1733/1) | 1734 | 0 | 0 | 0 | 0 | 1733 | 30/1733 | 0 | 0 | 0 | 0 | 30 |
| Denmark | 1040 (917/123) | 1040 | 0 | 0 | 0 | 0 | 917 | 30/917 | 0 | 0 | 0 | 0 | 60 |
| Croatia | 991 (957/34) | 991 | 0 | 0 | 0 | 0 | 957 | 29/957 | 0 | 0 | 0 | 0 | 45 |
| Netherlands | 669 (82/587) | 669 | 0 | 0 | 0 | 0 | 82 | 53/82 | 2 | 0 | 0 | 0 | 60 |
| Poland | 638 (149/489) | 638 | 0 | 0 | 0 | 0 | 149 | 58/149 | 0 | 0 | 0 | 0 | 60 |
| Portugal | 536 (487/49) | 536 | 0 | 0 | 0 | 0 | 487 | 45/487 | 0 | 0 | 0 | 0 | 60 |
| Sweden | 478 (268/210) | 478 | 0 | 0 | 0 | 0 | 268 | 30/268 | 2 | 0 | 0 | 0 | 70 |
| England | 391 (373/18) | 391 | 13 | 0 | 0 | 0 | 373 | 12/373 | 11 | 391 | 1 | 2 | 18 |
| Finland | 289 (78/211) | 289 | 0 | 3 | 0 | 0 | 78 | 16/78 | 0 | 0 | 0 | 0 | 76 |
| Austria | 254 (0/254) | 254 | 0 | 0 | 0 | 0 | 0 | 0/0 | 2 | 0 | 0 | 0 | 30 |
| Hungary | 247 (0/247) | 247 | 146 | 148 | 148 | 148 | 0 | 0/0 | 0 | 0 | 0 | 0 | 0 |
| Ireland | 148 (138/10) | 148 | 0 | 0 | 0 | 0 | 138 | 14/138 | 0 | 0 | 0 | 0 | 30 |
| Switzerland | 135 (0/135) | 135 | 0 | 0 | 0 | 0 | 0 | 0/0 | 0 | 0 | 0 | 0 | 15 |
| Cyprus | 123 (123/0) | 123 | 0 | 0 | 0 | 0 | 123 | 15/123 | 0 | 0 | 0 | 0 | 15 |
| Albania | 119 (113/6) | 119 | 0 | 0 | 0 | 0 | 113 | 0/113 | 0 | 0 | 0 | 0 | 0 |
| Belgium | 117 (41/76) | 117 | 0 | 0 | 0 | 0 | 41 | 26/41 | 0 | 0 | 0 | 0 | 55 |
| Wales | 109 (106/3) | 109 | 0 | 0 | 0 | 0 | 106 | 0/106 | 2 | 109 | 0 | 0 | 0 |
| Bulgaria | 96 (92/4) | 96 | 0 | 0 | 0 | 0 | 92 | 0/92 | 0 | 0 | 0 | 0 | 0 |
| Lithuania | 96 (16/80) | 96 | 0 | 1 | 0 | 0 | 16 | 14/16 | 0 | 0 | 0 | 0 | 55 |
| Scotland | 90 (87/3) | 90 | 0 | 0 | 0 | 0 | 87 | 0/87 | 2 | 0 | 0 | 0 | 0 |
| Malta | 87 (87/0) | 87 | 0 | 0 | 0 | 0 | 87 | 0/87 | 0 | 0 | 0 | 0 | 0 |
| Czechia | 62 (0/62) | 62 | 0 | 0 | 0 | 0 | 0 | 0/0 | 0 | 0 | 0 | 0 | 0 |
| Estonia | 60 (30/30) | 60 | 0 | 0 | 0 | 0 | 30 | 30/30 | 0 | 0 | 0 | 0 | 45 |
| Romania | 49 (48/1) | 49 | 0 | 0 | 0 | 0 | 48 | 0/48 | 0 | 0 | 0 | 0 | 0 |
| Slovakia | 40 (0/40) | 40 | 0 | 0 | 0 | 0 | 0 | 0/0 | 0 | 0 | 0 | 0 | 0 |
| Latvia | 35 (19/16) | 35 | 0 | 0 | 0 | 0 | 18 | 18/19 | 0 | 0 | 0 | 0 | 35 |
| Northern Ireland | 33 (32/1) | 33 | 0 | 0 | 0 | 0 | 32 | 0/32 | 1 | 0 | 0 | 0 | 0 |
| Slovenia | 29 (21/8) | 29 | 0 | 0 | 0 | 0 | 21 | 6/21 | 0 | 0 | 0 | 0 | 29 |
| Luxembourg | 17 (0/17) | 17 | 0 | 0 | 0 | 0 | 0 | 0/0 | 0 | 0 | 0 | 0 | 0 |

Napi lezárás, fürdési tilalom, mérgező algavirágzás, szennyvízkifolyás, áramlat- és zászlójelzés, strandőr és szezon, medúza és UV: ezekre a katalógusban még nincs külön adatfajta. A napi kutatás ezeket is keresi (lásd docs/scheduled-source-task.md).

## Hivatalos fürdőhelyek, amelyek hiányoznak a katalógusból

Az EEA 2025-ös fürdővíz-listájában 21667 tengeri és tavi fürdőhely van; ebből 1190 nincs a katalógusban.

| Ország | Hiányzó |
| --- | ---: |
| France | 416 |
| Spain | 164 |
| Portugal | 118 |
| Poland | 100 |
| Czechia | 91 |
| Netherlands | 78 |
| Hungary | 45 |
| Germany | 37 |
| Switzerland | 25 |
| Lithuania | 24 |
| Slovenia | 20 |
| Finland | 15 |
| Belgium | 14 |
| Italy | 12 |
| Latvia | 10 |
| Croatia | 8 |
| Austria | 6 |
| Estonia | 5 |
| Sweden | 2 |

## Megosztott mérő források

| Forrás | Állapot | Utolsó ellenőrzés | Mérés ideje |
| --- | --- | --- | --- |
| Environment Agency · quality | unavailable | 2026-12-19T04:53:47.112+00:00 | – |
| Forum Virium Helsinki · UiRaS (CC BY 4.0) · temperature | available | 2026-12-19T07:38:47.731+00:00 | 2026-12-19T07:02:35.440Z |
| HungaroMet · storm | unavailable | 2026-12-19T08:06:47.804+00:00 | – |
| HungaroMet · temperature | unavailable | 2026-12-19T08:06:47.804+00:00 | – |
| HungaroMet · waveForecast | available | – | – |
| HungaroMet · wind | available | 2026-12-19T08:06:47.804+00:00 | 2026-12-19T08:06:00Z |
| HungaroMet · windForecast | available | – | – |
| LHMT · Meteo LT (CC BY-SA 4.0) · temperature | available | 2026-12-19T07:52:47.801+00:00 | 2026-12-19T07:00:00.000Z |
| NNGYK · quality | unavailable | 2026-12-18T16:52:44.316+00:00 | – |

## Országonként

| Ország | Helyszín | Hibás | Figyelmeztetés | Mért | Hiányzó parttájolás | Nincs éves minősítés |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Italy | 5455 | 0 | 4741 | 0 | 4741 | 0 |
| France | 2660 | 0 | 1747 | 0 | 1747 | 0 |
| Germany | 2239 | 0 | 301 | 0 | 301 | 0 |
| Spain | 2034 | 0 | 1881 | 0 | 1881 | 0 |
| Greece | 1734 | 0 | 1703 | 0 | 1703 | 0 |
| Denmark | 1040 | 0 | 887 | 0 | 887 | 0 |
| Croatia | 991 | 0 | 928 | 0 | 928 | 0 |
| Netherlands | 669 | 0 | 29 | 0 | 29 | 0 |
| Poland | 638 | 0 | 91 | 0 | 91 | 0 |
| Portugal | 536 | 0 | 442 | 0 | 442 | 0 |
| Sweden | 478 | 0 | 238 | 0 | 238 | 0 |
| England | 391 | 0 | 373 | 13 | 361 | 0 |
| Finland | 289 | 0 | 62 | 3 | 62 | 0 |
| Austria | 254 | 0 | 0 | 0 | 0 | 0 |
| Hungary | 247 | 0 | 148 | 148 | 0 | 0 |
| Ireland | 148 | 0 | 124 | 0 | 124 | 0 |
| Switzerland | 135 | 0 | 0 | 0 | 0 | 0 |
| Cyprus | 123 | 0 | 108 | 0 | 108 | 0 |
| Albania | 119 | 0 | 113 | 0 | 113 | 0 |
| Belgium | 117 | 0 | 15 | 0 | 15 | 0 |
| Wales | 109 | 0 | 106 | 0 | 106 | 0 |
| Bulgaria | 96 | 0 | 92 | 0 | 92 | 0 |
| Lithuania | 96 | 0 | 2 | 1 | 2 | 0 |
| Scotland | 90 | 0 | 87 | 0 | 87 | 0 |
| Malta | 87 | 0 | 87 | 0 | 87 | 0 |
| Czechia | 62 | 0 | 0 | 0 | 0 | 0 |
| Estonia | 60 | 0 | 0 | 0 | 0 | 0 |
| Romania | 49 | 0 | 48 | 0 | 48 | 0 |
| Slovakia | 40 | 0 | 0 | 0 | 0 | 0 |
| Latvia | 35 | 0 | 1 | 0 | 1 | 0 |
| Northern Ireland | 33 | 0 | 32 | 0 | 32 | 0 |
| Slovenia | 29 | 0 | 15 | 0 | 15 | 0 |
| Luxembourg | 17 | 0 | 0 | 0 | 0 | 0 |

## Lehetséges duplikátumok (első 50)

| Azonosítók | Nevek | Ország | Távolság |
| --- | --- | --- | ---: |
| eea-AL101 / eea-AL102 | VELIPOJA / VELIPOJA | Albania | 378 m |
| eea-AL101 / eea-AL103 | VELIPOJA / VELIPOJA | Albania | 611 m |
| eea-AL102 / eea-AL103 | VELIPOJA / VELIPOJA | Albania | 248 m |
| eea-AL102 / eea-AL104 | VELIPOJA / VELIPOJA | Albania | 903 m |
| eea-AL103 / eea-AL104 | VELIPOJA / VELIPOJA | Albania | 674 m |
| eea-AL103 / eea-AL105 | VELIPOJA / VELIPOJA | Albania | 962 m |
| eea-AL104 / eea-AL105 | VELIPOJA / VELIPOJA | Albania | 289 m |
| eea-AL105 / eea-AL106 | VELIPOJA / VELIPOJA | Albania | 898 m |
| eea-AL106 / eea-AL107 | VELIPOJA / VELIPOJA | Albania | 590 m |
| eea-AL110 / eea-AL111 | POGRADEC / POGRADEC | Albania | 838 m |
| eea-AL201 / eea-AL202 | SHENGJIN / SHENGJIN | Albania | 759 m |
| eea-AL202 / eea-AL203 | SHENGJIN / SHENGJIN | Albania | 742 m |
| eea-AL203 / eea-AL204 | SHENGJIN / SHENGJIN | Albania | 687 m |
| eea-AL204 / eea-AL205 | SHENGJIN / SHENGJIN | Albania | 847 m |
| eea-AL206 / eea-AL208 | TALE / TALE | Albania | 613 m |
| eea-AL206 / eea-AL207 | TALE / TALE | Albania | 278 m |
| eea-AL207 / eea-AL208 | TALE / TALE | Albania | 336 m |
| eea-AL501 / eea-AL502 | DURRES / DURRES | Albania | 236 m |
| eea-AL502 / eea-AL503 | DURRES / DURRES | Albania | 847 m |
| eea-AL504 / eea-AL505 | DURRES / DURRES | Albania | 540 m |
| eea-AL504 / eea-AL506 | DURRES / DURRES | Albania | 719 m |
| eea-AL504 / eea-AL507 | DURRES / DURRES | Albania | 994 m |
| eea-AL505 / eea-AL508 | DURRES / DURRES | Albania | 943 m |
| eea-AL505 / eea-AL506 | DURRES / DURRES | Albania | 182 m |
| eea-AL505 / eea-AL507 | DURRES / DURRES | Albania | 458 m |
| eea-AL506 / eea-AL508 | DURRES / DURRES | Albania | 762 m |
| eea-AL506 / eea-AL509 | DURRES / DURRES | Albania | 948 m |
| eea-AL506 / eea-AL507 | DURRES / DURRES | Albania | 277 m |
| eea-AL507 / eea-AL508 | DURRES / DURRES | Albania | 488 m |
| eea-AL507 / eea-AL509 | DURRES / DURRES | Albania | 675 m |
| eea-AL508 / eea-AL509 | DURRES / DURRES | Albania | 189 m |
| eea-AL508 / eea-AL510 | DURRES / DURRES | Albania | 525 m |
| eea-AL509 / eea-AL510 | DURRES / DURRES | Albania | 336 m |
| eea-AL509 / eea-AL511 | DURRES / DURRES | Albania | 882 m |
| eea-AL510 / eea-AL512 | DURRES / DURRES | Albania | 804 m |
| eea-AL510 / eea-AL511 | DURRES / DURRES | Albania | 546 m |
| eea-AL511 / eea-AL512 | DURRES / DURRES | Albania | 258 m |
| eea-AL513 / eea-AL514 | DURRES / DURRES | Albania | 177 m |
| eea-AL513 / eea-AL515 | DURRES / DURRES | Albania | 770 m |
| eea-AL514 / eea-AL515 | DURRES / DURRES | Albania | 593 m |
| eea-AL515 / eea-AL516 | DURRES / DURRES | Albania | 580 m |
| eea-AL515 / eea-AL517 | DURRES / DURRES | Albania | 786 m |
| eea-AL516 / eea-AL517 | DURRES / DURRES | Albania | 207 m |
| eea-AL516 / eea-AL518 | DURRES / DURRES | Albania | 940 m |
| eea-AL517 / eea-AL518 | DURRES / DURRES | Albania | 734 m |
| eea-AL518 / eea-AL519 | DURRES / DURRES | Albania | 275 m |
| eea-AL518 / eea-AL520 | DURRES / DURRES | Albania | 695 m |
| eea-AL518 / eea-AL521 | DURRES / DURRES | Albania | 897 m |
| eea-AL519 / eea-AL520 | DURRES / DURRES | Albania | 420 m |
| eea-AL519 / eea-AL521 | DURRES / DURRES | Albania | 623 m |

A helyszínenkénti részletek a mellette lévő JSON fájlban vannak (csak a problémás helyszínek).
