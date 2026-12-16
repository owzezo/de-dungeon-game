# DungeonGame website

Openbare downloadpagina voor DungeonGame op GitHub Pages: https://owzezo.github.io/de-dungeon-game/

Een statische [Astro](https://astro.build) site met één pagina: de nieuwste versie met downloadknop, installatiestappen per besturingssysteem, de patch notes van de nieuwste versie en alle oudere versies. Alle downloads verwijzen naar de GitHub Releases van deze repo.

## Lokaal draaien

Je hebt Node.js 22.23 of nieuwer nodig.

```sh
cd website
npm install
npm run dev
```

Open daarna http://localhost:4321/de-dungeon-game/ (het pad hoort bij de GitHub Pages projectpagina).

| Commando | Wat het doet |
| --- | --- |
| `npm run dev` | Ontwikkelserver met live herladen |
| `npm run build` | Bouwt de site naar `dist/` |
| `npm run preview` | Bekijkt de gebouwde site |
| `npm run check` | Typecheck van alle Astro en TypeScript bestanden |
| `npm run sync-releases` | Haalt de GitHub Releases op en maakt ontbrekende releasebestanden |

## Hoe een release op de site komt

1. Je zet op GitLab een tag zoals `v1.2.0`. De GitLab spiegel pusht die naar GitHub.
2. De workflow `jDeploy` op GitHub bouwt de installers en maakt de GitHub Release aan.
3. Daarna start de workflow `Website` (`.github/workflows/website.yml`). Die draait `npm run sync-releases`, bouwt de site en zet hem op GitHub Pages.

`sync-releases` maakt voor elke release zonder bestand een `src/content/releases/vX.Y.Z.md` met de juiste downloadlinks en checksums. Die bestanden worden **niet** teruggecommit: GitHub `main` is een spiegel van GitLab, een commit daar zou bij de volgende push van GitLab verdwijnen of de spiegel breken. Ze worden bij elke build opnieuw gemaakt en staan ook als artifact `release-markdown` bij de workflow run.

### Patch notes schrijven

Kies een van deze twee manieren:

- **In de GitHub Release.** Bewerk de release op GitHub en zet de notes in de beschrijving met de koppen hieronder. Het opslaan start de workflow opnieuw.
- **Als bestand in GitLab.** Download het artifact `release-markdown` (of draai `npm run sync-releases` lokaal), vul de patch notes in en commit `website/src/content/releases/vX.Y.Z.md` in GitLab. Een bestand dat in de repo staat gaat altijd voor op de GitHub Release, ook voor de downloadlinks.

De site laat het hele markdownbestand zien, dus vet, links, `code` en plaatjes werken ook. Gebruik voor de secties deze drie koppen, elke kop komt links naast zijn lijst te staan.

```md
## Nieuw

- Iets nieuws

## Verbeterd

- Iets beters

## Opgelost

- Een opgeloste bug
```

### Een release met de hand toevoegen

Maak `src/content/releases/v1.2.0.md`:

```md
---
version: "1.2.0"
date: 2027-01-15
downloads:
  windows:
    url: "https://github.com/owzezo/de-dungeon-game/releases/download/v1.2.0/De.Dungeon.Game.Installer-win-x64-1.2.0_26HQ.exe"
    sha256: "64 hexadecimale tekens"
  macos-arm64:
    url: "https://github.com/owzezo/de-dungeon-game/releases/download/v1.2.0/De.Dungeon.Game.Installer-mac-arm64-1.2.0_26HQ.tgz"
  macos-x64:
    url: "https://github.com/owzezo/de-dungeon-game/releases/download/v1.2.0/De.Dungeon.Game.Installer-mac-x64-1.2.0_26HQ.tgz"
  linux:
    url: "https://github.com/owzezo/de-dungeon-game/releases/download/v1.2.0/De.Dungeon.Game.Installer-linux-x64-1.2.0_26HQ.tar.gz"
---

## Nieuw

- ...
```

- De bestandsnaam moet `v` + versie zijn.
- `sha256` is optioneel. Het script vult hem in, maar de site toont hem niet.
- Een platform mag ontbreken.
- De nieuwste versie wordt bepaald op versienummer (1.10.0 is nieuwer dan 1.9.0), niet op datum.

### Veiligheid

- De build faalt als een downloadlink niet begint met `https://github.com/owzezo/de-dungeon-game/releases/download/v<versie van dat bestand>/`.
- De site is volledig statisch. Het `GITHUB_TOKEN` wordt alleen in de workflow gebruikt voor de GitHub API en komt niet in de site.
- De GitHub Actions zijn vastgezet op een commit SHA.

## Eenmalig instellen op GitHub

- **Settings → Pages → Source:** kies **GitHub Actions**.
- De token waarmee GitLab naar GitHub spiegelt, heeft de `workflow` scope nodig. Anders weigert GitHub de push van `.github/workflows/website.yml`.

## Besturingssysteem detectie

Een klein script (`src/scripts/os-adapt.ts`) past de pagina aan het besturingssysteem van de bezoeker aan:

- de downloadknop
- het terminalvenster rond de screenshot
- de geselecteerde installatietab en stap 3

Zonder JavaScript is Windows de standaard. In Chromium browsers kiest de knop op een Intel Mac de Intel download. Andere browsers krijgen Apple Silicon.

## Mappen

```text
website/
├── scripts/sync-releases.mjs      GitHub Releases → markdown
├── src/
│   ├── assets/game.jpg            screenshot van de game
│   ├── components/                onderdelen van de pagina
│   ├── content/releases/          één markdown bestand per versie
│   ├── content.config.ts          content collection met schema
│   ├── lib/                       gedeelde logica (versies, links, OS detectie)
│   ├── scripts/os-adapt.ts        script in de browser
│   └── pages/index.astro          de pagina
```
