import mongoose from 'mongoose';

const { Schema } = mongoose;

const retryItemSchema = new Schema(
  {
    kind: { type: String, enum: ['dsa', 'aptitude'], default: 'dsa' },
    problemId: { type: Schema.Types.ObjectId, ref: 'Problem' },
    questionId: { type: Schema.Types.ObjectId, ref: 'AptitudeQuestion' },
    topic: { type: String },
    failedAt: { type: Date, required: true },
    nextRetryDate: { type: Date, required: true },
    stage: { type: Number, default: 0 },
    failCount: { type: Number, default: 1 },
  },
  { _id: true },
);

const badgeSchema = new Schema(
  {
    id: { type: String, required: true },
    earnedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, select: false },
    googleId: { type: String, unique: true, sparse: true },
    avatar: { type: String, default: '' },
    college: { type: String, default: '', trim: true, maxlength: 120 },
    bio: { type: String, default: '', trim: true, maxlength: 280 },
    role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
    isBanned: { type: Boolean, default: false },

    xp: { type: Number, default: 0, index: true },
    level: { type: Number, default: 1 },
    streak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    lastActiveDate: { type: String, default: null }, // YYYY-MM-DD in APP_TIMEZONE
    resilienceScore: { type: Number, default: 0 },

    badges: { type: [badgeSchema], default: [] },
    solvedProblems: [{ type: Schema.Types.ObjectId, ref: 'Problem' }],
    solvedAptitude: [{ type: Schema.Types.ObjectId, ref: 'AptitudeQuestion' }],
    retryQueue: { type: [retryItemSchema], default: [] },
    dailyChallengesSolved: { type: [String], default: [] },

    stats: {
      submissions: { type: Number, default: 0 },
      accepted: { type: Number, default: 0 },
      failedSubmissions: { type: Number, default: 0 },
      comebacks: { type: Number, default: 0 },
      problemsFailed: { type: Number, default: 0 },
      retriedProblems: { type: Number, default: 0 },
      aptitudeAttempts: { type: Number, default: 0 },
      aptitudeCorrect: { type: Number, default: 0 },
      aptitudeComebacks: { type: Number, default: 0 },
      testsTaken: { type: Number, default: 0 },
      stories: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

userSchema.index({ xp: -1, _id: 1 });

export const User = mongoose.models.User || mongoose.model('User', userSchema);
