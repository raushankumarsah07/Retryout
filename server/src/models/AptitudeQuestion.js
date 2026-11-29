import mongoose from 'mongoose';
import { APTITUDE_TOPICS, DIFFICULTIES } from '../utils/constants.js';

const { Schema } = mongoose;

const aptitudeQuestionSchema = new Schema(
  {
    question: { type: String, required: true },
    type: { type: String, enum: ['mcq', 'numeric'], default: 'mcq' },
    options: { type: [String], default: [] },
    correctAnswer: { type: String, required: true }, // option text for MCQ, number for numeric
    explanation: { type: String, required: true }, // step-by-step markdown
    shortcut: { type: String, default: '' },
    topic: { type: String, enum: APTITUDE_TOPICS, required: true, index: true },
    difficulty: { type: String, enum: DIFFICULTIES, required: true, index: true },
    timeLimit: { type: Number, default: 60 }, // seconds
    companyTags: { type: [String], default: [] },
    order: { type: Number, default: 0 },
    // Stable identity for seeded questions so `npm run seed` can update them in place.
    seedKey: { type: String, unique: true, sparse: true },
    stats: {
      attempts: { type: Number, default: 0 },
      correct: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

aptitudeQuestionSchema.index({ topic: 1, difficulty: 1, order: 1 });

export const AptitudeQuestion =
  mongoose.models.AptitudeQuestion || mongoose.model('AptitudeQuestion', aptitudeQuestionSchema);
