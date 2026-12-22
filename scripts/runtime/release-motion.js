/**
 * Purpose:
 * - Play a slow, looping picture of six releases that stop waiting for each other.
 * Architectural role:
 * - Enhances figure[data-release-motion]; its numbered list supplies every caption and is the no-script version.
 * Dependencies:
 * - styles/release-motion.css, Web Animations and IntersectionObserver.
 * Security/CSP considerations:
 * - Builds nodes with textContent only. No network calls, storage or inline handlers.
 * Migration considerations:
 * - The five list items map one to one to the five layouts below; change both together.
 */
(() => {
  const figure = document.querySelector('figure[data-release-motion]');
  if (!figure || !window.IntersectionObserver || !figure.animate) return;
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const NOTES = ['', '', 'All this waiting is gone', 'One long test instead of three', 'Each test split in four'];
  const steps = Array.from(figure.querySelectorAll('li')).map((item, index) => ({
    tab: item.dataset.short, title: item.querySelector('h3').textContent,
    text: item.querySelector('p').textContent, note: NOTES[index],
  }));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const upright = matchMedia('(max-width: 600px)');
  const SWEEP = 6500, LAG = 700, ROW = 100 / 6;

  // Relative lengths, not measured times. Each entry: release, kind, start, length, rows covered.
  function layout(step) {
    const write = 1.6, review = 0.8, check = step ? 0.35 : 0, test = step === 4 ? 1.1 : 2.2, fail = 1.3, live = 0.6;
    const blocks = [];
    const add = (row, kind, start, length, rows = 1) => blocks.push({ row, kind, start, length, rows });
    let at = 0;
    if (step < 2) {
      for (let row = 0; row < 6; row++) {
        const failed = !step && [0, 1, 3, 4].includes(row) ? fail : 0;
        for (const [kind, length] of [['write', write], ['check', check], ['fail', failed], ['test', test], ['review', review], ['live', live]]) {
          add(row, kind, at, length);
          at += length;
        }
      }
      return { blocks, end: at };
    }
    at = write + review + check;
    for (const group of step > 2 ? [[0], [1, 2, 3], [4], [5]] : [[0], [1], [2], [3], [4], [5]]) {
      group.forEach((row, index) => {
        add(row, 'write', at - check - review - write, write);
        add(row, 'review', at - check - review, review);
        add(row, 'check', at - check, check);
        add(row, 'test', at, index ? 0 : test, group.length);
        add(row, 'live', at + test, index ? 0 : live, group.length);
      });
      at += test;
    }
    return { blocks, end: at + live };
  }

  const FULL = layout(0).end;
  const tabs = make('div', 'rm-tabs');
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'Steps');
  const say = make('div', 'rm-say'), title = make('h3'), text = make('p');
  say.append(title, text);
  const key = make('div', 'rm-key');
  for (const [kind, label] of [['write', 'Write'], ['review', 'Review'], ['check', 'Quick check'], ['test', 'Long test'], ['fail', 'Failed test'], ['live', 'Live']]) {
    const item = make('span');
    item.append(make('i', `rm-${kind}`), label);
    key.append(item);
  }
  const chart = make('div', 'rm-chart');
  chart.setAttribute('role', 'img');
  chart.setAttribute('aria-label', 'Six releases drawn over time. Each step makes the whole run shorter.');
  const note = make('b'), time = make('span', 'rm-time');
  const labels = [1, 2, 3, 4, 5, 6].map(number => make('u', '', String(number)));
  chart.append(...labels, note, time);
  const controls = make('div', 'rm-controls'), next = make('button', '', 'Next step'), toggle = make('button', '', 'Pause');
  next.type = toggle.type = 'button';
  controls.append(next, toggle);
  const buttons = steps.map((step, index) => {
    const button = make('button', '', step.tab);
    button.type = 'button';
    button.addEventListener('click', () => { held = true; show(index); });
    tabs.append(button);
    return button;
  });
  figure.prepend(tabs, say, key, chart, controls);
  figure.classList.add('is-live');

  const nodes = {};
  let current = 0, visible = false, held = calm, timer, running = [];

  function draw() {
    const { blocks, end } = layout(current);
    const [start, cross, long, wide] = upright.matches ? ['top', 'left', 'height', 'width'] : ['left', 'top', 'width', 'height'];
    labels.forEach((label, row) => { label.style.cssText = upright.matches ? `left:${row * ROW}%;width:${ROW}%;text-align:center` : `top:${row * ROW + 3.4}%`; });
    const shown = new Set();
    for (const block of blocks) {
      const id = `${block.row}-${block.kind}`;
      let node = nodes[id];
      if (!node) {
        node = nodes[id] = make('span', `rm-block rm-${block.kind}`);
        chart.append(node);
      }
      node.style[start] = `${block.start / FULL * 100}%`;
      node.style[long] = `calc(${block.length / FULL * 100}% - ${block.length ? 2 : 0}px)`;
      node.style[cross] = `${block.row * ROW + 1.5}%`;
      node.style[wide] = `${block.rows * ROW - 3}%`;
      node.style.opacity = block.length ? 1 : 0;
      if (block.kind === 'test') {
        node.classList.toggle('rm-split', current === 4);
        node.textContent = current === 4 ? '' : block.rows > 1 ? '1 test' : 'Test';
      }
      if (block.kind === 'write') node.textContent = upright.matches ? 'Write' : '';
      if (block.length) shown.add(id);
    }
    for (const id in nodes) if (!shown.has(id)) nodes[id].style.opacity = 0;
    note.textContent = steps[current].note;
    note.style.cssText = upright.matches ? `inset:${end / FULL * 100 + 2}% 0 0` : `inset:0 0 0 ${end / FULL * 100 + 2}%`;
    title.textContent = steps[current].title;
    text.textContent = steps[current].text;
    buttons.forEach((button, index) => button.setAttribute('aria-current', String(index === current)));
    sweep(blocks, end, start);
  }

  // One time line at constant speed: a shorter plan visibly finishes sooner.
  function sweep(blocks, end, start) {
    running.forEach(animation => animation.cancel());
    running = [];
    if (calm || !visible) return;
    const lasts = end / FULL * SWEEP;
    for (const block of blocks) {
      if (block.length) running.push(nodes[`${block.row}-${block.kind}`].animate([{ opacity: 0.16 }, { opacity: 1 }], { duration: 220, delay: LAG + block.start / FULL * SWEEP, fill: 'backwards' }));
    }
    time.style.cssText = upright.matches ? 'left:0;right:0;height:3px' : 'top:0;bottom:0;width:3px';
    running.push(time.animate([{ [start]: '0%', opacity: 1 }, { [start]: `${end / FULL * 100}%`, opacity: 1 }], { duration: lasts, delay: LAG }));
    running.push(note.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: LAG + lasts, fill: 'backwards' }));
  }

  function schedule() {
    clearTimeout(timer);
    const playing = visible && !held;
    const wait = Math.max(5600, LAG + layout(current).end / FULL * SWEEP + 2400) + (current === steps.length - 1 ? 2500 : 0);
    tabs.style.setProperty('--rm-wait', `${wait}ms`);
    tabs.classList.toggle('is-playing', playing);
    say.setAttribute('aria-live', playing ? 'off' : 'polite');
    toggle.textContent = held ? 'Play' : 'Pause';
    if (playing) timer = setTimeout(() => show((current + 1) % steps.length), wait);
  }
  function show(index) {
    current = index;
    draw();
    schedule();
  }

  next.addEventListener('click', () => { held = true; show((current + 1) % steps.length); });
  toggle.addEventListener('click', () => {
    held = !held;
    if (!held && current === steps.length - 1) show(0);
    else schedule();
  });
  upright.addEventListener('change', () => {
    for (const id in nodes) nodes[id].style.cssText = '';
    draw();
  });
  new IntersectionObserver(entries => {
    const inView = entries[entries.length - 1].isIntersecting;
    if (inView === visible) return;
    visible = inView;
    if (visible) show(current);
    else schedule();
  }, { threshold: 0.15 }).observe(chart);
  show(0);
})();
