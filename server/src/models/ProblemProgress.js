import mongoose from 'mongoose';

const { Schema } = mongoose;

// Per-user, per-problem progress. Makes attempt counters, status filters and badges cheap.
const progressSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    problemId: { type: Schema.Types.ObjectId, ref: 'Problem', required: true },
    firstOpenedAt: { type: Date, default: Date.now },
    attempts: { type: Number, default: 0 }, // judged submissions
    runs: { type: Number, default: 0 }, // sample-test runs (not counted as attempts)
    failedAttempts: { type: Number, default: 0 },
    failsBeforeSolve: { type: Number, default: null },
    retriedAfterFail: { type: Boolean, default: false },
    effortXp: { type: Number, default: 0 },
    lastVerdict: { type: String, default: null },
    lastSubmittedAt: { type: Date, default: null },
    solvedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

progressSchema.index({ userId: 1, problemId: 1 }, { unique: true });
progressSchema.index({ userId: 1, solvedAt: 1 });

export const ProblemProgress = mongoose.models.ProblemProgress || mongoose.model('ProblemProgress', progressSchema);
