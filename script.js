document.addEventListener('DOMContentLoaded', () => {

  // ==========================================
  // 1. MOBILE NAVIGATION LOGIC
  // ==========================================
  const btn = document.getElementById('mobile-menu-btn');
  const menu = document.getElementById('mobile-menu');
  const mobileLinks = document.querySelectorAll('.mobile-link');
  const iconPath = document.getElementById('menu-icon');

  const hamburgerPath = "M4 6h16M4 12h16M4 18h16";
  const closePath = "M6 18L18 6M6 6l12 12";

  function toggleMenu() {
    menu.classList.toggle('hidden');
    const isExpanded = !menu.classList.contains('hidden');
    btn.setAttribute('aria-expanded', isExpanded);

    if (!isExpanded) {
      iconPath.setAttribute('d', hamburgerPath);
    } else {
      iconPath.setAttribute('d', closePath);
    }
  }

  if (btn) btn.addEventListener('click', toggleMenu);

  mobileLinks.forEach(link => {
    link.addEventListener('click', () => {
      menu.classList.add('hidden');
      btn.setAttribute('aria-expanded', 'false');
      if (iconPath) iconPath.setAttribute('d', hamburgerPath);
    });
  });

  // ==========================================
  // 2. FOLDS (native <details>; a link to one opens it)
  // ==========================================
  function openTarget() {
    // Not decoded: ids here are plain ASCII, and decoding a mangled link throws.
    const target = document.getElementById(location.hash.slice(1));
    if (target && target.matches('details')) {
      target.open = true;
      target.scrollIntoView({ block: 'start' });
    }
    return target;
  }
  window.addEventListener('hashchange', openTarget);

  // On paper a closed fold cannot be opened, so the page prints with all of them open.
  let closedFolds = [];
  window.addEventListener('beforeprint', () => {
    if (document.documentElement.classList.contains('print-ticket')) return;
    closedFolds = [...document.querySelectorAll('details:not([open])')];
    closedFolds.forEach(fold => { fold.open = true; });
  });
  window.addEventListener('afterprint', () => {
    closedFolds.forEach(fold => { fold.open = false; });
    closedFolds = [];
  });

  // ==========================================
  // 3. FIT PICTURES (paths live in fit-pictures.js)
  // ==========================================
  const pictures = window.ProperFitPictures;

  function picture(id, value) {
    const shapes = pictures && pictures[id] && pictures[id][value];
    if (!shapes) return null;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 96 96');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'fit-picture');
    shapes.forEach(([kind, d]) => {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('class', `fit-${kind}`);
      path.setAttribute('d', d);
      svg.append(path);
    });
    return svg;
  }

  document.querySelectorAll('[data-fit-picture]').forEach(slot => {
    const drawing = picture(...slot.dataset.fitPicture.split('/'));
    if (drawing) slot.prepend(drawing);
  });

  // ==========================================
  // 4. FIT CHECK (rules live in fit-logic.js)
  // ==========================================
  const mount = document.getElementById('fit-check');
  if (mount && window.ProperFit) startFitCheck(mount, window.ProperFit);

  function startFitCheck(root, fit) {
    const PRIMARY = 'px-6 py-3 bg-gold text-slate-900 font-bold rounded hover:bg-yellow-600 transition-colors';
    const QUIET = 'px-4 py-3 text-sm text-slate-300 underline hover:text-white transition-colors';
    const state = { garment: 'suit', returnable: 'yes', date: '', answers: {} };

    function el(tag, className, ...children) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      node.append(...children.filter(Boolean));
      return node;
    }

    function button(className, text, onClick) {
      const b = el('button', className, text);
      b.type = 'button';
      b.addEventListener('click', onClick);
      return b;
    }

    // Replaces the step and moves focus to its heading, so a screen reader
    // announces it. The first draw leaves focus alone.
    function show(heading, ...children) {
      heading.tabIndex = -1;
      root.textContent = '';
      root.append(heading, ...children.filter(Boolean));
      if (show.ready) {
        heading.focus({ preventScroll: true });
        const top = root.getBoundingClientRect().top;
        if (top < 68 || top > window.innerHeight / 2) root.scrollIntoView({ block: 'start' });
      }
      show.ready = true;
    }

    function radios(name, legend, options) {
      const set = el('fieldset', 'mb-5', el('legend', 'text-sm font-bold text-white mb-2', legend));
      const grid = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-2');
      options.forEach(([value, text]) => {
        const input = el('input', 'mr-3');
        input.type = 'radio';
        input.name = `fit-${name}`;
        input.value = value;
        input.checked = state[name] === value;
        input.addEventListener('change', () => { state[name] = value; });
        grid.append(el('label', 'fit-option flex items-center px-4 py-3 rounded border border-slate-700 text-sm text-slate-200 cursor-pointer', input, text));
      });
      set.append(grid);
      return set;
    }

    function setup() {
      const date = el('input', 'block w-full sm:w-auto mt-2 px-4 py-3 rounded border border-slate-700 bg-slate-900 text-base text-slate-200');
      date.type = 'date';
      date.id = 'fit-date';
      date.value = state.date;
      date.addEventListener('change', () => { state.date = date.value; });
      const dateLabel = el('label', 'block text-sm font-bold text-white mb-6', 'When do you need it? (optional)', date);
      dateLabel.htmlFor = 'fit-date';
      show(
        el('h3', 'font-serif-custom text-2xl font-bold text-white mb-5', 'What are you checking?'),
        radios('garment', 'The clothes', [
          ['suit', 'A suit'],
          ['separates', 'A jacket and separate trousers'],
          ['jacket', 'A jacket only'],
          ['trousers', 'Trousers (pants) only'],
          ['shirt', 'A dress shirt'],
        ]),
        radios('returnable', 'Can it go back?', [
          ['yes', "Yes, or I haven't bought it yet"],
          ['no', "No, it's mine"],
          ['borrowed', "It's borrowed"],
        ]),
        dateLabel,
        button(PRIMARY, 'Start', () => question(0)),
      );
    }

    function question(index) {
      const list = fit.questionsFor(state.garment);
      const q = list[index];
      const bar = el('div', 'h-1 bg-gold');
      bar.style.width = `${(index / list.length) * 100}%`;
      const options = el('div', 'space-y-2 mb-3');
      q.options.forEach(option => {
        const chosen = state.answers[q.id] === option.value;
        const b = button(
          `flex items-center w-full text-left px-3 py-2 rounded border text-sm md:text-base text-slate-200 hover:border-gold transition-colors ${chosen ? 'border-gold bg-slate-800' : 'border-slate-700'}`,
          option.label,
          () => {
            state.answers[q.id] = option.value;
            if (index + 1 < list.length) question(index + 1);
            else result();
          },
        );
        const drawing = picture(q.id, option.value);
        if (drawing) b.prepend(drawing);
        else b.classList.add('fit-plain');
        b.setAttribute('aria-pressed', String(chosen));
        options.append(b);
      });
      show(
        el('h3', 'font-serif-custom text-2xl font-bold text-white mb-2',
          el('span', 'block font-sans text-xs font-bold tracking-widest uppercase text-gold mb-2', `Question ${index + 1} of ${list.length}`),
          q.title),
        el('div', 'w-full bg-slate-700 mb-4', bar),
        el('p', 'text-slate-300 leading-relaxed mb-4', q.ask),
        options,
        button(QUIET, 'Back', () => (index ? question(index - 1) : setup())),
      );
    }

    function localToday() {
      const d = new Date();
      return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
    }

    function result() {
      const r = fit.assess({ ...state, returnable: state.returnable === 'yes', borrowed: state.returnable === 'borrowed', today: localToday() });
      const timing = {
        past: 'That date has passed.',
        soon: r.timing && `You need it by ${r.timing.label}. Call the tailor before you go, and ask if that is possible.`,
        ahead: r.timing && `You need it by ${r.timing.label}. Go soon, so there is time to try it on again.`,
      }[r.timing && r.timing.state];
      const again = button(QUIET, 'Check something else', () => { state.answers = {}; setup(); });
      const back = button(QUIET, 'Back', () => question(fit.questionsFor(state.garment).length - 1));
      show(
        el('h3', 'font-serif-custom text-2xl md:text-3xl font-bold text-gold mb-3', r.headline),
        el('p', 'text-slate-200 leading-relaxed mb-4', r.summary),
        r.fallback ? el('p', 'text-slate-300 leading-relaxed mb-4', r.fallback) : null,
        r.lines.length && timing ? el('p', 'text-slate-300 leading-relaxed mb-4', timing) : null,
        r.stopgap ? el('p', 'text-slate-300 leading-relaxed mb-4', r.stopgap) : null,
        r.lines.length && r.timing && r.timing.state === 'past'
          ? el('div', 'mb-4', button('px-4 py-3 border border-slate-400 text-sm text-slate-200 font-bold rounded hover:border-white transition-colors', 'Change the date', () => {
            setup();
            document.getElementById('fit-date').focus();
          }))
          : null,
        r.caution ? el('p', 'text-slate-300 leading-relaxed mb-4', r.caution) : null,
        r.lines.length ? ticket(r) : null,
        el('div', 'flex flex-wrap', back, again),
      );
    }

    function ticket(r) {
      const text = fit.ticketText(r);
      const status = el('p', 'text-sm text-slate-300 mt-2');
      status.setAttribute('role', 'status');
      const copy = button(PRIMARY, 'Copy', async () => {
        try {
          await navigator.clipboard.writeText(text);
          status.textContent = 'Copied.';
        } catch (e) {
          status.textContent = 'Copying is blocked in this browser. Select the ticket text instead.';
        }
      });
      const print = button('px-6 py-3 border border-slate-400 text-slate-200 font-bold rounded hover:border-white transition-colors', 'Print', () => printTicket(text));
      return el('div', 'mb-4',
        el('div', 'bg-sand text-slate-900 rounded p-5 mb-3 text-sm md:text-base leading-relaxed whitespace-pre-line', text),
        r.cost ? el('p', 'text-sm text-slate-400 mb-3', 'The price is an estimate for the US. Ask for a quote first.') : null,
        el('div', 'flex flex-wrap gap-3', copy, print),
        status);
    }

    function printTicket(text) {
      const old = document.getElementById('print-root');
      if (old) old.remove(); // afterprint never fires on older iPhones
      const sheet = el('div', '', text);
      sheet.id = 'print-root';
      document.body.append(sheet);
      document.documentElement.classList.add('print-ticket');
      window.addEventListener('afterprint', () => {
        sheet.remove();
        document.documentElement.classList.remove('print-ticket');
      }, { once: true });
      window.print();
    }

    // Links elsewhere on the page can start the check on a given garment.
    document.querySelectorAll('[data-check]').forEach(link => {
      link.addEventListener('click', () => {
        state.garment = link.dataset.check;
        state.answers = {};
        // Not straight to the questions: the verdict turns on whose it is and when.
        // Deferred, because following the link clears the focus that setup() sets.
        setTimeout(setup);
      });
    });

    setup();
  }

  // ==========================================
  // 5. ARRIVING BY LINK (last, once everything above has its height)
  // ==========================================
  // The browser's own jump is lost to the smooth scroll and the late drawing.
  const arrival = openTarget();
  if (arrival) arrival.scrollIntoView({ block: 'start', behavior: 'instant' });
});
