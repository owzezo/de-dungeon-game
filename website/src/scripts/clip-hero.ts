const STEP_DURATION = 6500;

const SCRIPT_LINES: [string, string, string?][] = [
  ['cm', '# zoek-kist'],
  ['kw', 'up'],
  ['kw', 'up'],
  ['kw', 'right'],
  ['kw', 'around'],
  ['kw', 'interact', ':u'],
  ['kw', 'attack', ':r'],
];

const READER_LINES = [
  'Kaart. Je staat in een gang.',
  'Rechts van je ligt een kist.',
  'Twee ratten in de buurt, links.',
  'Henry3 zegt: pas op, rat links!',
];

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function makeElement(tag: string, className: string, text = ''): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function scriptRow(number: number, [className, word, argument]: [string, string, string?]): HTMLElement {
  const row = makeElement('div', 'row');
  const code = makeElement('span', '');
  code.append(makeElement('span', className, word));
  if (argument) {
    code.append(makeElement('span', 'arg', argument));
  }
  row.append(makeElement('span', 'no', String(number)), code);
  return row;
}

function setupClipHero(media: HTMLElement): void {
  const tabs = Array.from(media.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const items = Array.from(media.querySelectorAll<HTMLElement>('[data-step-item]'));
  const clips = Array.from(media.querySelectorAll<HTMLElement>('.clip'));
  const panel = media.querySelector<HTMLElement>('[role="tabpanel"]');
  const stage = media.querySelector<HTMLElement>('[data-stage]');
  // Met minder beweging aan begint alles stil, de bezoeker kan het zelf starten
  let paused = reduceMotion;
  // Los van pauze: na een eigen keuze blijft de video lopen maar schuift de stap niet meer door
  let autoAdvance = !reduceMotion;
  media.style.setProperty('--duration', `${STEP_DURATION}ms`);

  let current = 0;
  let autoTimer: number | undefined;
  let sceneTimers: number[] = [];

  const later = (action: () => void, delay: number): void => {
    sceneTimers.push(window.setTimeout(action, reduceMotion ? 0 : delay));
  };

  const typeInto = (target: Element, text: string, start: number, speed: number): void => {
    [...text].forEach((character, index) => later(() => target.append(character), start + index * speed));
  };

  const playScene = (scene: string): void => {
    sceneTimers.forEach(clearTimeout);
    sceneTimers = [];

    if (scene === 'agent') {
      const editor = media.querySelector('[data-tui-edit]');
      const command = media.querySelector('[data-tui-cmd]');
      if (!editor || !command) {
        return;
      }
      editor.replaceChildren();
      command.replaceChildren();
      typeInto(command, 'edit zoek-kist', 200, 50);
      SCRIPT_LINES.forEach((line, index) => later(() => editor.append(scriptRow(index + 1, line)), 1100 + index * 480));
      later(() => (command.textContent = 'run zoek-kist'), 4700);
    }

    // Voorbeeld van wat een schermlezer straks voorleest, de functie zelf komt nog
    if (scene === 'a11y') {
      const reader = media.querySelector('[data-tui-reader]');
      if (!reader) {
        return;
      }
      reader.replaceChildren();
      READER_LINES.forEach((text, index) =>
        later(() => {
          const line = makeElement('div', 'row spoken');
          line.append(makeElement('span', 'no', '>'), makeElement('span', '', text));
          reader.append(line);
        }, 400 + index * 1300),
      );
    }
  };

  // Het nummer "typt" zich in, net als bij de inspiratie
  const scrambleLabel = (tab: HTMLButtonElement, index: number): void => {
    const label = tab.querySelector('[data-tab-label]');
    const name = tab.dataset.label ?? '';
    if (!label) {
      return;
    }
    const finalText = `0${index + 1} ${name}`;
    if (reduceMotion) {
      label.textContent = finalText;
      return;
    }
    let frame = 0;
    const interval = window.setInterval(() => {
      frame++;
      const digit = frame < 3 ? ' ' : frame < 6 ? String(Math.floor(Math.random() * 9)) : String(index + 1);
      label.textContent = `0${digit} ${name}`;
      if (frame >= 6) {
        window.clearInterval(interval);
        label.textContent = finalText;
      }
    }, 45);
  };

  const select = (index: number, moveFocus = false): void => {
    const previous = items[current];
    current = index;
    const tab = tabs[index];

    tabs.forEach((candidate, candidateIndex) => {
      const selected = candidateIndex === index;
      candidate.setAttribute('aria-selected', String(selected));
      candidate.tabIndex = selected ? 0 : -1;
      const label = candidate.querySelector('[data-tab-label]');
      if (selected) {
        scrambleLabel(candidate, candidateIndex);
      } else if (label) {
        // Het nummer blijft staan, zo verspringen de tabs niet
        label.textContent = `0${candidateIndex + 1} ${candidate.dataset.label ?? ''}`;
      }
      // Balk opnieuw laten vollopen
      const bar = candidate.querySelector<HTMLElement>('.bar i');
      if (bar) {
        bar.style.animation = 'none';
        void bar.offsetWidth;
        bar.style.animation = '';
      }
    });

    clips.forEach((clip) => {
      const active = clip.dataset.scene === tab.dataset.scene;
      clip.classList.toggle('on', active);
      const video = clip.querySelector('video');
      if (!video) {
        return;
      }
      if (active && !paused) {
        video.currentTime = 0;
        // Autoplay kan geweigerd worden, dan blijft de poster staan
        video.play().catch(() => undefined);
      } else {
        video.pause();
      }
    });

    const next = items[index];
    if (previous && previous !== next) {
      previous.classList.remove('in');
      previous.classList.add('out');
      window.setTimeout(() => {
        previous.classList.remove('out');
        // Niet verbergen als hij intussen weer gekozen is
        if (items[current] !== previous) {
          previous.classList.add('is-hidden');
        }
      }, reduceMotion ? 0 : 400);
    }
    next.classList.remove('is-hidden');
    next.classList.remove('out');
    next.classList.add('in');

    panel?.setAttribute('aria-labelledby', tab.id);
    playScene(tab.dataset.scene ?? '');
    if (moveFocus) {
      tab.focus();
    }
    scheduleNext();
  };

  function scheduleNext(): void {
    window.clearTimeout(autoTimer);
    media.classList.toggle('paused', paused || !autoAdvance);
    if (!paused && autoAdvance) {
      autoTimer = window.setTimeout(() => select((current + 1) % tabs.length), STEP_DURATION);
    }
  }

  function setPaused(value: boolean): void {
    paused = value;
    if (!paused) {
      autoAdvance = true;
    }
    stage?.setAttribute('aria-pressed', String(paused));
    stage?.setAttribute('aria-label', paused ? 'Clip afspelen' : 'Clip pauzeren');
    const video = clips.find((clip) => clip.classList.contains('on'))?.querySelector('video');
    if (paused) {
      video?.pause();
    } else {
      video?.play().catch(() => undefined);
    }
    scheduleNext();
  }

  // Klik op de clip (of Enter/spatie) zet hem stil of weer aan
  stage?.addEventListener('click', () => setPaused(!paused));
  stage?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setPaused(!paused);
    }
  });


  tabs.forEach((tab, index) => {
    // Kiest de bezoeker zelf een stap, dan stopt het automatisch doorschuiven
    tab.addEventListener('click', () => {
      autoAdvance = false;
      select(index);
    });
    tab.addEventListener('keydown', (event) => {
      const targets: Record<string, number> = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (event.key in targets) {
        event.preventDefault();
        autoAdvance = false;
        select(targets[event.key], true);
      }
    });
  });

  // Een link als #stap-3 opent meteen die stap
  const linked = tabs.findIndex((_, index) => `#stap-${index + 1}` === window.location.hash);
  setPaused(paused);
  select(Math.max(linked, 0));
}

document.querySelectorAll<HTMLElement>('[data-clip-hero]').forEach(setupClipHero);
