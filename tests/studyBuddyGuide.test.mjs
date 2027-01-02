import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ts from 'typescript';

const source = await readFile(new URL('../src/data/studyBuddyGuide.ts', import.meta.url), 'utf8');
const javascript = ts.transpile(source, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 });
const guide = await import(`data:text/javascript;base64,${Buffer.from(javascript).toString('base64')}`);

const assignment = `1. Explain what renewable energy means.
2. Explain what non-renewable energy means.
3. Give two examples of renewable energy sources.
4. Give two examples of non-renewable energy sources.
5. State one advantage and one disadvantage of each type of energy source.`;

const questions = [
  'Explain what renewable energy means.',
  'Explain what non-renewable energy means.',
  'Give two examples of renewable energy sources.',
  'Give two examples of non-renewable energy sources.',
  'State one advantage and one disadvantage of each type of energy source.',
];

const feedback = (question, answer) => guide.localQuizFeedback(assignment, question, answer);

test('extracts five wrapped numbered questions in their original order', () => {
  assert.deepEqual(guide.analyseAssignment(assignment).quiz, questions);
});

test('extraction preserves text wrapped after question numbers and across lines', () => {
  const wrapped = assignment
    .replace('1. Explain what renewable energy means.', '1.\nExplain what renewable energy means.')
    .replace('2. Explain what non-renewable energy means.', '2. Explain what non-renewable energy\nmeans.');
  assert.deepEqual(guide.analyseAssignment(wrapped).quiz, questions);
});

test('Q1 gives specific feedback for correct, incomplete, incorrect, and blank answers', () => {
  const correct = feedback(questions[0], 'Renewable sources are naturally replenished.');
  assert.equal(correct.title, 'You have the main idea');
  assert.match(correct.observations[0], /renewable energy/);
  assert.equal(feedback(questions[0], 'Energy is used to make electricity.').title, 'Build the definition');
  assert.equal(feedback(questions[0], 'Renewable sources are not replaced by nature and run out quickly.').title, 'Build the definition');
  assert.equal(feedback(questions[0], '').title, 'Build the definition');
  assert.equal(feedback(questions[0], '   \n ').title, 'Build the definition');
});

test('Q2 gives specific feedback for correct, incomplete, incorrect, and blank answers', () => {
  const correct = feedback(questions[1], 'It is finite and takes millions of years to form.');
  assert.equal(correct.title, 'You have the main idea');
  assert.match(correct.observations[0], /non-renewable energy/);
  assert.equal(feedback(questions[1], 'Energy comes from underground.').title, 'Build the definition');
  assert.equal(feedback(questions[1], 'It is replaced naturally each day and will never run out.').title, 'Build the definition');
  assert.equal(feedback(questions[1], '').title, 'Build the definition');
  assert.equal(feedback(questions[1], '  ').title, 'Build the definition');
});

test('Q3 gives specific feedback for correct, incomplete, incorrect, and blank examples', () => {
  assert.equal(feedback(questions[2], 'Sunlight and wind.').title, 'You have given examples');
  assert.equal(feedback(questions[2], 'Sunlight.').title, 'Add two renewable examples');
  assert.equal(feedback(questions[2], 'Coal and oil.').title, 'Check the energy-source categories');
  assert.equal(feedback(questions[2], '').title, 'Add two renewable examples');
  assert.equal(feedback(questions[2], ' \n ').title, 'Add two renewable examples');
});

test('Q4 gives specific feedback for correct, incomplete, incorrect, and blank examples', () => {
  assert.equal(feedback(questions[3], 'Coal and oil.').title, 'You have given examples');
  assert.equal(feedback(questions[3], 'Coal.').title, 'Add two non-renewable examples');
  assert.equal(feedback(questions[3], 'Sunlight and wind.').title, 'Check the energy-source categories');
  assert.equal(feedback(questions[3], '').title, 'Add two non-renewable examples');
  assert.equal(feedback(questions[3], ' \t ').title, 'Add two non-renewable examples');
});

const completeQ5 = `Renewable energy:
- advantage: low cost
- disadvantage: weather dependent
Non-renewable energy:
- advantage: reliable
- disadvantage: pollution`;

