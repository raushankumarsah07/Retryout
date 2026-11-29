import mongoose from 'mongoose';

const { Schema } = mongoose;

const testAnswerSchema = new Schema(
  {
    questionId: { type: Schema.Types.ObjectId, ref: 'AptitudeQuestion', required: true },
    answer: { type: String, default: '' },
    isCorrect: { type: Boolean, default: false },
    timeTaken: { type: Number, default: 0 },
  },
  { _id: false },
);

const aptitudeTestSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    questions: [{ type: Schema.Types.ObjectId, ref: 'AptitudeQuestion', required: true }],
    topics: { type: [String], default: [] },
    size: { type: Number, required: true },
    durationSec: { type: Number, required: true },
    startedAt: { type: Date, default: Date.now },
    endsAt: { type: Date, required: true },
    submittedAt: { type: Date, default: null },
    // abandoned: replaced by a newer test before it was submitted.
    status: { type: String, enum: ['in_progress', 'submitted', 'abandoned'], default: 'in_progress' },
    answers: { type: [testAnswerSchema], default: [] },
    correctCount: { type: Number, default: 0 },
    score: { type: Number, default: 0 }, // percentage 0-100
    timeUsedSec: { type: Number, default: 0 },
    perTopic: [{ _id: false, topic: String, total: Number, correct: Number }],
    xpEarned: { type: Number, default: 0 },
  },
  { timestamps: true },
);

aptitudeTestSchema.index({ userId: 1, createdAt: -1 });

export const AptitudeTest = mongoose.models.AptitudeTest || mongoose.model('AptitudeTest', aptitudeTestSchema);
