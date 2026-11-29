import mongoose from 'mongoose';
import { LANGUAGE_IDS } from '../utils/constants.js';

const { Schema } = mongoose;

// Auto-saved editor code per user + problem + language.
const draftSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    problemId: { type: Schema.Types.ObjectId, ref: 'Problem', required: true },
    language: { type: String, enum: LANGUAGE_IDS, required: true },
    code: { type: String, default: '', maxlength: 65536 },
  },
  { timestamps: true },
);

draftSchema.index({ userId: 1, problemId: 1, language: 1 }, { unique: true });

export const Draft = mongoose.models.Draft || mongoose.model('Draft', draftSchema);
