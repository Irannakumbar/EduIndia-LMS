const { z } = require('zod');

const createQuizSchema = z.object({
  title: z.string().trim().min(3, 'Quiz title must be at least 3 characters').max(200),
  pass_score_pct: z.coerce.number().int().min(1).max(100).optional().default(60),
  questions: z
    .array(
      z.object({
        prompt: z.string().trim().min(3, 'Question prompt must be at least 3 characters'),
        options: z.array(z.string().trim().min(1)).min(2).max(6),
        correct_option_index: z.coerce.number().int().min(0),
      })
    )
    .min(1, 'Quiz must include at least one question'),
});

const attemptSchema = z.object({
  answers: z.record(z.string(), z.coerce.number().int().min(0)),
});

function sanitizeQuestionsForStudent(questions) {
  return questions.map((row) => ({
    id: String(row._id ?? row.id),
    prompt: row.prompt,
    options: row.options,
  }));
}

function gradeQuiz(questions, answers, passScorePct) {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('Quiz has no questions');
  }
  let correctCount = 0;
  for (const q of questions) {
    const id = String(q._id ?? q.id);
    if (Object.prototype.hasOwnProperty.call(answers, id) && answers[id] === q.correct_option_index) {
      correctCount += 1;
    }
  }
  const total = questions.length;
  const scorePct = Math.round((correctCount / total) * 100);
  const passed = scorePct >= passScorePct;
  return { correctCount, total, scorePct, passed };
}

module.exports = {
  createQuizSchema,
  attemptSchema,
  sanitizeQuestionsForStudent,
  gradeQuiz,
};
