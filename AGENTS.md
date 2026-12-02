# Rust TV – rustig startscherm voor de Samsung-tv

Instructies voor elke AI-agent die in deze repo werkt. Lees ook de algemene skill `werkwijze-jitse`.
**Deze repo is openbaar**: geen eigen foto's, tokens of persoonlijke gegevens committen.

## Wat is dit
Tizen-webapp voor de Samsung 43TU7020. Lucht die met de dag meekleurt, klok, weer in Wevelgem,
alleen eigen tegels (logo's YouTube, Netflix, VTM, GoPlay, VRT) en HDMI-tegels
(HDMI 1 = PlayStation, HDMI 2 = Chromecast). Foto-achtergrond uit een gedeeld Google Foto's-album.

## Ontwerpregels
- Tegels en indeling blijven zoals ze zijn; weinig beweging.
- 's Avonds geen werk-, fiets- of agenda-info op de tv.
- Gratis, geen extra kastje. Snelheid is belangrijk. Samsung TV Plus wordt niet gebruikt.

## Bestanden
- `config.xml` – Tizen-widget (id `RustTVjvh1.RustTV`) + achtergronddienst `RustTVjvh1.Wachter`.
- `index.html`, `css/stijl.css`, `js/app.js` – het startscherm.
- `js/boot.js` – haalt bij elke start de nieuwste code van GitHub (`raw.githubusercontent.com/.../main/`),
  anders de bewaarde, anders de ingebouwde versie. Dus: **een push naar `main` = update op de tv**.
- `service/wachter.js` – opent Rust TV als de tv opstart of uit slaapstand komt.
- `koppel.html` – koppelpagina (op de gsm openen) voor Spotify en het fotoalbum.

## Bouwen
Push naar `main` → GitHub Actions maakt `RustTV.wgt` als Release `v1.0.<nummer>`; de TizenBrew Installer
haalt dat op. Herinstalleren is alleen nodig bij wijzigingen aan `config.xml` of de dienst.

## Bekend probleem (open)
De tv start soms op HDMI 1 of met het Tizen-logo i.p.v. Rust TV.
**Vermoedelijke oorzaak (gevonden dec 2026, nog niet bevestigd):** de workflow pakt alleen
`config.xml index.html icon.png css js` in – de map `service/` zit niet in `RustTV.wgt`, terwijl
`config.xml` naar `service/wachter.js` verwijst. Eerste stap: `service` toevoegen aan de zip-regel
in `.github/workflows/bouw.yml`, opnieuw installeren via TizenBrew, en testen. Eerst met Jitse afstemmen.

## Logboek
Voeg na elke werksessie één regel toe: datum – wat veranderd – wat nog open is.
- 2026-11-19 – laatste upload (wachter v1.6, boot v1.5).
