const mongoose = require('mongoose');

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 255 },
    password_hash: { type: String, required: true },
    role: { type: String, enum: ['student', 'instructor', 'admin'], default: 'student' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

const courseSchema = new Schema(
  {
    instructor_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: '' },
    price_paise: { type: Number, default: 0, min: 0 },
    is_published: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

const lessonSchema = new Schema(
  {
    course_id: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    video_url: { type: String, default: null },
    video_duration_sec: { type: Number, default: 0, min: 0 },
    order_index: { type: Number, default: 1, min: 1 },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);
lessonSchema.index({ course_id: 1, order_index: 1 });

const enrollmentSchema = new Schema(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    course_id: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
  },
  { timestamps: { createdAt: 'enrolled_at', updatedAt: false } }
);
enrollmentSchema.index({ user_id: 1, course_id: 1 }, { unique: true });

const lessonProgressSchema = new Schema(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    lesson_id: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true },
  },
  { timestamps: { createdAt: 'completed_at', updatedAt: false } }
);
lessonProgressSchema.index({ user_id: 1, lesson_id: 1 }, { unique: true });

const quizSchema = new Schema(
  {
    course_id: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    pass_score_pct: { type: Number, default: 60, min: 1, max: 100 },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

const quizQuestionSchema = new Schema({
  quiz_id: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
  prompt: { type: String, required: true },
  options: { type: [String], required: true },
  correct_option_index: { type: Number, required: true, min: 0 },
});

const quizAttemptSchema = new Schema(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    quiz_id: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true },
    answers: { type: Schema.Types.Mixed, required: true },
    score_pct: { type: Number, required: true, min: 0, max: 100 },
    passed: { type: Boolean, required: true },
  },
  { timestamps: { createdAt: 'submitted_at', updatedAt: false } }
);
quizAttemptSchema.index({ user_id: 1, quiz_id: 1 });

const paymentSchema = new Schema(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    course_id: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    razorpay_order_id: { type: String, required: true, unique: true },
    razorpay_payment_id: { type: String, unique: true, sparse: true },
    razorpay_signature: { type: String, default: null },
    amount_paise: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: ['created', 'paid', 'failed'], default: 'created' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);
paymentSchema.index({ user_id: 1, course_id: 1 });

const certificateSchema = new Schema(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    course_id: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    verification_code: { type: String, required: true, unique: true },
    pdf_path: { type: String, required: true },
  },
  { timestamps: { createdAt: 'issued_at', updatedAt: false } }
);
certificateSchema.index({ user_id: 1, course_id: 1 }, { unique: true });

const forumThreadSchema = new Schema(
  {
    course_id: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    body: { type: String, required: true },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);
forumThreadSchema.index({ course_id: 1, created_at: -1 });

const forumReplySchema = new Schema(
  {
    thread_id: { type: Schema.Types.ObjectId, ref: 'Thread', required: true },
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);
forumReplySchema.index({ thread_id: 1, created_at: 1 });

module.exports = {
  User: mongoose.model('User', userSchema),
  Course: mongoose.model('Course', courseSchema),
  Lesson: mongoose.model('Lesson', lessonSchema),
  Enrollment: mongoose.model('Enrollment', enrollmentSchema),
  LessonProgress: mongoose.model('LessonProgress', lessonProgressSchema),
  Quiz: mongoose.model('Quiz', quizSchema),
  QuizQuestion: mongoose.model('QuizQuestion', quizQuestionSchema),
  QuizAttempt: mongoose.model('QuizAttempt', quizAttemptSchema),
  Payment: mongoose.model('Payment', paymentSchema),
  Certificate: mongoose.model('Certificate', certificateSchema),
  ForumThread: mongoose.model('Thread', forumThreadSchema),
  ForumReply: mongoose.model('Reply', forumReplySchema),
};
