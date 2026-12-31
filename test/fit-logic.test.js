const test = require('node:test');
const assert = require('node:assert/strict');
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
  const r = run({ sleeves: 'long', waist: 'tight' });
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
