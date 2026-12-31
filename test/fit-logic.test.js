const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const fit = require('../fit-logic.js');

const RIGHT = { shoulders: 'right', body: 'right', sleeves: 'right', waist: 'right', length: 'right' };
const run = (answers, rest = {}) => fit.assess({
  garment: 'suit', returnable: true, date: '', today: '2027-01-04',
  ...rest, answers: { ...RIGHT, ...answers },
});

test('asks only about the garment being checked', () => {
  const ids = g => fit.questionsFor(g).map(q => q.id);
  assert.deepEqual(ids('suit'), ['shoulders', 'body', 'sleeves', 'waist', 'length']);
  assert.deepEqual(ids('separates'), ids('suit'));
  assert.deepEqual(ids('jacket'), ['shoulders', 'body', 'sleeves']);
  assert.deepEqual(ids('trousers'), ['waist', 'length']);
});

test('every question offers an unsure answer', () => {
  for (const q of fit.questionsFor('suit')) assert.equal(q.options.at(-1).value, 'unsure');
});

test('everything right means keep, with no ticket and no cost', () => {
  const r = run({});
  assert.equal(r.verdict, 'keep');
  assert.deepEqual(r.lines, []);
  assert.equal(r.cost, null);
});

test('wrong shoulders on a returnable suit means return, and nothing is altered', () => {
  for (const shoulders of ['wide', 'narrow']) {
    const r = run({ shoulders, sleeves: 'long', length: 'long' });
    assert.equal(r.verdict, 'return');
    assert.deepEqual(r.lines, []);
    assert.equal(r.cost, null);
  }
});

test('wrong shoulders on a jacket that cannot go back means replace', () => {
  assert.equal(run({ shoulders: 'wide' }, { returnable: false }).verdict, 'replace');
});

test('separate trousers are still worth altering when the jacket is not', () => {
  const r = run({ shoulders: 'wide', sleeves: 'long', length: 'long' }, { garment: 'separates' });
  assert.equal(r.verdict, 'return');
  assert.deepEqual(r.lines.map(l => l.id), ['length']);
});

test('fixable faults mean alter, and costs add up', () => {
  const r = run({ sleeves: 'long', length: 'long' });
  assert.equal(r.verdict, 'alter');
  assert.deepEqual(r.lines.map(l => l.id), ['sleeves', 'length']);
  const [s, l] = [fit.COSTS.sleeves, fit.COSTS.length];
  assert.deepEqual(r.cost, { low: s[0] + l[0], high: s[1] + l[1] });
});

test('letting cloth out is a question for the tailor and is never priced', () => {
  const r = run({ body: 'tight', sleeves: 'short', waist: 'tight', length: 'short' });
  assert.equal(r.verdict, 'ask');
  assert.equal(r.lines.length, 4);
  assert.ok(r.lines.every(l => l.ask));
  assert.equal(r.cost, null);
});

test('a mix of priced and unpriced work says the total is partial', () => {
  const r = run({ sleeves: 'long', waist: 'tight' }, { garment: 'separates' });
  assert.equal(r.verdict, 'alter');
  assert.equal(r.costPartial, true);
});

test('unsure never reads as right', () => {
  const r = run({ shoulders: 'unsure' });
  assert.equal(r.verdict, 'ask');
  assert.deepEqual(r.lines.map(l => l.id), ['shoulders']);
});

test('unsure shoulders come before paid jacket work', () => {
  const r = run({ shoulders: 'unsure', sleeves: 'long' });
  assert.equal(r.verdict, 'ask');
  assert.match(r.summary, /shoulders first/i);
});

test('a missing answer is refused rather than guessed', () => {
  assert.throws(() => run({ sleeves: undefined }), /sleeves/);
  assert.throws(() => run({ sleeves: 'nonsense' }), /sleeves/);
  assert.throws(() => run({}, { garment: 'hat' }), /garment/);
});

test('answers for a garment not being checked are ignored', () => {
  const r = run({ shoulders: 'wide' }, { garment: 'trousers' });
  assert.equal(r.verdict, 'keep');
});

test('timing follows the date', () => {
  const days = date => run({ length: 'long' }, { date }).timing;
  assert.equal(days(''), null);
  assert.equal(days('2027-01-03').state, 'past');
  assert.equal(days('2027-01-04').state, 'soon');
  assert.equal(days('2027-01-11').state, 'soon');
  assert.equal(days('2027-01-12').state, 'ahead');
  assert.equal(days('2027-02-30'), null);
  assert.equal(days('2027-01-12').label, 'Tuesday, January 12');
});