test('Q5 recognizes all four parts in separate, inline, and Markdown heading formats', () => {
  for (const answer of [
    completeQ5,
    'Renewable energy — advantage: low cost; disadvantage: weather dependent.\nNon-renewable energy: advantage: reliable; disadvantage: pollution.',
    '## Renewable energy sources\n- advantage: low cost\n- disadvantage: intermittent\n**Non-renewable energy**: advantage: reliable\n- disadvantage: emissions',
  ]) {
    assert.equal(feedback(questions[4], answer).title, 'You have covered all four parts');
  }
});

test('Q5 identifies each of the four requested parts when that part is missing', () => {
  const cases = [
    {
      missing: 'renewable advantage',
      answer: 'Renewable:\n- disadvantage: weather dependent\nNon-renewable:\n- advantage: reliable\n- disadvantage: pollution',
      observation: /Renewable energy: add one advantage; a disadvantage is present/,
    },
    {
      missing: 'renewable disadvantage',
      answer: 'Renewable:\n- advantage: low cost\nNon-renewable:\n- advantage: reliable\n- disadvantage: pollution',
      observation: /Renewable energy: an advantage is present; add one disadvantage/,
    },
    {
      missing: 'non-renewable advantage',
      answer: 'Renewable:\n- advantage: low cost\n- disadvantage: weather dependent\nNon-renewable:\n- disadvantage: pollution',
      observation: /Non-renewable energy: add one advantage; a disadvantage is present/,
    },
    {
      missing: 'non-renewable disadvantage',
      answer: 'Renewable:\n- advantage: low cost\n- disadvantage: weather dependent\nNon-renewable:\n- advantage: reliable',
      observation: /Non-renewable energy: an advantage is present; add one disadvantage/,
    },
  ];

  for (const { missing, answer, observation } of cases) {
    const result = feedback(questions[4], answer);
    assert.equal(result.title, 'Check each energy type separately', `${missing} should be missing`);
    assert.match(result.observations.join(' '), observation, `${missing} should be identified`);
  }
});

test('Q5 records a clue-only pass without treating it as proof of scientific correctness', () => {
  const intentionallyIncorrect = `Renewable:
- advantage: limited and runs out
- disadvantage: inexpensive and reliable
Non-renewable:
- advantage: weather dependent and intermittent
- disadvantage: naturally replenished and unlimited`;
  const result = feedback(questions[4], intentionallyIncorrect);
  assert.equal(result.title, 'You have covered all four parts');
  assert.match(result.confidenceNote, /wording clues only/);
});

test('feedback stays specific to the current question rather than a neighboring topic', () => {
  const renewableAnswer = 'Renewable sources are naturally replenished.';
  const nonRenewableAnswer = 'It is finite and takes millions of years to form.';
  const q1WithQ2Answer = feedback(questions[0], nonRenewableAnswer);
  const q2WithQ1Answer = feedback(questions[1], renewableAnswer);
  assert.equal(q1WithQ2Answer.title, 'Build the definition');
  assert.match(q1WithQ2Answer.observations[0], /renewable energy/);
  assert.equal(q2WithQ1Answer.title, 'Build the definition');
  assert.match(q2WithQ1Answer.observations[0], /non-renewable energy/);

  assert.equal(feedback(questions[2], 'Coal and oil.').title, 'Check the energy-source categories');
  assert.equal(feedback(questions[3], 'Sunlight and wind.').title, 'Check the energy-source categories');

  const q5Partial = feedback(questions[4], 'Renewable: advantage: low cost\nNon-renewable: disadvantage: emissions');
  assert.match(q5Partial.observations[0], /add one disadvantage/);
  assert.match(q5Partial.observations[1], /add one advantage/);

  const pollution = feedback(questions[4], 'Renewable: no pollution\nNon-renewable: pollution');
  assert.match(pollution.observations[0], /an advantage is present; add one disadvantage/);
  assert.match(pollution.observations[1], /add one advantage; a disadvantage is present/);
});

test('Q5 reports blank and whitespace-only answers', () => {
  for (const answer of ['', ' \n\t ']) {
    const result = feedback(questions[4], answer);
    assert.equal(result.title, 'Your answer is blank');
    assert.match(result.confidenceNote, /cannot check text that was not entered/);
  }
});
