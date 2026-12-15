// The original sentence stays available for print and for browsers without JS.
const original = document.querySelector<HTMLElement>('footer > .motto')!;
const planet = document.createElement('button');
planet.type = 'button';
planet.className = 'motto-planet';
planet.setAttribute('aria-label', 'Classic quote');

const replay = document.createElement('button');
replay.type = 'button';
replay.className = 'motto-replay';
replay.append(original.cloneNode(true));
const heading = replay.querySelector('strong')!;
const word = replay.querySelector('b')!;

const words = ['prompt.', 'prototype.', 'product.'];
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const hold = 1300;
let observer: IntersectionObserver | undefined;
let timer: number | undefined;
let index = words.length - 1;

// Give the button a stable name during each edit, without reading out keystrokes.
function labelQuote() {
  const action = reduced.matches ? 'Next word' : 'Replay animation';
  replay.setAttribute(
    'aria-label',
    `${heading.textContent} Show me the ${word.textContent} ${action}`,
  );
}

function show(classic: boolean, at = words.length - 1) {
  observer?.disconnect();
  observer = undefined;
  window.clearTimeout(timer);
  replay.classList.remove('typing');
  word.classList.remove('editing');
  planet.setAttribute('aria-pressed', String(classic));
  heading.textContent = classic ? 'Talk is cheap.' : 'Code is cheap.';
  index = at;
  word.textContent = classic ? 'code.' : words[index];
  labelQuote();
}

function play() {
  if (reduced.matches) {
    show(false, (index + 1) % words.length);
    return;
  }

  show(false, 0);
  replay.classList.add('typing');
  function edit() {
    const current = word.textContent!;
    const target = words[index + 1];
    // Edit back to the shared "pro" before typing the next ending.
    const typing = target.startsWith(current);
    word.textContent = typing
      ? target.slice(0, current.length + 1)
      : current.slice(0, -1);
    const complete = word.textContent === target;
    word.classList.toggle('editing', !complete);
    if (complete) {
      index++;
      if (index === words.length - 1) return show(false);
      labelQuote();
    }
    timer = window.setTimeout(edit, complete ? hold : typing ? 95 : 55);
  }
  timer = window.setTimeout(edit, hold);
}

planet.addEventListener('click', () => {
  show(planet.getAttribute('aria-pressed') !== 'true');
});
replay.addEventListener('click', play);
reduced.addEventListener('change', () => {
  show(planet.getAttribute('aria-pressed') === 'true');
});

const autoplay = !reduced.matches && 'IntersectionObserver' in window;
show(false, autoplay ? 0 : words.length - 1);
original.before(planet, replay);
if (autoplay) {
  observer = new IntersectionObserver(
    ([entry]) => {
      if (observer && entry.intersectionRatio >= 0.9) play();
    },
    { threshold: 0.9 },
  );
  observer.observe(replay);
}
