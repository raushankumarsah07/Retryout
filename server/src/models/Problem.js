import mongoose from 'mongoose';
import { DIFFICULTIES } from '../utils/constants.js';

const { Schema } = mongoose;

const PARAM_TYPES = ['int', 'long', 'bool', 'string', 'int[]', 'string[]', 'int[][]', 'ListNode', 'TreeNode'];
const COMPARE_MODES = ['exact', 'unordered', 'unordered-deep'];

const testCaseSchema = new Schema(
  {
    input: { type: String, required: true }, // one JSON value per line, in parameter order
    expected: { type: String, required: true }, // JSON value
    isHidden: { type: Boolean, default: true },
    label: { type: String, default: '' }, // e.g. "Edge case: single element"
  },
  { _id: true },
);

const exampleSchema = new Schema(
  {
    input: { type: String, required: true }, // display text, e.g. "scores = [1,2,3]"
    output: { type: String, required: true },
    explanation: { type: String, default: '' },
  },
  { _id: false },
);

const problemSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    type: { type: String, enum: ['dsa', 'aptitude'], default: 'dsa' },
    description: { type: String, required: true },
    difficulty: { type: String, enum: DIFFICULTIES, required: true, index: true },
    topic: { type: [String], index: true, default: [] },
    companyTags: { type: [String], index: true, default: [] },
    constraints: { type: String, default: '' },
    examples: { type: [exampleSchema], default: [] },
    testCases: { type: [testCaseSchema], default: [] },
    signature: {
      functionName: { type: String, required: true },
      params: [
        {
          _id: false,
          name: { type: String, required: true },
          type: { type: String, enum: PARAM_TYPES, required: true },
        },
      ],
      returnType: { type: String, enum: PARAM_TYPES, required: true },
    },
    // How program output is compared with the expected output.
    compareMode: { type: String, enum: COMPARE_MODES, default: 'exact' },
    starterCode: { type: Map, of: String, default: {} },
    hints: { type: [String], default: [] },
    solution: { type: String, default: '' }, // markdown editorial
    solutionCode: { type: Map, of: String, default: {} },
    timeLimit: { type: Number, default: 2 }, // seconds for C++; other languages get a multiplier
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
    stats: {
      submissions: { type: Number, default: 0 },
      accepted: { type: Number, default: 0 },
      solvers: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

problemSchema.index({ title: 'text' });
problemSchema.index({ order: 1 });

export { PARAM_TYPES, COMPARE_MODES };
export const Problem = mongoose.models.Problem || mongoose.model('Problem', problemSchema);
