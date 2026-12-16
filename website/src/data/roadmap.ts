// Roadmap op de site, gebaseerd op de stageplanning in Confluence (pagina "Milestones").
// Pas dit bestand aan als een stage af is of de planning verandert.
// status: 'klaar' is af, 'bezig' wordt nu aan gewerkt, 'gepland' komt daarna

export type RoadmapStatus = 'klaar' | 'bezig' | 'gepland';

export interface RoadmapMilestone {
  label: string;
  title: string;
  when: string;
  status: RoadmapStatus;
  items: string[];
}

export const roadmap: RoadmapMilestone[] = [
  {
    label: 'Stage 1',
    title: 'Samen spelen',
    when: 'December 2026',
    status: 'klaar',
    items: ['Een lobby maken of joinen', 'Samen door dezelfde wereld lopen', 'Geen centrale server nodig'],
  },
  {
    label: 'Stage 2',
    title: 'Samen handelen',
    when: 'December 2026',
    status: 'bezig',
    items: ['Kisten openen en spullen oppakken', 'Aanvallen, ook op monsters', 'Chatten met andere spelers', 'Met 5 spelers tegelijk'],
  },
  {
    label: 'Stage 3',
    title: 'Uitbreiden, opslaan en overnemen',
    when: 'December 2026',
    status: 'gepland',
    items: [
      'Nieuwe monsters en objecten toevoegen terwijl je speelt',
      'Het spel pauzeren, opslaan en later verder spelen',
      'Valt een speler weg, dan neemt een agent het over',
      'Met 10 spelers tegelijk',
    ],
  },
  {
    label: 'Stage 4',
    title: 'Het complete spel',
    when: 'Januari 2027',
    status: 'gepland',
    items: [
      'Twee spelmodi: Free For All en Capture the Flag',
      'Je eigen agent programmeren',
      'Terugkomen na een verbroken verbinding',
      'Teamchat bij Capture the Flag',
      'Met 25 spelers tegelijk',
    ],
  },
  {
    label: 'Stage 5',
    title: 'Grote potjes',
    when: 'Januari 2027',
    status: 'gepland',
    items: ['Tot 50 spelers in één spel', 'Een spel aanvullen met agents'],
  },
];

export const STATUS_LABELS: Record<RoadmapStatus, string> = {
  klaar: 'Klaar',
  bezig: 'Bezig',
  gepland: 'Gepland',
};
