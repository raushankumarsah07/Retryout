import mongoose from 'mongoose';
import { LANGUAGE_IDS, VERDICTS } from '../utils/constants.js';

const { Schema } = mongoose;

const submissionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    problemId: { type: Schema.Types.ObjectId, ref: 'Problem', required: true },
    language: { type: String, enum: LANGUAGE_IDS, required: true },
    code: { type: String, required: true },
    verdict: { type: String, enum: VERDICTS, required: true },
    runtime: { type: Number, default: null }, // ms
    memory: { type: Number, default: null }, // KB
    attemptNumber: { type: Number, required: true },
    passedCount: { type: Number, default: 0 },
    totalCount: { type: Number, default: 0 },
    errorMessage: { type: String, default: '' },
    // Kept server side so the AI tutor can analyse a failure without leaking hidden tests.
    failedTest: {
      index: Number,
      isHidden: Boolean,
      label: String,
      input: String,
      expected: String,
      output: String,
      stdout: String,
    },
    xpEarned: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

submissionSchema.index({ userId: 1, problemId: 1, createdAt: -1 });
submissionSchema.index({ userId: 1, createdAt: -1 });
submissionSchema.index({ problemId: 1, verdict: 1 });

export const Submission = mongoose.models.Submission || mongoose.model('Submission', submissionSchema);