test('the ticket text carries the work, the date and the caution', () => {
  const t = fit.ticketText(run({ sleeves: 'long', waist: 'tight' }, { date: '2027-01-20' }));
  assert.match(t, /Shorten the jacket sleeves/);
  assert.match(t, /Can the trouser waist be let out/);
  assert.match(t, /Needed by: Wednesday, January 20/);
  assert.match(t, /check .* on me/i);
});

test('a past date is left off the ticket', () => {
  assert.doesNotMatch(fit.ticketText(run({ length: 'long' }, { date: '2026-12-01' })), /Needed by/);
});

test('with unsure shoulders the ticket asks first and makes the work conditional', () => {
  const t = fit.ticketText(run({ shoulders: 'unsure', sleeves: 'long' }));
  assert.ok(t.indexOf('Do the jacket shoulders fit me?') < t.indexOf('Shorten the jacket sleeves'));
  assert.match(t, /If the shoulders fit, please:/);
  assert.doesNotMatch(t, /^Please:/m);
});

const SHIRT = { collar: 'right', shirtBody: 'right', shirtSleeves: 'right' };
const shirt = (answers, rest = {}) => fit.assess({
  garment: 'shirt', returnable: true, date: '', today: '2027-01-04',
  ...rest, answers: { ...SHIRT, ...answers },
});

test('a shirt has its own three questions, collar first', () => {
  assert.deepEqual(fit.questionsFor('shirt').map(q => q.id), ['collar', 'shirtBody', 'shirtSleeves']);
  for (const q of fit.questionsFor('shirt')) assert.equal(q.options.at(-1).value, 'unsure');
});

test('a shirt that fits is kept', () => {
  assert.equal(shirt({}).verdict, 'keep');
});

test('shirt faults no tailor can fix mean another size, with nothing altered', () => {
  for (const [answers, advice] of [
    [{ collar: 'tight' }, /larger neck/], [{ collar: 'loose' }, /smaller neck/],
    [{ shirtBody: 'tight' }, /fuller cut|size up/], [{ shirtSleeves: 'short' }, /longer sleeve/],
  ]) {
    const back = shirt({ ...answers });
    assert.equal(back.verdict, 'return');
    assert.match(back.summary, advice);
    const mine = shirt({ ...answers }, { returnable: false });
    assert.equal(mine.verdict, 'replace');
    assert.deepEqual(mine.lines, []);
    assert.equal(mine.cost, null);
  }
});

test('a dead-end shirt fault outranks fixable and unsure ones', () => {
  assert.equal(shirt({ collar: 'unsure', shirtBody: 'loose', shirtSleeves: 'short' }).verdict, 'return');
});

test('two dead-end shirt faults are both named', () => {
  const s = shirt({ collar: 'tight', shirtSleeves: 'short' }).summary;
  assert.match(s, /larger neck/);
  assert.match(s, /longer sleeve/);
});

test('a loose shirt body and long sleeves can be altered', () => {
  const r = shirt({ shirtBody: 'loose', shirtSleeves: 'long' });
  assert.equal(r.verdict, 'alter');
  assert.deepEqual(r.lines.map(l => l.id), ['shirtBody', 'shirtSleeves']);
});

test('an unsure collar comes before paid shirt work', () => {
  const r = shirt({ collar: 'unsure', shirtBody: 'loose' });
  assert.equal(r.verdict, 'ask');
  assert.match(r.summary, /collar first/i);
  assert.match(fit.ticketText(r), /If the collar fits, please:/);
});

test('a date within the week offers a stopgap for long trousers', () => {
  const gap = (answers, date, garment = 'suit') => run(answers, { date, garment }).stopgap;
  assert.match(gap({ length: 'long' }, '2027-01-04'), /pins/);
  assert.match(gap({ length: 'long' }, '2027-01-06'), /pins/);
  assert.match(gap({ length: 'long' }, '2027-01-11'), /pins/);
  assert.equal(gap({ length: 'long' }, '2027-01-12'), null);
  assert.equal(gap({ length: 'long' }, '2027-01-03'), null);
  assert.equal(gap({ length: 'long' }, ''), null);
  assert.doesNotMatch(gap({ sleeves: 'long' }, '2027-01-05'), /pins/);
  assert.equal(gap({ shoulders: 'wide', length: 'long' }, '2027-01-05'), null);
});

