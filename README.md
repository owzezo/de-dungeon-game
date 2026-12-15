# De Dungeon Game

Download de game via https://www.jdeploy.com/gh/owzezo/de-dungeon-game

Dubbelklik na het installeren op De Dungeon Game. Er gaat een terminalvenster open met de game erin.


Flow voor website:
 GitLab                       GitHub (spiegel)
 ──────                       ────────────────
 1. Jullie pushen naar main
    en zetten tag v1.2.0  ──► 2. Spiegel pusht main + tag v1.2.0
                                      │
                                      ▼
                              3. Workflow "jDeploy" (bestond al)
                                 bouwt installers en maakt
                                 GitHub Release v1.2.0 aan
                                      │ klaar (workflow_run)
                                      ▼
                              4. Workflow "Website" (nieuw)
                                 a. npm test
                                 b. sync-releases: haalt releases op via de API
                                    en maakt vX.md voor elke versie zonder bestand
                                 c. bestanden als artifact "release-markdown"
                                 d. check + build + site-tests
                                 e. deploy naar GitHub Pages
                                      │
                                      ▼
                              5. owzezo.github.io/de-dungeon-game
                                 toont v1.2.0 bovenaan