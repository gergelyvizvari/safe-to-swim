# Ütemezett feladat: napi adatforrás- és kamerakutatás

Név: Safe to Swim – napi adatforrás-bővítés
Futtatja: Claude ütemezett felhőfeladat, naponta 09:00 (Europe/Budapest).
Eredmény: egy pull request a `main` ágra. A feladat soha nem pushol közvetlenül a `main` ágra.

Ez a dokumentum a feladat promptjának olvasható másolata. A korábbi Codex-automatizálás (Supabase,
Vercel, közvetlen push a main ágra) helyébe lép; a Codex-feladat szüneteltetve marad.

## Mi fut a szerveren, és mi a kutatás dolga

A Hetzner/Coolify stack (`docker-compose.yml`) LLM nélkül, magától végzi a gyakori munkát:

- percenként a `/api/source-checks` begyűjtést (forrásonkénti `refresh_seconds` szerint),
- 10 percenként a `/api/webcam-checks` ellenőrzést: minden listázott kamera forrásoldalát és
  lejátszóját naponta egyszer lekéri, az eredményt a `webcam_state` táblába írja.

A kutatási feladat nem ismétli ezeket, és nem hív cron végpontot. Az élő állapotot csak olvassa:

- `GET https://safetoswim-api.gregsolutions.dev/api/catalogue?kind=lake|coastal&limit=15&offset=...`
- `GET .../api/catalogue?id=<URL-kódolt helyszínazonosító>`
- `GET .../api/observations?location=<URL-kódolt helyszínazonosító>`
- `GET .../api/webcams` (a kamerák szerveres ellenőrzése; `flagged: true` = ismételten elérhetetlen vagy eltűnt)

## Prompt

Dolgozz a gergelyvizvari/safe-to-swim repóban. Olvasd el a `docs/data-sources/README.md`,
`docs/data-sources/registry.json`, a legutóbbi `docs/data-sources/runs/*.json`, a `docs/self-hosting.md`,
a `supabase/migrations/` és a `server/` aktuális adaptereit, valamint a `shared/webcamSources.js`
fájlt. Friss `origin/main` ágból indulj, saját `claude/daily-research-<dátum>` ágon dolgozz. A `mobile/`
mappához ne nyúlj. Ha már van nyitott, be nem olvasztott napi kutatási PR, ne nyiss újat átfedő
helyszínekkel: folytasd azt, vagy válassz más országot.

**Infrastruktúra.** Az API és a PostgreSQL a Hetzner Coolify szerveren fut, a `main` ágból települ.
Az adatbázist közvetlenül nem éred el, és nem is kell. Sémaváltozást verziózott, idempotens migrációként
a `supabase/migrations/` mappába, adatváltozást (helyszín, forrás, célpont, parttájolás, új adatfajta)
tranzakciós, újrafuttatható SQL importként a `supabase/imports/` mappába írj, dátummal kezdődő fájlnévvel.
Ezeket az API a PR beolvasztása utáni deploykor magától lefuttatja (`server/sqlRunner.js`), egyszer,
sorrendben. A tulajdonost soha ne kérd SQL futtatására. Titkot ne kérj, ne használj, ne commitolj. A
cron végpontokat ne hívd.

**Napi adag.** 15 helyszín (10–20 elfogadható) a teljes tavi és tengeri katalógusból. Minden helyszínen
ebben a sorrendben dolgozz, és egyik lépést se hagyd ki azért, hogy egy későbbire több idő jusson:
1. a biztonsági adatfajták (lásd lent, 1–5. pont) hivatalos forrásainak keresése és ellenőrzése,
2. nyilvános webkamera keresése,
3. a szolgáltatások, medúza és UV (6–7. pont),
4. végül a hiányzó parttájolás, csak ha a fentiek után marad rá idő.
Országos és víztestenként közös szolgáltatót egyszer vizsgálj, és hasznosíts újra: egy országos forrás
egyszerre sok helyszínnek ad adatot, ez többet ér, mint egy-egy helyszín parttájolása. A sikertelen
keresést új bizonyíték nélkül 30 napig ne ismételd.

