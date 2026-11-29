import mongoose from 'mongoose';

const { Schema } = mongoose;

const aptitudeAttemptSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    questionId: { type: Schema.Types.ObjectId, ref: 'AptitudeQuestion', required: true },
    topic: { type: String, required: true },
    answer: { type: String, default: '' },
    isCorrect: { type: Boolean, required: true },
    timeTaken: { type: Number, default: 0 }, // seconds
    mode: { type: String, enum: ['practice', 'test'], default: 'practice' },
    testId: { type: Schema.Types.ObjectId, ref: 'AptitudeTest', default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

aptitudeAttemptSchema.index({ userId: 1, questionId: 1, createdAt: -1 });
aptitudeAttemptSchema.index({ userId: 1, createdAt: -1 });

export const AptitudeAttempt = mongoose.models.AptitudeAttempt || mongoose.model('AptitudeAttempt', aptitudeAttemptSchema);