test('cloth that must be let out is settled before other work on that piece is paid for', () => {
  const trousers = (rest = {}) => run({ waist: 'tight', length: 'long' }, { garment: 'trousers', ...rest });
  assert.equal(trousers().verdict, 'ask');
  assert.match(trousers().summary, /do not keep them/);
  assert.doesNotMatch(trousers({ returnable: false }).summary, /do not keep/);
  const t = fit.ticketText(trousers());
  assert.match(t, /If there is enough cloth, please:\n- Hem the trousers/);
  assert.ok(t.indexOf('let out') < t.indexOf('Hem the trousers'));
});

test('a doubt about one separate piece does not hold up the other', () => {
  const t = fit.ticketText(run({ shoulders: 'unsure', sleeves: 'long', length: 'long' }, { garment: 'separates' }));
  assert.match(t, /\nPlease:\n- Hem the trousers/);
  assert.match(t, /If the shoulders fit, please:\n- Shorten the jacket sleeves/);
  const suit = fit.ticketText(run({ shoulders: 'unsure', length: 'long' }));
  assert.match(suit, /If the shoulders fit, please:\n- Hem the trousers/);
});

test('a suit is one piece: cloth needed in the trousers holds the jacket work too', () => {
  const r = run({ waist: 'tight', sleeves: 'long' });
  assert.equal(r.verdict, 'ask');
  assert.match(fit.ticketText(r), /If there is enough cloth, please:\n- Shorten the jacket sleeves/);
});

test('two doubts about one garment are both settled first', () => {
  const t = fit.ticketText(run({ shoulders: 'unsure', body: 'tight', sleeves: 'long' }));
  assert.match(t, /If the shoulders fit and there is enough cloth, please:\n- Shorten the jacket sleeves/);
});

test('borrowed clothes are never cut without the owner', () => {
  const lent = (answers, rest = {}) => run(answers, { returnable: false, borrowed: true, ...rest });
  const r = lent({ body: 'loose', length: 'long' });
  assert.equal(r.verdict, 'ask');
  assert.match(r.headline, /owner/);
  assert.match(fit.ticketText(r), /borrowed/i);
  assert.match(fit.ticketText(r), /cut nothing off/);
  assert.equal(lent({}).verdict, 'keep');
  assert.match(lent({ shoulders: 'wide', length: 'long' }, { garment: 'separates' }).summary, /Ask the owner/);
  assert.doesNotMatch(lent({}).headline, /keep/i);
  assert.equal(lent({ shoulders: 'wide' }).verdict, 'replace');
  assert.doesNotMatch(lent({ shoulders: 'wide' }).summary, /money/);
  assert.doesNotMatch(lent({ length: 'long' }, { date: '2027-01-05' }).stopgap, /tape/);
});

test('the exchange named is the one that cures the fault', () => {
  const said = (answers, garment) => run(answers, { garment }).summary;
  assert.match(said({ length: 'short' }, 'trousers'), /longer inseam/);
  assert.match(said({ waist: 'tight' }, 'trousers'), /larger waist/);
  assert.match(said({ sleeves: 'short' }, 'jacket'), /longer jacket size/);
  assert.match(said({ body: 'tight' }, 'jacket'), /fuller cut/);
  assert.match(said({ waist: 'loose', length: 'short' }, 'trousers'), /longer inseam/);
  assert.doesNotMatch(said({ waist: 'loose', length: 'short' }, 'trousers'), /larger waist|size up/);
});

test('clothes that can go back are not altered without a warning', () => {
  assert.match(run({ length: 'long' }).caution, /take back altered clothes/);
  assert.match(run({ body: 'loose' }).caution, /take back altered clothes/);
  assert.doesNotMatch(run({ length: 'long' }).caution, /smaller size/);
  assert.equal(run({ body: 'loose' }, { returnable: false }).caution, null);
  assert.equal(run({}).caution, null);
});

test('open questions are not called ordinary work', () => {
  assert.equal(run({ length: 'long' }).headline, 'Worth altering.');
  assert.equal(run({ waist: 'unsure', length: 'long' }).headline, 'Some of it is worth altering.');
  const apart = run({ body: 'tight', length: 'long' }, { garment: 'separates', returnable: false });
  assert.equal(apart.headline, 'Some of it is worth altering.');
  assert.match(run({ body: 'tight', length: 'long' }, { garment: 'separates' }).summary, /fuller cut/);
});

test('a dead end close to the date says what to wear instead', () => {
  const plan = (answers, date) => run(answers, { date }).fallback;
  assert.match(plan({ shoulders: 'wide' }, '2027-01-05'), /leave the jacket off/);
  assert.equal(plan({ shoulders: 'wide' }, '2027-02-05'), null);
  assert.equal(plan({ shoulders: 'wide' }, '2027-01-03'), null);
  assert.equal(plan({ shoulders: 'wide' }, ''), null);
  assert.equal(plan({ length: 'long' }, '2027-01-05'), null);
  assert.match(shirt({ collar: 'tight' }, { date: '2027-01-05' }).fallback, /collared shirt/);
});

