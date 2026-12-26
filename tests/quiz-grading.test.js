const test = require('node:test');
const assert = require('node:assert/strict');

const {
  createQuizSchema,
  attemptSchema,
  sanitizeQuestionsForStudent,
  gradeQuiz,
} = require('../src/validation/quizScoring');

const sampleQuestions = [
  { _id: 'q1', prompt: 'Q1', options: ['A', 'B', 'C'], correct_option_index: 1 },
  { _id: 'q2', prompt: 'Q2', options: ['A', 'B', 'C'], correct_option_index: 2 },
  { _id: 'q3', prompt: 'Q3', options: ['A', 'B'], correct_option_index: 0 },
];

test('sanitizeQuestionsForStudent strips correct_option_index', () => {
  const safe = sanitizeQuestionsForStudent(sampleQuestions);
  assert.equal(safe.length, 3);
  for (const q of safe) {
    assert.equal('correct_option_index' in q, false);
    assert.ok(Array.isArray(q.options));
  }
});

test('gradeQuiz computes 100%, partial, and 0% scores accurately', () => {
  const perfect = gradeQuiz(sampleQuestions, { q1: 1, q2: 2, q3: 0 }, 60);
  assert.deepEqual(perfect, { correctCount: 3, total: 3, scorePct: 100, passed: true });

  const partialPass = gradeQuiz(sampleQuestions, { q1: 1, q2: 2, q3: 1 }, 60);
  assert.deepEqual(partialPass, { correctCount: 2, total: 3, scorePct: 67, passed: true });

  const partialFail = gradeQuiz(sampleQuestions, { q1: 1, q2: 0, q3: 1 }, 60);
  assert.deepEqual(partialFail, { correctCount: 1, total: 3, scorePct: 33, passed: false });

  const zero = gradeQuiz(sampleQuestions, {}, 60);
  assert.deepEqual(zero, { correctCount: 0, total: 3, scorePct: 0, passed: false });
});

test('gradeQuiz handles exact pass threshold boundary', () => {
  const twoQuestions = sampleQuestions.slice(0, 2);
  assert.equal(gradeQuiz(twoQuestions, { q1: 1, q2: 0 }, 50).passed, true);
  assert.equal(gradeQuiz(twoQuestions, { q1: 1, q2: 0 }, 51).passed, false);
});

test('createQuizSchema rejects empty questions and invalid pass score', () => {
  assert.throws(() => createQuizSchema.parse({ title: 'Valid', questions: [] }));
  assert.throws(() =>
    createQuizSchema.parse({
      title: 'Valid',
      pass_score_pct: 150,
      questions: [{ prompt: 'Test?', options: ['A', 'B'], correct_option_index: 0 }],
    })
  );
});

test('attemptSchema rejects negative option indexes', () => {
  assert.throws(() => attemptSchema.parse({ answers: { q1: -1 } }));
  const ok = attemptSchema.parse({ answers: { q1: '2' } });
  assert.equal(ok.answers.q1, 2);
});
