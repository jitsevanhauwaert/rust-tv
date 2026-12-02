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
- `service/wachter.js` – houdt het scherm in het oog: haalt Rust TV terug na de slaapstand,
  als je een app sluit of als de tv zelf een scherm toont. Leest daarvoor `127.0.0.1:8001`
  (`/api/v2/applications/<id>` → `{running, visible}`); logboek op `127.0.0.1:8131`.
- `koppel.html` – koppelpagina (op de gsm openen) voor Spotify en het fotoalbum.

## Bouwen
Push naar `main` → GitHub Actions maakt `RustTV.wgt` als Release `v1.0.<nummer>`; de TizenBrew Installer
haalt dat op. Herinstalleren is alleen nodig bij wijzigingen aan `config.xml` of de dienst.

## Opstarten: wat kan en wat niet (dec 2026)
De tv start vaak op HDMI 2 (Chromecast) i.p.v. Rust TV. Wat we nu weten:
- `service/` zat tot PR #1 niet in `RustTV.wgt`; dat is opgelost, maar was niet de oorzaak.
- **`on-boot` werkt niet voor sideloaded apps.** De tv start alleen diensten op die met een
  Partner-certificaat van Samsung zijn ondertekend; dat krijgen gewone ontwikkelaars niet.
  Ook op een koude start (stekker eruit) start niets van ons op.
- Wat wel werkt: de wachter draait als apart proces zolang de tv in slaapstand gaat, merkt het
  wakker worden aan een gat in de klok (> 20 s) en haalt Rust TV dan naar voren. Ook brengt hij
  Rust TV terug als je een app sluit of als de tv haar eigen scherm toont.
- Op de tv: **Instellingen → Algemeen → Slimme functies → Laatste app automatisch uitvoeren = Aan**
  en **Smart Hub automatisch starten = Uit**. Dat vangt de koude start op.
- Zwaardere optie voor een koude start: een SmartThings-cloudregel met `custom.launchapp`
  (zie de Skylight-aanpak). Vraagt een token en Rules API; nog niet geprobeerd.

## Logboek
Voeg na elke werksessie één regel toe: datum – wat veranderd – wat nog open is.
- 2026-11-19 – laatste upload (wachter v1.6, boot v1.5).
- 2026-12-02 – wachter v1.7 herschreven (terug na slaapstand, na het sluiten van een app, na
  Samsung-scherm), config 1.7.0 (web.service-feature, multitasking, `on-boot` weg), app v1.9 met
  wachter-log in de instellingen. Getest met een nagebootste tv in de browser. Open: installeren
  via Apps2Samsung en testen op de echte tv.