test('shirt work is weighed against a new shirt', () => {
  for (const answers of [{ shirtBody: 'loose' }, { shirtBody: 'unsure', shirtSleeves: 'long' }]) {
    const r = shirt(answers, { returnable: false });
    assert.equal(r.headline, 'Price a new one first.');
    assert.match(r.summary, /^A new shirt in your size may cost less/);
    assert.equal(r.caution, null);
  }
  assert.match(shirt({ collar: 'unsure', shirtBody: 'loose' }, { returnable: false }).caution, /new shirt/);
  assert.equal(shirt({}).caution, null);
});

test('scripts use nothing newer than an iPhone on iOS 12 can run', () => {
  const newer = /replaceChildren|replaceAll|hasOwn\(|\.at\(|\?\.[a-z(\[]|\?\?|structuredClone|findLast|fromEntries|catch \{/;
  for (const file of ['script.js', 'theme.js', 'fit-logic.js', 'fit-pictures.js']) {
    assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), newer, file);
  }
});

test('separates name the piece when the other one goes back', () => {
  const r = run({ shoulders: 'narrow', waist: 'loose' }, { garment: 'separates' });
  assert.match(r.summary, /size up/);
  assert.match(r.caution, /For the trousers, try a smaller waist first/);
  assert.match(run({ sleeves: 'long', waist: 'loose' }, { garment: 'separates' }).summary, /^For the trousers, try a smaller waist first/);
});

test('clothes that can go back are exchanged before a tailor is asked', () => {
  const tight = run({ waist: 'tight' }, { garment: 'trousers' });
  assert.equal(tight.headline, 'Try a different size first.');
  assert.match(tight.summary, /^Try a larger waist first/);
  for (const [r, swap] of [
    [run({ waist: 'loose', length: 'long' }, { garment: 'trousers' }), /^Try a smaller waist and a shorter inseam first/],
    [run({ waist: 'loose', length: 'unsure' }, { garment: 'trousers' }), /^Try a smaller waist first/],
    [run({ body: 'loose' }), /^Try a slimmer cut first/],
    [shirt({ shirtSleeves: 'long' }), /^Try a shorter sleeve length first/],
  ]) {
    assert.equal(r.headline, 'Try a different size first.');
    assert.match(r.summary, swap);
  }
  assert.doesNotMatch(run({ length: 'long' }).summary + run({ length: 'long' }).caution, /inseam/); // a suit's trousers come long, to be hemmed
  assert.equal(run({ waist: 'tight' }, { garment: 'trousers', returnable: false }).headline, 'Ask a tailor to look.');
});

test('clothes too tight close to the date have a way through', () => {
  const r = run({ body: 'tight', waist: 'tight' }, { returnable: false, date: '2027-01-05' });
  assert.match(r.fallback, /wear it open/);
  assert.match(r.fallback, /other dark trousers/);
  assert.equal(run({ body: 'tight' }, { returnable: false, date: '2027-02-05' }).fallback, null);
  assert.match(run({ waist: 'tight' }, { returnable: false, borrowed: true }).summary, /borrow another/);
});

test('trousers worn on the day get a free stopgap', () => {
  const mine = { returnable: false, date: '2027-01-05' };
  assert.match(run({ waist: 'loose' }, mine).stopgap, /belt/);
  const jacketOff = run({ shoulders: 'wide', waist: 'loose', length: 'long' }, mine);
  assert.match(jacketOff.stopgap, /belt/);
  assert.match(jacketOff.stopgap, /pins/);
  assert.match(run({ length: 'long' }, mine).stopgap, /tape/);
  assert.doesNotMatch(run({ length: 'long' }, { date: '2027-01-05' }).stopgap, /tape/);
});

test('every answer has a picture', () => {
  const pictures = require('../fit-pictures.js');
  for (const g of ['suit', 'shirt']) for (const q of fit.questionsFor(g)) for (const o of q.options) {
    if (o.value === 'unsure') continue;
    assert.ok(pictures[q.id] && pictures[q.id][o.value], `${q.id}/${o.value}`);
  }
});

test('every drawing the page asks for exists', () => {
  const pictures = require('../fit-pictures.js');
  const page = require('node:fs').readFileSync(require('node:path').join(__dirname, '../index.html'), 'utf8');
  const asked = [...page.matchAll(/data-fit-picture="([^"]+)"/g)].map(m => m[1].split('/'));
  assert.ok(asked.length > 0);
  for (const [id, value] of asked) assert.ok(pictures[id] && pictures[id][value], `${id}/${value}`);
});

test('a first visit on a phone stays under 250 KB', () => {
  const root = path.join(__dirname, '..');
  const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  // Rules for wider screens load nothing on a phone.
  const styles = fs.readFileSync(path.join(root, 'style.css'), 'utf8')
    .split('\n').filter(line => !line.startsWith('@media (min-width')).join('\n');
  const size = file => fs.statSync(path.join(root, file)).size;
  const urls = [...styles.matchAll(/url\('([^']+)'\)/g)].map(m => m[1]);
  const files = [...page.matchAll(/<(?:script|link rel="stylesheet")[^>]*?(?:src|href)="([^"]+)"/g)].map(m => m[1]);
  // A phone takes one file from each picture: count the heavier of the two.
  const photos = [...page.matchAll(/<picture>[\s\S]*?<\/picture>/g)].map(([p]) => Math.max(
    ...[...p.replace(/<source media="\(min-width[^>]*>/g, '').matchAll(/src(?:set)?="([^"]+)"/g)].map(m => size(m[1]))));
  assert.ok(files.length > 0 && urls.length > 0 && photos.length > 0);
  assert.equal(photos.length, [...page.matchAll(/<img /g)].length);
  const total = ['index.html', ...new Set([...files, ...urls])].reduce((sum, file) => sum + size(file), 0) + photos.reduce((a, b) => a + b, 0);
  assert.ok(total < 250000, `${total} bytes`);
});

test('nothing but a shirt is sent to a bare iron', () => {
  assert.match(shirt({}).summary, /Press it/);
  for (const garment of ['suit', 'separates', 'jacket', 'trousers']) {
    const said = run({}, { garment }).summary;
    assert.match(said, /steam/);
    assert.doesNotMatch(said, /[Pp]ress it/);
  }
});

test('the jacket sleeve is judged by the wrist, not by the shirt under it', () => {
  const q = fit.questionsFor('jacket').find(x => x.id === 'sleeves');
  assert.match(q.ask, /jacket sleeve end/);
  assert.doesNotMatch(q.ask + q.options.map(o => o.label).join(), /cuff/);
});

test('trousers far too big are not simply sent to a tailor', () => {
  const mine = { returnable: false };
  assert.match(run({ waist: 'loose' }, { garment: 'trousers', ...mine }).caution, /more than an inch.*smaller pair/);
  assert.match(run({ waist: 'loose' }, mine).caution, /more than an inch/);
  assert.doesNotMatch(run({ waist: 'loose' }, mine).caution, /smaller pair/); // a suit has no smaller pair
  assert.equal(run({ length: 'long' }, mine).caution, null);
});

test('a change of shoulder size allows for the body', () => {
  assert.match(run({ shoulders: 'wide', body: 'tight' }).summary, /a size down in a fuller cut/);
  assert.match(run({ shoulders: 'narrow', body: 'loose' }).summary, /a size up in a slimmer cut/);
  assert.match(run({ shoulders: 'wide' }).summary, /a size down\./);
});

test('trousers too short close to the date have a way through', () => {
  const r = date => run({ length: 'short' }, { garment: 'trousers', returnable: false, date }).fallback;
  assert.match(r('2027-01-05'), /dark socks/);
  assert.equal(r('2027-02-05'), null);
});

test('the date is named before advice that leans on it', () => {
  const labels = (answers, rest) => fit.notesFor(run(answers, rest)).map(n => n[0]);
  const mine = { garment: 'separates', returnable: false, date: '2027-01-05' };
  assert.deepEqual(labels({ shoulders: 'wide', length: 'long' }, mine), ['By Tuesday, January 5', 'If there is no time']);
  assert.deepEqual(labels({ shoulders: 'wide' }, { date: '2027-01-05' }), ['By Tuesday, January 5']);
  assert.deepEqual(labels({ length: 'long' }), ['Before you pay']);
  assert.deepEqual(labels({ length: 'long' }, { returnable: false, date: '2027-01-03' }), ['Your date']);
  assert.deepEqual(labels({}, { date: '2027-01-05' }), []);
});

test('the drawn ticket and the copied ticket say the same', () => {
  const r = run({ shoulders: 'unsure', body: 'tight', sleeves: 'long', length: 'long' }, { garment: 'separates', date: '2027-01-20' });
  const { groups, facts, notes } = fit.ticketParts(r);
  const text = fit.ticketText(r);
  assert.deepEqual(groups.map(g => g.title), ['Please', 'Please tell me', 'If the shoulders fit and there is enough cloth, please']);
  for (const g of groups) { assert.ok(text.includes(`${g.title}:`)); for (const i of g.items) assert.ok(text.includes(`- ${i}`)); }
  for (const [k, v] of facts) assert.ok(text.includes(`${k}: ${v}`));
  for (const n of notes) assert.ok(text.includes(n));
});

test('the stylesheet and the drawn interface avoid what iOS 12 cannot lay out', () => {
  const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  assert.doesNotMatch(read('style.css'), /:is\(|:where\(|\binset:|aspect-ratio:/);
  for (const file of ['index.html', 'script.js']) assert.doesNotMatch(read(file), /['"][^'"]*\bflex\b[^'"]*\bgap-/, file);
});

test('no one pays to alter a borrowed shirt', () => {
  const r = shirt({ shirtBody: 'loose', shirtSleeves: 'long' }, { returnable: false, borrowed: true });
  assert.equal(r.headline, 'Look for a different shirt.');
  assert.deepEqual(r.lines, []);
  assert.equal(r.cost, null);
  assert.match(r.summary, /a slimmer cut and a shorter sleeve length/);
});

test('a jacket or suit that needs a lot of work is weighed against another', () => {
  const mine = { returnable: false };
  assert.match(run({ body: 'loose', sleeves: 'long', length: 'long' }, mine).summary, /another suit that fits/);
  assert.match(run({ body: 'loose', sleeves: 'long' }, { garment: 'jacket', ...mine }).summary, /another jacket that fits/);
  assert.doesNotMatch(run({ sleeves: 'long', length: 'long' }, mine).caution, /another suit/);
});

test('a suit sold as a set is not hunted for in two sizes', () => {
  for (const answers of [{ body: 'tight', waist: 'loose' }, { body: 'loose', waist: 'tight' }]) {
    assert.match(run(answers).summary, /buy the jacket and trousers separately/);
    assert.doesNotMatch(run(answers, { garment: 'separates' }).summary, /separately/);
  }
  assert.doesNotMatch(run({ body: 'loose', waist: 'loose' }).summary, /separately/);
});

test('clothes not bought yet are not to be returned', () => {
  for (const r of [run({ shoulders: 'wide' }), shirt({ collar: 'tight' }), run({ body: 'tight', length: 'long' })]) {
    assert.doesNotMatch(r.headline + r.summary, /\b[Rr]eturn\b/);
  }
});

test('a change of shoulder size never makes another fault worse unsaid', () => {
  const said = (answers, garment = 'suit') => run(answers, { garment }).summary;
  assert.match(said({ shoulders: 'wide', sleeves: 'short' }, 'jacket'), /a size down in a longer length\./);
  assert.match(said({ shoulders: 'narrow', sleeves: 'long' }), /a size up in a shorter length\./);
  assert.match(said({ shoulders: 'wide', body: 'tight', sleeves: 'short' }), /a size down in a fuller cut and a longer length\./);
  assert.match(said({ shoulders: 'wide', waist: 'tight' }), /trousers will come smaller too.*separately/);
  assert.match(said({ shoulders: 'narrow', waist: 'loose' }), /trousers will come larger too.*separately/);
  assert.doesNotMatch(said({ shoulders: 'wide', waist: 'loose' }), /separately/);
  assert.doesNotMatch(said({ shoulders: 'wide', waist: 'tight' }, 'separates'), /come smaller/);
});

test('buying the pieces apart is only raised beside the sizes that call for it', () => {
  for (const shoulders of ['wide', 'narrow', 'unsure']) {
    for (const answers of [{ body: 'loose', waist: 'tight' }, { body: 'tight', waist: 'loose' }]) {
      const r = run({ shoulders, ...answers });
      assert.doesNotMatch(r.caution || '', /^ /);
      assert.doesNotMatch([r.headline, r.summary, r.caution].join(' '), /Few suits/);
    }
  }
});

test('a shirt whose only fault is the collar can still be worn open', () => {
  for (const collar of ['tight', 'loose']) {
    assert.match(shirt({ collar }, { returnable: false }).summary, /Without a tie, you can wear it with the top button open/);
    assert.match(shirt({ collar }, { returnable: false, borrowed: true }).summary, /top button open/);
  }
  assert.doesNotMatch(shirt({ collar: 'tight', shirtBody: 'tight' }, { returnable: false }).summary, /top button/);
});

test('clothes he owns that cannot be let out lead somewhere', () => {
  const mine = { garment: 'trousers', returnable: false };
  assert.match(run({ waist: 'tight' }, mine).summary, /If there is not enough, look for a larger waist\./);
  assert.match(run({ waist: 'tight', length: 'long' }, mine).summary, /Look for a larger waist instead\./);
});

test('a lot of work is weighed against replacing the piece, whatever it is', () => {
  const mine = { returnable: false };
  const lent = { returnable: false, borrowed: true };
  const all = r => [r.headline, r.summary, r.caution].join(' ');
  for (const [r, thing] of [
    [run({ waist: 'loose', length: 'long' }, { garment: 'trousers', ...mine }), /another pair of trousers that fits/],
    [run({ sleeves: 'long', waist: 'loose', length: 'long' }, { garment: 'separates', ...mine }), /another pair of trousers that fits/],
    [run({ body: 'loose', sleeves: 'long', waist: 'loose', length: 'long' }, mine), /another suit that fits/],
  ]) {
    assert.equal(r.headline, 'Get a quote first.');
    assert.match(r.summary, thing);
    assert.doesNotMatch(r.caution || '', /quote/);
  }
  assert.equal(run({ length: 'long' }, { garment: 'trousers', ...mine }).headline, 'Worth altering.');
  for (const garment of ['suit', 'separates', 'jacket', 'trousers']) {
    const r = run({ body: 'loose', sleeves: 'long', waist: 'loose', length: 'long' }, { garment, ...lent });
    assert.match(r.caution, /Get a quote first.*borrow or buy/);
  }
  assert.doesNotMatch(all(run({ length: 'long' }, lent)), /quote/);
});

test('the tailor is not shown what the reader expects to pay', () => {
  const r = run({ waist: 'loose', length: 'long' }, { garment: 'trousers', returnable: false });
  assert.ok(fit.costText(r));
  assert.doesNotMatch(fit.ticketText(r), /\$|price/i);
});

test('a new waist does not cost him a jacket that fits', () => {
  assert.match(run({ waist: 'loose' }).summary, /^Try a smaller waist first, in the same jacket size\./);
  assert.doesNotMatch(run({ waist: 'loose', body: 'loose' }).summary, /same jacket size/);
  assert.doesNotMatch(run({ waist: 'loose' }, { garment: 'trousers' }).summary, /same jacket size/);
});

test('every fault he can wear for a day says how, when the date is close', () => {
  const near = (answers, garment) => (garment === 'shirt' ? shirt : run)(answers, { ...(garment !== 'shirt' && { garment }), returnable: false, date: '2027-01-05' }).stopgap;
  assert.match(near({ length: 'long' }, 'trousers'), /hem/);
  assert.match(near({ shirtBody: 'loose' }, 'shirt'), /[Tt]uck/);
  assert.match(near({ shirtSleeves: 'long' }, 'shirt'), /cuffs/);
  assert.match(near({ sleeves: 'long' }, 'jacket'), /will pass for a day/);
  assert.match(near({ body: 'loose' }, 'suit'), /will pass for a day/);
  assert.doesNotMatch(near({ shoulders: 'wide', sleeves: 'long' }, 'jacket') || '', /pass/);
});

test('the result carries the warnings the guide gives', () => {
  assert.match(run({ sleeves: 'long' }).caution, /working buttonholes/);
  assert.match(run({ waist: 'loose' }, { garment: 'trousers' }).caution, /more than an inch/);
});

test('a result that sends him for another size points to the size guide', () => {
  assert.equal(fit.needsSize(run({ shoulders: 'wide' })), true);
  assert.equal(fit.needsSize(shirt({ collar: 'tight' })), true);
  assert.equal(fit.needsSize(run({ waist: 'loose' }, { garment: 'trousers' })), true);
  assert.equal(fit.needsSize(run({})), false);
  assert.equal(fit.needsSize(run({ length: 'long' })), false);
});

test('whether it can go back is asked, never assumed', () => {
  assert.throws(() => run({}, { returnable: undefined }), /go back/);
  assert.throws(() => run({}, { returnable: '' }), /go back/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8'), /returnable: ''/);
});

test('every asset the site ships is used', () => {
  const root = path.join(__dirname, '..');
  const read = (...files) => files.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('').replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, '');
  const site = read('index.html', 'style.css');
  const readme = read('README.md');
  const shipped = ['assets', 'assets/fonts'].reduce((all, d) => all.concat(fs.readdirSync(path.join(root, d)).filter(f => /\.\w+$/.test(f) && f[0] !== '.').map(f => `${d}/${f}`)), []);
  assert.ok(shipped.length > 0);
  for (const file of shipped) assert.ok((file.startsWith('assets/readme-') ? readme : site).includes(file), file);
});

test('every link within the page lands somewhere', () => {
  const page = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const drawn = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');
  const targets = [...page.matchAll(/href="#([^"]+)"/g), ...drawn.matchAll(/href = '#([^']+)'/g)].map(m => m[1]);
  assert.ok(targets.includes('size'));
  for (const id of targets) assert.ok(page.includes(`id="${id}"`), id);
});

test('the check asks only for what is missing', () => {
  const next = state => fit.nextStep({ garment: 'jacket', returnable: 'no', answers: {}, ...state });
  const right = { shoulders: 'right', body: 'right', sleeves: 'right' };
  assert.deepEqual(next({ returnable: '' }), { step: 'ownership' });
  assert.deepEqual(next({ returnable: '', answers: right }), { step: 'ownership' });
  assert.deepEqual(next({}), { step: 'question', index: 0 });
  assert.deepEqual(next({ answers: { shoulders: 'right' } }), { step: 'question', index: 1 });
  assert.deepEqual(next({ answers: right }), { step: 'result' }); // a changed date asks nothing twice
  assert.deepEqual(next({ garment: 'suit', answers: right }), { step: 'question', index: 3 });
});

test('the site ships nothing but the page', () => {
  const root = path.join(__dirname, '..');
  const kept = fs.readFileSync(path.join(root, '.vercelignore'), 'utf8').split('\n');
  const served = ['index.html', '404.html', 'robots.txt', 'style.css', 'tailwind.css', 'script.js', 'theme.js', 'fit-logic.js', 'fit-pictures.js', 'favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'assets'];
  const platform = ['vercel.json', '.vercelignore', '.gitignore']; // Vercel reads these and does not serve them
  const tracked = require('node:child_process').execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).trim().split('\n');
  assert.ok(tracked.includes('index.html'));
  for (const top of new Set(tracked.map(f => f.split('/')[0]))) {
    assert.ok(served.includes(top) || platform.includes(top) || kept.includes(top), `${top} would be public`);
  }
});

test('the browser enforces the privacy promise', () => {
  const { headers } = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
  const csp = headers.reduce((all, h) => all.concat(h.headers), []).find(h => h.key === 'Content-Security-Policy').value;
  for (const rule of ["default-src 'self'", "script-src 'self'", "connect-src 'none'", "form-action 'none'"]) assert.ok(csp.split('; ').includes(rule), rule);
  assert.doesNotMatch(csp, /https?:|unsafe|\*/);
});

test('trousers, and a jacket with trousers, are "them"', () => {
  const says = (answers, rest) => { const r = run(answers, rest); return [r.headline, r.summary, r.caution].join(' '); };
  const lent = { returnable: false, borrowed: true };
  for (const garment of ['trousers', 'separates']) {
    assert.match(says({}, { garment }), /^Keep them\. They fit\..*Hang them/);
    assert.match(says({}, { garment, ...lent }), /^Wear them\. They fit\./);
    assert.match(says({ length: 'long' }, { garment, ...lent }), /They are not yours to change/);
  }
  assert.match(says({ length: 'long' }, { garment: 'trousers' }), /keeping them before/);
  assert.match(says({ waist: 'tight', length: 'long' }, { garment: 'trousers' }), /do not keep them/);
  assert.match(says({}), /^Keep it\. It fits\..*Hang it/);
});

test('a date that has passed is mentioned whenever a date matters', () => {
  const past = { date: '2026-01-04', today: '2026-07-01' };
  const labels = (answers, rest) => fit.notesFor(run(answers, { ...past, ...rest })).map(n => n[1]);
  assert.ok(labels({ shoulders: 'wide' }).includes('That date has passed.'));
  assert.ok(labels({ collar: 'tight', shirtBody: 'right', shirtSleeves: 'right' }, { garment: 'shirt' }).includes('That date has passed.'));
  assert.ok(labels({ length: 'long' }).includes('That date has passed.'));
  assert.deepEqual(labels({}), []);
});

test('a suit swapped only at the waist comes with the warning that few are sold that way', () => {
  for (const waist of ['tight', 'loose']) assert.match(run({ waist }).summary, /in the same jacket size\. Few suits are sold that way/);
  assert.doesNotMatch(run({ waist: 'tight', body: 'tight' }).summary, /Few suits/);
});

test('trousers that cannot be let out do not condemn a suit he owns', () => {
  const owned = answers => run(answers, { returnable: false }).summary;
  assert.match(owned({ waist: 'tight', sleeves: 'long' }), /do not pay for the other work unless you have other trousers that go with the jacket\.$/);
  assert.match(owned({ body: 'tight', length: 'long' }), /other work on the suit is not worth paying for/);
});
