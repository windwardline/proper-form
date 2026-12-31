/* Fit check rules: answers in, verdict and tailor's ticket out. No DOM and no
   Tailwind classes here; script.js draws the result. Loaded as a plain script
   in the page and with require() in the tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ProperFit = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Typical US prices, low and high, gathered December 2026 from published
     tailor and chain price lists. Letting cloth out is not priced: it depends
     on how much spare fabric is inside the seam. */
  const COSTS = {
    body: [35, 65], sleeves: [35, 75], waist: [25, 55], length: [15, 35],
    shirtBody: [20, 40], shirtSleeves: [20, 45],
  };

  const UNSURE = { value: 'unsure', label: "I can't tell" };

  const QUESTIONS = [
    {
      id: 'shoulders', part: 'jacket', title: 'The shoulders',
      ask: 'Find the bone at the outer end of your shoulder. Where is the seam that joins the sleeve?',
      options: [
        { value: 'wide', label: 'Past the bone, hanging over' },
        { value: 'right', label: 'On the bone' },
        { value: 'narrow', label: 'Short of the bone, toward my neck' },
        UNSURE,
      ],
    },
    {
      id: 'body', part: 'jacket', title: 'The jacket body',
      ask: 'Fasten the jacket: the top button of two, or the middle of three. What do you see around it?',
      options: [
        { value: 'loose', label: 'Loose cloth I can pull well away from my stomach' },
        { value: 'right', label: 'It lies flat' },
        { value: 'tight', label: 'Creases pulling into an X' },
        UNSURE,
      ],
    },
    {
      id: 'sleeves', part: 'jacket', title: 'The sleeves',
      ask: 'Let your arms hang. Where does the jacket sleeve end?',
      options: [
        { value: 'long', label: 'Over my hand' },
        { value: 'right', label: 'At my wrist bone' },
        { value: 'short', label: 'Above my wrist bone' },
        UNSURE,
      ],
    },
    {
      id: 'waist', part: 'trousers', title: 'The trouser waist',
      ask: 'Take off your belt. What happens?',
      options: [
        { value: 'loose', label: 'They slide down' },
        { value: 'right', label: 'They stay up comfortably' },
        { value: 'tight', label: 'They dig in or will not close' },
        UNSURE,
      ],
    },
    {
      id: 'length', part: 'trousers', title: 'The trouser length',
      ask: 'Stand straight in the shoes you will wear. What does the bottom of the leg do?',
      options: [
        { value: 'long', label: 'It bunches or folds on the shoe' },
        { value: 'right', label: 'It touches the shoe, with one small fold or none' },
        { value: 'short', label: 'It stops above the shoe' },
        UNSURE,
      ],
    },
    {
      id: 'collar', part: 'shirt', title: 'The collar',
      ask: 'Fasten the top button. How many fingers slide in between the collar and your neck?',
      options: [
        { value: 'tight', label: 'One at most, or it will not close' },
        { value: 'right', label: 'Two, comfortably' },
        { value: 'loose', label: 'Three or more' },
        UNSURE,
      ],
    },
    {
      id: 'shirtBody', part: 'shirt', title: 'The shirt body',
      ask: 'Tuck the shirt in and sit down. What does it do?',
      options: [
        { value: 'loose', label: 'It billows over my waistband' },
        { value: 'right', label: 'It stays flat and stays tucked' },
        { value: 'tight', label: 'It pulls open between the buttons' },
        UNSURE,
      ],
    },
    {
      id: 'shirtSleeves', part: 'shirt', title: 'The shirt sleeves',
      ask: 'Fasten the cuffs and let your arms hang. Where does the cuff end?',
      options: [
        { value: 'long', label: 'Over my hand' },
        { value: 'right', label: 'Where my wrist meets my hand' },
        { value: 'short', label: 'Above my wrist bone' },
        UNSURE,
      ],
    },
  ];

  const WORK = {
    shoulders: { unsure: { ask: true, text: 'Do the jacket shoulders fit me?' } },
    body: {
      loose: { text: 'Take in the sides of the jacket.' },
      tight: { ask: true, text: 'Can the jacket body be let out?' },
      unsure: { ask: true, text: 'Does the jacket body fit me?' },
    },
    sleeves: {
      long: { text: 'Shorten the jacket sleeves to show 1/4 to 1/2 inch of shirt cuff.' },
      short: { ask: true, text: 'Can the jacket sleeves be let down?' },
      unsure: { ask: true, text: 'Is the sleeve length right?' },
    },
    waist: {
      loose: { text: 'Take in the trouser waist.' },
      tight: { ask: true, text: 'Can the trouser waist be let out?' },
      unsure: { ask: true, text: 'Does the trouser waist fit me?' },
    },
    length: {
      long: { text: 'Hem the trousers to a slight break or no break.' },
      short: { ask: true, text: 'Can the trousers be let down?' },
      unsure: { ask: true, text: 'Is the trouser length right?' },
    },
    collar: { unsure: { ask: true, text: 'Does the shirt collar fit me?' } },
    shirtBody: {
      loose: { text: 'Take in the sides of the shirt.' },
      unsure: { ask: true, text: 'Does the shirt body fit me?' },
    },
    shirtSleeves: {
      long: { text: 'Shorten the shirt sleeves to end where the wrist meets the hand.' },
      unsure: { ask: true, text: 'Is the shirt sleeve length right?' },
    },
  };

  const PARTS = {
    suit: ['jacket', 'trousers'],
    separates: ['jacket', 'trousers'],
    jacket: ['jacket'],
    trousers: ['trousers'],
    shirt: ['shirt'],
  };

  /* Letting cloth out may prove impossible, and a piece that cannot be made to
     fit is not worth other work. */
  const LET_OUT = { body: 'tight', sleeves: 'short', waist: 'tight', length: 'short' };
  /* What to look for in a shop when the piece can still go back. */
  const SWAPS = {
    body: { tight: 'a fuller cut', loose: 'a slimmer cut' },
    sleeves: { short: 'a longer jacket size' },
    waist: { tight: 'a larger waist', loose: 'a smaller waist' },
    length: { short: 'a longer inseam', long: 'a shorter inseam' },
    shirtBody: { loose: 'a slimmer cut' },
    shirtSleeves: { long: 'a shorter sleeve length' },
  };

  /* Shirt faults no tailor can fix at a sensible price. A shirt has little or
     no spare cloth to let out, so the answer is another size. */
  const SHIRT_DEAD_ENDS = {
    collar: { tight: ['The collar is too tight.', 'a larger neck size'], loose: ['The collar is too loose.', 'a smaller neck size'] },
    shirtBody: { tight: ['The body is too tight.', 'a fuller cut'] },
    shirtSleeves: { short: ['The sleeves are too short.', 'a longer sleeve length'] },
  };

  const SWAP_FIRST = 'Try a different size first.';

  function questionsFor(garment) {
    if (!Object.prototype.hasOwnProperty.call(PARTS, garment)) throw new Error(`Unknown garment: ${garment}`);
    return QUESTIONS.filter(q => PARTS[garment].includes(q.part));
  }

  function dayNumber(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return null;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.toISOString().slice(0, 10) === iso ? d.getTime() / 86400000 : null;
  }

  function timingFor(date, today) {
    const due = dayNumber(date);
    const now = dayNumber(today);
    if (due === null || now === null) return null;
    const label = new Date(due * 86400000).toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC',
    });
    const days = due - now;
    return { days, label, state: days < 0 ? 'past' : days <= 7 ? 'soon' : 'ahead' };
  }

  const listed = items => (items.length < 3 ? items.join(' and ') : `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`);

  function assess({ garment, returnable, borrowed = false, date, today, answers }) {
    if (typeof returnable !== 'boolean') throw new Error('Say whether it can go back');
    const asked = questionsFor(garment);
    for (const q of asked) {
      if (!q.options.some(o => o.value === answers[q.id])) throw new Error(`No valid answer for ${q.id}`);
    }

    const hasJacket = PARTS[garment].includes('jacket');
    const badShoulders = hasJacket && ['wide', 'narrow'].includes(answers.shoulders);

    /* Wrong shoulders end the matter for the jacket, and for a suit's trousers
       with it. Separate trousers are judged on their own. */
    const deadEnds = asked.map(q => (SHIRT_DEAD_ENDS[q.id] || {})[answers[q.id]]).filter(Boolean);

    /* Fitting a borrowed shirt means cutting it, and costs as much as a shirt. */
    const lentFaults = garment !== 'shirt' || !borrowed || deadEnds.length ? [] : [
      answers.shirtBody === 'loose' && ['The body is too loose.', SWAPS.shirtBody.loose],
      answers.shirtSleeves === 'long' && ['The sleeves are too long.', SWAPS.shirtSleeves.long],
    ].filter(Boolean);

    const lines = deadEnds.length || lentFaults.length ? [] : asked
      .filter(q => !badShoulders || (garment === 'separates' && q.part === 'trousers'))
      .filter(q => answers[q.id] !== 'right')
      .map(q => ({ id: q.id, part: q.part, ask: false, ...WORK[q.id][answers[q.id]] }));

    /* Doubts that decide whether a piece is worth any work. A suit stands or
       falls as one; separate pieces answer only for themselves. */
    const reasonFor = id => (['shoulders', 'collar'].includes(id) ? id : LET_OUT[id] === answers[id] ? 'cloth' : null);
    const doubts = lines.map(l => ({ part: l.part, reason: reasonFor(l.id) })).filter(d => d.reason);
    for (const l of lines) {
      l.waitsOn = l.ask ? [] : [...new Set(doubts.filter(d => garment === 'suit' || d.part === l.part).map(d => d.reason))];
    }

    const priced = lines.filter(l => !l.ask);
    const cost = priced.length
      ? priced.reduce((t, l) => ({ low: t.low + COSTS[l.id][0], high: t.high + COSTS[l.id][1] }), { low: 0, high: 0 })
      : null;

    const letOut = lines.filter(l => LET_OUT[l.id] === answers[l.id]);

    /* A swap costs nothing, so it comes before any tailor. Not for a piece whose
       shoulders or collar are in doubt, nor the long trousers of a suit, which
       are sold to be hemmed. */
    const swapsFor = part => [...new Set(lines
      .filter(l => l.part === part && !(garment === 'suit' && l.id === 'length' && answers.length === 'long'))
      .filter(() => !doubts.some(d => d.reason !== 'cloth' && (garment === 'suit' || d.part === part)))
      .map(l => (SWAPS[l.id] || {})[answers[l.id]])
      .filter(Boolean))];
    const mixedSuit = garment === 'suit' && ((answers.body === 'tight' && answers.waist === 'loose') || (answers.body === 'loose' && answers.waist === 'tight'));
    const swaps = !returnable ? '' : (garment === 'separates' ? PARTS.separates : [null])
      .map(part => [part, part ? swapsFor(part) : [...new Set(PARTS[garment].reduce((all, p) => all.concat(swapsFor(p)), []))]])
      .filter(([, items]) => items.length)
      .map(([part, items]) => (part ? `For the ${part}, try ${listed(items)} first.` : `Try ${listed(items)} first.`))
      .join(' ');
    /* A suit's trousers are sized with its jacket: a new waist must not cost him the jacket. */
    const keepJacket = garment === 'suit' && swaps && answers.waist !== 'right' && answers.body === 'right' && answers.sleeves !== 'short';
    const sized = keepJacket ? swaps.replace(/\.$/, ', in the same jacket size.') : swaps;
    const swap = swaps && (keepJacket || mixedSuit) ? `${sized} Few suits are sold that way, so you may have to buy the jacket and trousers separately.` : sized;
    /* The swap is the headline, unless something about the shoulders outranks it. */
    const swapLeads = Boolean(swap) && !badShoulders && answers.shoulders !== 'unsure';

    const many = garment === 'trousers' || garment === 'separates';
    const it = many ? 'them' : 'it';

    const caution = [];
    if (swap && !swapLeads) caution.push(swap);
    if (priced.length && returnable) caution.push(`Be sure you are keeping ${garment === 'separates' ? 'a piece before any work is done on it' : `${it} before any work is done`}. Many stores will not take back altered clothes.`);
    if (priced.some(l => l.id === 'sleeves')) caution.push('If the jacket cuffs have working buttonholes, ask the price first. It can cost much more.');
    if (priced.some(l => l.id === 'waist')) {
      caution.push(garment === 'suit'
        ? 'If the fold you pinch at the back of the waist sticks out more than an inch, that may be too much to take in. Ask first.'
        : 'If the fold you pinch at the back of the waist sticks out more than an inch, look for a smaller pair instead. Taking in that much looks wrong.');
    }
    /* For a shirt he owns, a new one is the verdict, not a caution under it. */
    const newShirtFirst = garment === 'shirt' && !returnable && priced.length > 0 && answers.collar !== 'unsure';
    if (priced.length && garment === 'shirt' && !newShirtFirst) caution.push('A new shirt in your size may cost less than the work.');
    /* A lot of work on something he cannot take back is weighed against
       replacing it: two jobs on one piece, or three on a suit he owns. */
    const heavy = returnable || garment === 'shirt' ? [] : garment === 'suit'
      ? (priced.length >= (borrowed ? 2 : 3) ? ['suit'] : [])
      : PARTS[garment].filter(part => priced.filter(l => l.part === part).length > 1);
    const another = heavy.map(part => (part === 'trousers' ? 'pair of trousers' : part)).join(' or ');
    const weighed = `more than another ${another} that fits would cost, buy that instead.`;
    /* With nothing else in doubt, the quote is the verdict, not a caution under it. */
    const quoteFirst = heavy.length > 0 && !borrowed && !badShoulders && lines.every(l => !l.ask);
    if (heavy.length && borrowed) caution.push('Get a quote first. It may cost less to borrow or buy one closer to your size.');
    else if (heavy.length && !quoteFirst) caution.push(`Get a quote first. If it is ${weighed}`);

    const timing = timingFor(date, today);
    const soon = Boolean(timing) && timing.state === 'soon';
    const worn = !(garment === 'suit' && badShoulders && returnable); // a returned suit takes its trousers with it
    const fallback = [];
    if (soon && badShoulders) fallback.push('If you cannot replace it by then, leave the jacket off. Dark trousers and a tucked-in collared shirt will do.');
    if (soon && (deadEnds.length || lentFaults.length)) fallback.push('If you cannot replace it by then, wear any clean collared shirt that fits.');
    if (soon && !badShoulders && answers.body === 'tight') fallback.push('If the jacket still will not close on the day, wear it open.');
    if (soon && worn && answers.waist === 'tight') fallback.push('If the trousers still will not close, wear other dark trousers.');
    if (soon && worn && answers.length === 'short') fallback.push('If the trousers cannot be let down in time, wear dark socks that match them.');

    /* Judged on the answers, not the ticket: a man told to leave a bad jacket
       off is still wearing the trousers. */
    const stopgap = [];
    if (soon && hasJacket && !badShoulders && answers.body !== 'tight' && (answers.body === 'loose' || answers.sleeves === 'long')) stopgap.push('The jacket will pass for a day as it is.');
    if (soon && !deadEnds.length && answers.shirtBody === 'loose') stopgap.push(borrowed ? 'If you have no other, tuck this one in tight, and it will do for the day.' : 'Tuck the shirt in tight, and it will do for the day.');
    if (soon && !deadEnds.length && answers.shirtSleeves === 'long') stopgap.push('Button the shirt cuffs, and they will hold the sleeves at your wrists.');
    if (soon && worn && answers.waist === 'loose') stopgap.push('A belt will hold the trousers up for the day.');
    if (soon && worn && answers.length === 'long' && answers.waist !== 'tight') {
      const pins = 'pins on the inside of the hem will hold the length for the day.';
      stopgap.push(returnable || borrowed
        ? `Safety ${pins}`
        : `Iron-on hem tape will hold the length for the day. Try it on a hidden spot first. With no iron, safety ${pins}`);
    }

    const result = {
      lines, cost, timing, borrowed,
      fallback: fallback.join(' ') || null,
      stopgap: stopgap.join(' ') || null,
      caution: caution.join(' ') || null,
      costPartial: priced.length > 0 && priced.length < lines.length,
    };

    if (lentFaults.length) {
      return { ...result, verdict: 'replace', headline: 'Look for a different shirt.',
        summary: `${lentFaults.map(f => f[0]).join(' ')} Paying to alter a shirt that is not yours may cost more than another shirt. Look for ${listed(lentFaults.map(f => f[1]))}.` };
    }
    if (deadEnds.length) {
      const faults = deadEnds.map(d => d[0]).join(' ');
      const collarOnly = !returnable && deadEnds.length === 1 && ['tight', 'loose'].includes(answers.collar);
      const next = `Look for ${listed(deadEnds.map(d => d[1]))}.${collarOnly ? ' Without a tie, you can wear it with the top button open.' : ''}`;
      if (borrowed) return { ...result, verdict: 'replace', headline: 'Look for a different shirt.', summary: `${faults} A tailor cannot fix that at a sensible price. ${next}` };
      return returnable
        ? { ...result, verdict: 'return', headline: 'Do not keep this shirt.', summary: `${faults} A tailor cannot fix that at a sensible price. ${next}` }
        : { ...result, verdict: 'replace', headline: 'Look for a different shirt.', summary: `${faults} Fixing it usually costs more than another shirt. ${next}` };
    }
    const thing = garment === 'suit' ? 'suit' : 'jacket';
    const trousersToo = badShoulders && lines.length ? ' The trousers are a separate matter. The ticket is for them.' : '';

    if (badShoulders && returnable) {
      /* The new size moves every other measurement too, so say which must not follow. */
      const wide = answers.shoulders === 'wide';
      const but = [
        answers.body === (wide ? 'tight' : 'loose') && (wide ? 'a fuller cut' : 'a slimmer cut'),
        answers.sleeves === (wide ? 'short' : 'long') && (wide ? 'a longer length' : 'a shorter length'),
      ].filter(Boolean);
      const otherSize = `a size ${wide ? 'down' : 'up'}${but.length ? ` in ${listed(but)}` : ''}`;
      const apart = garment === 'suit' && answers.waist === (wide ? 'tight' : 'loose')
        ? ` The trousers will come ${wide ? 'smaller' : 'larger'} too, so you may have to buy the jacket and trousers separately.` : '';
      return { ...result, verdict: 'return', headline: `Do not keep this ${thing}.`,
        summary: `The shoulders are too ${answers.shoulders}. That is the one part a tailor cannot fix at a sensible price. Try ${otherSize}.${apart}${trousersToo}` };
    }
    if (badShoulders && borrowed) {
      return { ...result, verdict: 'replace', headline: `Look for a different ${thing}.`,
        summary: `The shoulders are too ${answers.shoulders}. That is the one part a tailor cannot fix at a sensible price. See if you can borrow one that fits there.${trousersToo}${trousersToo && ' Ask the owner before any work on them.'}` };
    }
    if (badShoulders) {
      return { ...result, verdict: 'replace', headline: `Look for a different ${thing}.`,
        summary: `The shoulders are too ${answers.shoulders}, and rebuilding them usually costs more than it is worth. Put the money toward one that fits there first.${trousersToo}` };
    }
    if (!lines.length) {
      return { ...result, verdict: 'keep', headline: `${borrowed ? 'Wear' : 'Keep'} ${it}. ${many ? 'They fit' : 'It fits'}.`,
        summary: garment === 'shirt'
          ? 'Nothing here needs a tailor. Press it, and you are ready.'
          : `Nothing here needs a tailor. Hang ${it} in a steamy bathroom to let the wrinkles drop, and you are ready.` };
    }
    if (borrowed) {
      return { ...result, verdict: 'ask', headline: 'Ask the owner first.',
        summary: `${many ? 'They are' : 'It is'} not yours to change. If the owner agrees, ask the tailor for work that can be undone.${letOut.length ? ' If there is no cloth to let out, see if you can borrow another.' : ''}` };
    }
    const bigger = listed(letOut.map(l => SWAPS[l.id][answers[l.id]]));
    if (hasJacket && answers.shoulders === 'unsure') {
      return { ...result, verdict: 'ask', headline: 'Ask before you pay.',
        summary: 'Have a tailor look at the shoulders first. If they are wrong, no other work on the jacket is worth paying for.' };
    }
    if (answers.collar === 'unsure' && garment === 'shirt') {
      return { ...result, verdict: 'ask', headline: 'Ask before you pay.',
        summary: 'Check the collar first. If it is wrong, no other work on the shirt is worth paying for.' };
    }
    if (!priced.length && swapLeads) {
      return { ...result, verdict: 'ask', headline: SWAP_FIRST,
        summary: `${swap} If you cannot find one, take the ticket to a tailor. Making clothes bigger depends on the spare cloth inside the seams.` };
    }
    if (!priced.length) {
      return { ...result, verdict: 'ask', headline: 'Ask a tailor to look.',
        summary: lines.every(l => answers[l.id] === 'unsure')
          ? 'You were not certain about everything, and that is fine. A tailor can tell you in a minute.'
          : 'Making clothes bigger depends on the spare cloth inside the seams. A tailor can check.' + (bigger && ` If there is not enough, look for ${bigger}.`) };
    }
    if (newShirtFirst) {
      return { ...result, verdict: 'alter', headline: 'Price a new one first.',
        summary: `A new shirt in your size may cost less than the work. If it does not, take the ticket to a tailor.${priced.length < lines.length ? ' Get answers to the questions before you agree to anything.' : ''}` };
    }
    if (priced.some(l => l.waitsOn.length)) {
      const trousersOnly = garment === 'suit' && letOut.every(l => l.part === 'trousers');
      const giveUp = returnable ? `do not keep ${garment === 'separates' ? 'that piece' : it}`
        : trousersOnly ? 'do not pay for the other work unless you have other trousers that go with the jacket'
        : `other work on ${garment === 'separates' ? 'that piece' : `the ${garment}`} is not worth paying for. Look for ${bigger} instead`;
      return { ...result, verdict: 'ask', headline: swapLeads ? SWAP_FIRST : 'Ask before you pay.',
        summary: `${swapLeads ? `${swap} If you cannot find one, ask a tailor. ` : ''}Making clothes bigger depends on the spare cloth inside the seams. Have a tailor check that first. If there is not enough, ${giveUp}.` };
    }
    if (priced.length < lines.length) {
      return { ...result, verdict: 'alter', headline: swapLeads ? SWAP_FIRST : 'Some of it is worth altering.',
        summary: `${swapLeads ? `${swap} If you cannot find one, take the ticket to a tailor. ` : ''}The work under "Please" on the ticket is ordinary. Get answers to the questions before you agree to anything else.` };
    }
    if (swapLeads) {
      return { ...result, verdict: 'alter', headline: SWAP_FIRST,
        summary: `${swap} If you cannot find one, take the ticket to a tailor. This is ordinary work.` };
    }
    if (quoteFirst) {
      return { ...result, verdict: 'alter', headline: 'Get a quote first.',
        summary: `This is ordinary work, but there is a lot of it. Take the ticket to a tailor. If the quote is ${weighed}` };
    }
    return { ...result, verdict: 'alter', headline: 'Worth altering.',
      summary: 'This is ordinary work for a tailor. Take the ticket with you.' };
  }

  function costText(result) {
    if (!result.cost) return '';
    return `$${result.cost.low} to $${result.cost.high}${result.costPartial ? ', plus anything the tailor finds' : ''}`;
  }

  const CONDITIONS = { shoulders: 'the shoulders fit', collar: 'the collar fits', cloth: 'there is enough cloth' };

  /* What to do besides the verdict, as [label, text]. The date comes first,
     because the advice after it leans on it. */
  function notesFor(result) {
    const { lines, timing, fallback, stopgap, caution } = result;
    const noTime = [fallback, stopgap].filter(Boolean).join('\n');
    const notes = [];
    if (timing && timing.state === 'past') {
      if (result.verdict !== 'keep') notes.push(['Your date', 'That date has passed.']);
    } else if (timing && lines.length) {
      notes.push([`By ${timing.label}`, timing.state === 'soon'
        ? 'Call the tailor before you go, and ask if that is possible.'
        : 'Go soon, so there is time to try it on again.']);
      if (noTime) notes.push(['If there is no time', noTime]);
    } else if (noTime) {
      notes.push([`By ${timing.label}`, noTime]);
    }
    if (caution) notes.push(['Before you pay', caution]);
    return notes;
  }

  /* The ticket in pieces, for drawing; ticketText is the same thing to copy.
     It carries no price: the tailor should quote before seeing one. */
  function ticketParts(result) {
    const groups = [];
    const group = (title, lines) => { if (lines.length) groups.push({ title, items: lines.map(l => l.text) }); };
    const work = result.lines.filter(l => !l.ask);
    const waiting = work.filter(l => l.waitsOn.length);
    group('Please', work.filter(l => !l.waitsOn.length));
    group('Please tell me', result.lines.filter(l => l.ask));
    for (const key of new Set(waiting.map(l => l.waitsOn.join()))) {
      group(`If ${listed(key.split(',').map(k => CONDITIONS[k]))}, please`, waiting.filter(l => l.waitsOn.join() === key));
    }
    const facts = [];
    if (result.timing && result.timing.state !== 'past') facts.push(['Needed by', result.timing.label]);
    const notes = [];
    if (result.borrowed) notes.push('This is borrowed. Please do only work that can be undone, and cut nothing off.');
    notes.push('I checked this myself at a mirror. Please check the fit on me before you cut anything.');
    return { groups, facts, notes };
  }

  function ticketText(result) {
    const { groups, facts, notes } = ticketParts(result);
    return [
      "TAILOR'S TICKET", '',
      ...groups.reduce((all, g) => all.concat(`${g.title}:`, g.items.map(i => `- ${i}`), ''), []),
      ...facts.map(([k, v]) => `${k}: ${v}`),
      ...notes,
    ].join('\n');
  }

  /* The first thing the check still needs. Answers already given are not asked for again. */
  function nextStep({ garment, returnable, answers }) {
    if (!returnable) return { step: 'ownership' };
    const index = questionsFor(garment).findIndex(q => !answers[q.id]);
    return index < 0 ? { step: 'result' } : { step: 'question', index };
  }

  /* Whether the next step is another size, so the page can point to the size guide. */
  function needsSize(result) {
    return result.verdict === 'return' || result.verdict === 'replace' || result.headline === SWAP_FIRST;
  }

  return { COSTS, QUESTIONS, questionsFor, nextStep, assess, needsSize, costText, notesFor, ticketParts, ticketText };
});
