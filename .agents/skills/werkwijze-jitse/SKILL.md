---
name: werkwijze-jitse
description: Gebruik bij elk bouwproject van Jitse (Rust-launcher, Rust TV, LPD-rapportage, spellenkast of iets nieuws) – hoe hij wil dat er gewerkt, getest, gepubliceerd en uitgelegd wordt.
---

# Werkwijze voor de bouwprojecten van Jitse

Jitse is leerkracht elektriciteit (praktijk) in Roeselare. Geen beroepsprogrammeur: hij bouwt
met AI-hulp en onderhoudt alles zelf via GitHub. Schrijf zo dat hij het later zelf kan volgen.

## Altijd eerst
1. Lees `AGENTS.md` in de repo (wat het project is, regels, open punten, logboek).
2. Herhaal in 1–2 zinnen wat je gaat doen. Bij een grote of onomkeerbare wijziging: eerst vragen.
3. Lees alleen de delen van grote bestanden die je nodig hebt (zoek op de markeringen of functienamen).

## Taal en stijl
- Nederlands (Vlaams), gewone woorden, korte zinnen. Geen jargon zonder uitleg.
- Commentaar in de code ook in het Nederlands: bovenaan elk bestand wat het doet, bij lastige
  stukken waarom.
- Antwoord kort: wat is veranderd, hoe test je het, wat moet Jitse zelf nog doen.

## Principes
- **Gratis.** Geen betaalde diensten, abonnementen of extra toestellen voorstellen.
- **Weinig gedoe.** Oplossingen die extra instellingen, accounts of handmatige stappen vragen,
  vindt Jitse snel te omslachtig. Kies de eenvoudigste werkende weg; zijn er meer stappen nodig,
  zet ze genummerd, met exact waar hij moet klikken.
- **Klein en veilig.** Liever één kleine wijziging die werkt dan een grote herschrijving.
  Bestaand ontwerp en bestaande keuzes respecteren (zie "Beslissingen" in AGENTS.md).
- **Geen geheimen in de code.** Tokens, wachtwoorden, IP-adressen en eigen foto's nooit committen –
  zeker niet in openbare repo's (rust-tv, spellenkast).

## Testen en publiceren
- Een push naar de hoofdbranch publiceert meestal meteen (APK-release, tv-update, website).
  Werk daarom op een aparte branch of vraag bevestiging voor je naar de hoofdbranch pusht.
- Waar een testomgeving bestaat (LPD: `lpd-rapportage-test`), daar eerst. Pas na "ok" van Jitse naar echt.
- Draai bestaande tests als die er zijn (Rust: `./gradlew testDebugUnitTest`; LPD-regels: `tests/`).
- Versienummers: volg de regel in AGENTS.md. Een nieuw hoofdnummer beslist Jitse zelf.

## Na elke werksessie
Voeg een regel toe aan het **Logboek** onderaan `AGENTS.md`: datum – wat veranderd – wat nog open is.
Werk ook "Openstaande wensen" bij. Zo kan elke andere AI-agent later meteen verder.