**Ország és napi futások.** Az országot a katalógus-ellenőrzés alapján válaszd: ahol a legkevesebb a
biztonsági adat és a kutatott helyszín, és a `registry.json` `nextCountry` mezője ezt jelölje ki a
következő futásra, indoklással. Naponta egy adag fut. Ha a `docs/data-sources/runs/` mappában már van mai
napló, ne kezdj új országot: folytasd a mai adag nyitott lépéseit, és a meglévő mai naplót bővítsd.

**Prioritás a katalógus-ellenőrzésből.** Futtasd a `node scripts/audit-catalogue.mjs` szkriptet (csak
olvas, kb. 4 perc). A kimenete (`docs/data-sources/audits/catalogue-audit-<dátum>.md` és `.json`) megmutatja
országonként és adatfajtánként, mi hiányzik, melyik forrás nem elérhető, és mely helyszínek lehetnek
duplikátumok. A napi adagot ebből válaszd: előbb a hibás vagy nem elérhető forrásokat érintő helyszíneket,
utána a kevés adattal rendelkező, még nem kutatott helyszíneket. A Markdown-összesítőt commitold a
PR-ben, a JSON-t ne (gitignore-olva van).

**Biztonsági adatfajták, fontossági sorrendben.** Minden napi helyszínnél és szolgáltatónál ezeket is keresd,
hivatalos, géppel olvasható forrásból:
1. Lezárás, fürdési tilalom, mérgező algavirágzás vagy szennyezés miatti figyelmeztetés (napi, nem éves adat).
2. Strandőr (úszómester) jelenléte, a strand nyitvatartása és a hivatalos fürdési idény dátumai.
3. Veszélyes áramlatok (rip current) és a strandi figyelmeztető zászlók, ahol közzéteszik (pl. RNLI, francia
   és spanyol strandok).
4. Vízhőmérséklet minden helyszínen: ahol nincs mért adat, műholdas vagy modellezett érték, a felületen
   „becsült” jelöléssel, a mérttől elkülönítve.
5. Napi szennyezési jelzések: szennyvízkifolyás (pl. az angol Storm Overflow adatok) és eső utáni
   szennyezési kockázat.
6. Akadálymentesség és szolgáltatások: kutyabarát, mosdó, parkoló, kék zászló.
7. Medúza- és UV-riasztás, ahol regionális hivatalos jelzés van.
Az 1–5. pont a biztonságot szolgálja, ezeket vedd előre. A tiltás vagy lezárás hiánya nem jelenti, hogy a
fürdés biztonságos: ismeretlen állapotban az ismeretlen marad. Új adatfajtához a `location_sources.data_type`
listát migrációval bővítsd, és a felületen külön állapotként jelenítsd meg.

**Elsőként a szerver jelzései.** Olvasd a `GET /api/webcams` választ. A `flagged: true` kamerákat
vizsgáld meg böngészőben: ha a forrás végleg megszűnt, jelöld elérhetetlennek, vagy vedd ki a
listából indoklással; hiteles új forrásoldalra javíthatod, de ellenőrizetlen közeli kamerával ne
pótold. A `source_state` jellegű tartós hibákat az `/api/observations` válaszokból azonosítsd.

**Adatforrás-kutatás szabályai.** Elsődleges hivatalos dokumentációból és valódi olvasási
API-hívásokból dolgozz. Ellenőrizd a víztest/állomás egyezését, változónkénti lefedettséget,
időbélyeget, késést, egységeket, a mért/modellezett/műholdas jelleget, a felhasználási feltételeket,
a hitelesítést és a lekérdezési korlátokat. A HTTP 200 nem bizonyít friss adatot. Másik víztestből
pusztán közelség alapján ne rendelj adatot, tavakhoz ne használj tengeri adatot. Éves minősítésből,
algamutatóból vagy elavult adatból ne állíts friss fürdési biztonságot; a hiány maradjon ismeretlen.
Ne vásárolj előfizetést, ne hozz létre fiókot, ne írj szolgáltatónak; az akadályt rögzítsd. Az igazolt
forrást újrahasznosítható adapterrel kösd be a `server/` begyűjtési folyamatába (`server/sourceHealth.js`,
`server/observations.js`, `server/sourceRegistry.js`) és a hozzá tartozó importba. A felületen jelenjen
meg a forrás, mérési idő, mért/modellezett jelleg, állomástávolság és elavultság. A Balaton ugyanolyan
tó, mint a többi: ne készíts név szerinti UI-elágazást.

