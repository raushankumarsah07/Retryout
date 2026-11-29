import mongoose from 'mongoose';

const { Schema } = mongoose;

// One document per user per day: powers the heatmap, streaks and the weekly leaderboard.
const activitySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD in APP_TIMEZONE
    count: { type: Number, default: 0 },
    xp: { type: Number, default: 0 },
  },
  { timestamps: false },
);

activitySchema.index({ userId: 1, date: 1 }, { unique: true });
activitySchema.index({ date: 1 });

export const Activity = mongoose.models.Activity || mongoose.model('Activity', activitySchema);
