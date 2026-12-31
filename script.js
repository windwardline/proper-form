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

  if (btn && menu) {
    const isOpen = () => !menu.classList.contains('hidden');
    btn.addEventListener('click', toggleMenu);
    mobileLinks.forEach(link => link.addEventListener('click', () => { if (isOpen()) toggleMenu(); }));
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !isOpen()) return;
      toggleMenu();
      btn.focus();
    });
    // iPhones send no click for a tap on plain background, so listen for the touch too.
    ['click', 'touchstart'].forEach(type => document.addEventListener(type, e => {
      if (isOpen() && !menu.contains(e.target) && !btn.contains(e.target)) toggleMenu();
    }, { passive: true }));
  }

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
    svg.setAttribute('viewBox', pictures.boxes[id] || '0 0 96 96');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'fit-picture');
    shapes.forEach(([kind, d]) => {
      if (kind === 'num') {
        const [x, y, digit] = d;
        const text = document.createElementNS(ns, 'text');
        text.setAttribute('class', 'fit-num');
        text.setAttribute('x', x);
        text.setAttribute('y', y);
        text.textContent = digit;
        svg.append(text);
        return;
      }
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
    const PRIMARY = 'pf-primary';
    const OUTLINE = 'px-6 py-3 border border-slate-400 text-slate-200 font-bold hover:border-white transition-colors';
    const QUIET = 'pr-6 py-3 text-sm text-slate-300 underline hover:text-white transition-colors';
    const state = { garment: 'suit', returnable: '', date: '', answers: {} };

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
      root.append(...children);
      if (show.ready) {
        heading.focus({ preventScroll: true });
        const top = root.getBoundingClientRect().top;
        if (top < 68 || top > window.innerHeight / 2) root.scrollIntoView({ block: 'start' });
      }
      show.ready = true;
    }

    function radios(name, legend, options) {
      const set = el('fieldset', 'mb-5', el('legend', 'text-sm font-bold text-white mb-2', legend));
      const grid = el('div', 'fit-options');
      options.forEach(([value, text]) => {
        const input = el('input', 'mr-3');
        input.type = 'radio';
        input.name = `fit-${name}`;
        input.value = value;
        input.checked = state[name] === value;
        input.addEventListener('change', () => { state[name] = value; });
        grid.append(el('label', 'fit-option', input, text));
      });
      set.append(grid);
      return set;
    }

    function setup() {
      const date = el('input', 'block w-full sm:w-auto mt-2 px-4 py-3 border border-slate-500 bg-slate-900 text-base text-slate-200');
      date.type = 'date';
      date.id = 'fit-date';
      date.value = state.date;
      date.addEventListener('change', () => { state.date = date.value; });
      const dateLabel = el('label', 'block text-sm font-bold text-white mb-6', 'When do you need it? (optional)', date);
      dateLabel.htmlFor = 'fit-date';
      const heading = el('h3', 'font-serif-custom text-2xl md:text-3xl font-bold text-white mb-5', 'What are you checking?');
      const missing = el('p', 'text-slate-200 font-bold');
      missing.setAttribute('role', 'alert');
      // The verdict turns on whose the clothes are, so it is never assumed.
      const start = () => {
        if (state.returnable) { question(0); return; }
        missing.textContent = 'Say whether it can go back. The advice depends on it.';
        missing.classList.add('mb-4');
        root.querySelector('input[name="fit-returnable"]').focus();
      };
      show(heading, el('div', 'fit-step', heading, el('div', '',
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
        missing,
        button(PRIMARY, 'Start', start),
      )));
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
          `flex items-center w-full text-left px-3 py-2 border text-sm md:text-base text-slate-200 hover:border-gold transition-colors ${chosen ? 'border-gold bg-slate-800' : 'border-slate-500'}`,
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
      const heading = el('h3', 'font-serif-custom text-2xl md:text-3xl font-bold text-white mb-3',
        el('span', 'block font-sans text-sm font-normal text-slate-300 mb-1', `Question ${index + 1} of ${list.length}`),
        q.title);
      show(heading, el('div', 'fit-step',
        el('div', '', heading,
          el('div', 'w-full bg-slate-700 mb-4', bar),
          el('p', 'text-slate-200 leading-relaxed mb-4 md:text-lg', q.ask)),
        el('div', '', options,
          button(QUIET, 'Back', () => (index ? question(index - 1) : setup())))));
    }

    function localToday() {
      const d = new Date();
      return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
    }

    function result() {
      const r = fit.assess({ ...state, returnable: state.returnable === 'yes', borrowed: state.returnable === 'borrowed', today: localToday() });
      const again = button(QUIET, 'Check something else', () => { state.answers = {}; setup(); });
      const back = button(QUIET, 'Back', () => question(fit.questionsFor(state.garment).length - 1));
      const heading = el('h3', 'font-serif-custom text-3xl md:text-4xl font-bold text-white mb-3', r.headline);
      const notes = fit.notesFor(r).map(([label, text]) => el('div', 'fit-note',
        el('p', 'font-bold text-white', label),
        ...text.split('\n').map(t => el('p', 'text-slate-300 leading-relaxed mb-2', t))));
      if (r.lines.length && r.timing && r.timing.state === 'past') {
        notes[0].append(button('mt-3 px-4 py-3 border border-slate-400 text-sm text-slate-200 font-bold hover:border-white transition-colors', 'Change the date', () => {
          setup();
          document.getElementById('fit-date').focus();
        }));
      }
      const advice = el('div', '', heading,
        el('p', 'text-slate-200 leading-relaxed md:text-lg mb-5', r.summary),
        ...notes);
      if (fit.needsSize(r)) {
        const size = el('a', 'inline-block py-3 text-slate-200 underline hover:text-white', 'Find your size');
        size.href = '#size';
        advice.append(size);
      }
      const nav = el('div', 'flex flex-wrap mt-4', back, again);
      show(heading, r.lines.length ? el('div', 'fit-result', advice, ticket(r), nav) : el('div', '', advice, nav));
    }

    function ticketSheet(r) {
      const { groups, facts, notes } = fit.ticketParts(r);
      return el('div', 'fit-ticket',
        el('p', 'fit-ticket-title', "Tailor's Ticket"),
        ...groups.map(g => el('div', 'fit-ticket-group',
          el('p', 'font-bold', `${g.title}:`),
          el('ul', '', ...g.items.map(i => el('li', '', i))))),
        facts.length ? el('dl', '', ...facts.map(([k, v]) => el('div', '', el('dt', '', k), el('dd', '', v)))) : null,
        ...notes.map(n => el('p', 'fit-ticket-note', n)));
    }

    function ticket(r) {
      const text = fit.ticketText(r);
      const sheet = ticketSheet(r);
      const status = el('p', 'text-sm text-slate-300 mt-2');
      status.setAttribute('role', 'status');
      const copy = button(`${PRIMARY} mr-3 mb-2`, 'Copy', async () => {
        try {
          await navigator.clipboard.writeText(text);
          status.textContent = 'Copied.';
        } catch (e) {
          // Older iPhones copy only what is selected on the page.
          const range = document.createRange();
          range.selectNodeContents(sheet);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          let copied = false;
          try { copied = document.execCommand('copy'); } catch (err) { copied = false; }
          if (copied) selection.removeAllRanges();
          status.textContent = copied ? 'Copied.' : 'Copying is blocked in this browser. The ticket is selected, so copy it from there.';
        }
      });
      const print = button(`${OUTLINE} mr-3 mb-2`, 'Print', () => printTicket(r));
      // The phone's own share sheet, so the ticket can go to Messages or Notes.
      const share = navigator.share ? button(`${OUTLINE} mb-2`, 'Share', () => {
        navigator.share({ text }).catch(e => { if (e.name !== 'AbortError') status.textContent = 'Sharing is blocked in this browser. Copy the ticket instead.'; });
      }) : null;
      return el('div', '',
        sheet,
        r.cost ? el('p', 'text-sm text-slate-300 mb-4', el('strong', 'text-white', `Typical price: ${fit.costText(r)}.`), ' An estimate for the US, left off the ticket so the tailor quotes first.') : null,
        copy, print, share,
        status);
    }

    function printTicket(r) {
      const old = document.getElementById('print-root');
      if (old) old.remove(); // afterprint never fires on older iPhones
      const sheet = ticketSheet(r);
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
