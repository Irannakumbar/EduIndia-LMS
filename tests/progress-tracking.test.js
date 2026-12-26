const test = require('node:test');
const assert = require('node:assert/strict');

const { computeProgress } = require('../src/validation/progressCalc');

test('computeProgress returns 0% safely for a course with no lessons', () => {
  const result = computeProgress('c1', [], []);
  assert.deepEqual(result, {
    course_id: 'c1',
    total_lessons: 0,
    completed_lessons: 0,
    percent: 0,
    completed_lesson_ids: [],
  });
});

test('computeProgress calculates 0%, 33%, 67%, and 100% accurately', () => {
  const lessons = ['l1', 'l2', 'l3'];
  assert.equal(computeProgress('c1', lessons, []).percent, 0);
  assert.equal(computeProgress('c1', lessons, ['l1']).percent, 33);
  assert.equal(computeProgress('c1', lessons, ['l1', 'l2']).percent, 67);
  assert.equal(computeProgress('c1', lessons, ['l1', 'l2', 'l3']).percent, 100);
});

test('computeProgress deduplicates repeated completion IDs and ignores unrelated lessons', () => {
  const result = computeProgress('c1', ['l1', 'l2'], ['l1', 'l1', 'other_course_lesson']);
  assert.equal(result.total_lessons, 2);
  assert.equal(result.completed_lessons, 1);
  assert.equal(result.percent, 50);
  assert.deepEqual(result.completed_lesson_ids, ['l1']);
});