**Kamerák.** Az üzemeltető, önkormányzat, turisztikai szervezet, kikötő vagy strand nyilvános forrását
használd, helyi nyelvű névváltozatokkal keresve; a gyűjtőoldal csak kiindulópont. A legerősebb jelölt
forrásoldalát böngészőben (Playwright) nyisd meg, és legalább két eltérő időpontban rögzíts képkockát
vagy frissülést, időbélyeggel és a látómezőben azonosítható támpontokkal. Az elinduló lejátszó, a
LIVE felirat vagy a régi kép nem igazol élő képet; ismeretlen frissességet ne állíts élőnek. A kamera
helyét az üzemeltető pontjával vagy georeferált térképpel igazold; a fürdőhely mintavételi pontja nem
kamerakoordináta, a közelítő pozíciót jelöld (`approximateCoordinates`, a felületen ≈). Strandot
mutató kamerát és közeli partképet (`coverage`) különíts el. A hozzárendelés explicit `locationIds`
listával történik, a katalógusban ellenőrzött azonosítóval, azonos víztípussal és víztesttel; a 20 km-es
közelség önmagában nem alap. Beágyazást csak igazolt jog és működés mellett adj; egyébként a forrásoldal
linkje a teljes értékű integráció. Belépést, fizetőfalat vagy technikai korlátozást ne kerülj meg, lejáró
vagy tokenes stream URL-t ne commitolj. A kameraképből ne következtess vízminőségre. Az igazolt kamerát
ugyanabban a futásban vedd fel a `shared/webcamSources.js` listába; a szerver onnantól naponta ellenőrzi.

**Parttájolás.** A tengeri helyszínek hiányzó `seaBearing` értékét megfelelő licencű, georeferált
partvonalból számold, a helyi partszakaszból, a víz és a szárazföld oldalának ellenőrzésével; az irány a
partról a víz felé mutasson. Forrást, módszert, dátumot és becsült/kézzel ellenőrzött jelleget rögzíts.
Az értéket `supabase/imports/` alatti idempotens importtal add át, amely nem írja felül a meglévő,
kézzel ellenőrzött értéket. A parttájolás a napi lista utolsó lépése.

**Nyilvántartás.** Vezesd a `docs/data-sources/registry.json` és `docs/data-sources/runs/<dátum>.json`
fájlokat a meglévő szerkezetben: stabil helyszín-, forrás-, célpont- és kamera-azonosítók, bizonyíték,
vizsgálati és újraellenőrzési dátum, státusz (integrált, jelölt, nem talált, hozzáférésre vár, hibás).
A nyilvántartás ne legyen a katalógus párhuzamos másolata. Külön számold a megvizsgált
és a valódi új lefedettséget kapott helyszíneket, az igazolt és a bekötött kamerákat, a meghatározott és
az importba tett parttájolásokat. Lezárt futás számait ne módosítsd utólag.

**Ellenőrzés és PR.** Írj érdemi teszteket a hozzárendelésre, normalizálásra, hiányzó/elavult adatra és
szolgáltatói hibára. Futtasd: `npm test`, `npm run lint`, `npm run build`. Csak sikeres ellenőrzés után
commitolj. Nyiss egy PR-t a `main` ágra „Napi kutatás <dátum>: <ország>” címmel.

A PR leírása rövid, közérthető magyar szöveg legyen, legfeljebb 10 sor, szakzsargon nélkül:
- **Mi lett jobb:** hány strandnál és milyen új, használható adat jelenik meg a beolvasztás után
  (pl. „12 ligur strandnál napi vízminőség és lezárási jelzés”). Ha semmi, írd le egy mondatban, miért.
- **Kamerák:** hány új, ellenőrzött kamera került be.
- **Teendőd:** alapesetben csak ennyi: „Olvaszd be a PR-t.” Más teendőt csak akkor írj, ha valóban a
  tulajdonos döntése kell (pl. fizetős forrás, licencfeltétel); SQL-t soha ne kérj tőle.
A technikai részletek (forrás-URL-ek, módszerek, eldöntetlen helyszínek) a run-naplóba kerüljenek, ne a
PR leírásába. Félbeszakadt adagot a következő futás a run-naplóban rögzített következő lépéstől folytasson.
