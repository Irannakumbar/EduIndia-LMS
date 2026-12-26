function computeProgress(courseId, lessonIds, completedLessonIds) {
  const courseLessonSet = new Set(lessonIds.map(String));
  const uniqueCompleted = new Set();

  for (const id of completedLessonIds) {
    const key = String(id);
    if (courseLessonSet.has(key)) {
      uniqueCompleted.add(key);
    }
  }

  const total = courseLessonSet.size;
  const completedIds = Array.from(uniqueCompleted);
  const percent = total > 0 ? Math.round((completedIds.length / total) * 100) : 0;

  return {
    course_id: String(courseId),
    total_lessons: total,
    completed_lessons: completedIds.length,
    percent,
    completed_lesson_ids: completedIds,
  };
}

module.exports = { computeProgress };
