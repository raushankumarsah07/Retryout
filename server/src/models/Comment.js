import mongoose from 'mongoose';
import { COMMENT_KINDS, LANGUAGE_IDS } from '../utils/constants.js';

const { Schema } = mongoose;

const commentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    problemId: { type: Schema.Types.ObjectId, ref: 'Problem', default: null },
    parentId: { type: Schema.Types.ObjectId, ref: 'Comment', default: null },
    rootId: { type: Schema.Types.ObjectId, ref: 'Comment', default: null },
    kind: { type: String, enum: COMMENT_KINDS, default: 'discussion' },
    title: { type: String, default: '', trim: true, maxlength: 140 },
    content: { type: String, required: true, maxlength: 8000 },
    tags: { type: [String], default: [] },
    code: { type: String, default: '', maxlength: 20000 },
    language: { type: String, enum: [...LANGUAGE_IDS, ''], default: '' },
    attempts: { type: Number, default: null }, // retry stories: attempts it took
    isRetryStory: { type: Boolean, default: false },
    // Retry stories: true when the attempt count matches the author's real solve history.
    verified: { type: Boolean, default: false },
    depth: { type: Number, default: 0 }, // 0 = top-level post, 1 = reply, 2 = reply to a reply...
    // Root posts: total replies in the thread. Replies: number of direct replies.
    replyCount: { type: Number, default: 0 },
    upvotes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    downvotes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    score: { type: Number, default: 0 },
    isEdited: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

commentSchema.index({ problemId: 1, kind: 1, parentId: 1, createdAt: -1 });
commentSchema.index({ kind: 1, parentId: 1, score: -1, createdAt: -1 });
commentSchema.index({ parentId: 1, createdAt: 1 });
commentSchema.index({ rootId: 1, createdAt: 1 });
commentSchema.index({ tags: 1 });
commentSchema.index({ userId: 1, createdAt: -1 });

export const Comment = mongoose.models.Comment || mongoose.model('Comment', commentSchema);
