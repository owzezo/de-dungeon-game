# De Dungeon Game

Een dungeon game die je in de terminal speelt.

## Spelen

1. Download de game via [jDeploy](https://www.jdeploy.com/gh/owzezo/de-dungeon-game).
2. Installeer de game.
3. Dubbelklik op **De Dungeon Game**. Er opent een terminalvenster waarin je meteen kunt spelen.

## Website

> **Nog te doen:** onze website staat nog niet online. We moeten GitHub Pages nog aanzetten via
> **Settings > Pages > Source: GitHub Actions**. Daarna komt de website op
> `https://owzezo.github.io/de-dungeon-game/`.

Op de website laten we zien hoe je de game installeert en wat er per versie is veranderd.
De code staat in de map [website](website/).

## Een nieuwe versie uitbrengen

We ontwikkelen de game in GitLab. Deze GitHub repository is een mirror daarvan, die we gebruiken voor de releases en de website.

1. We pushen onze wijzigingen naar `dev` in GitLab en maken een tag aan, bijvoorbeeld `v1.2.0`.
2. De mirror zet de jars van `dev` en de tag door naar GitHub.
3. De workflow [jDeploy](.github/workflows/jdeploy.yml) bouwt de installers en maakt de GitHub Release aan.
4. Als dat gelukt is, start de workflow [Website](.github/workflows/website.yml). Die haalt de releases op, controleert en bouwt de website en zet hem op GitHub Pages.
5. De nieuwe versie staat bovenaan op de website.

Stap 4 en 5 werken nu nog niet omdat github pages nog niet geconfigeerd is
