import { z } from 'zod';
import { AptitudeQuestion } from '../models/AptitudeQuestion.js';
import { Problem, PARAM_TYPES, COMPARE_MODES } from '../models/Problem.js';
import { acceptanceRate } from './problem.controller.js';
import { APTITUDE_TOPICS, COMPANIES, DIFFICULTIES, DSA_TOPICS, LANGUAGE_IDS } from '../utils/constants.js';
import { notFound } from '../utils/httpError.js';

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9-]{1,100}$/, 'Slug can use lowercase letters, numbers and hyphens.');

const starterSchema = z
  .object({
    cpp: z.string().max(20000).optional(),
    java: z.string().max(20000).optional(),
    python: z.string().max(20000).optional(),
    javascript: z.string().max(20000).optional(),
  })
  .strict();

export const problemBodySchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    slug: slugSchema,
    description: z.string().trim().min(10).max(20000),
    difficulty: z.enum(DIFFICULTIES),
    topic: z.array(z.enum(DSA_TOPICS)).min(1).max(4),
    companyTags: z.array(z.enum(COMPANIES)).max(8).default([]),
    constraints: z.string().max(4000).default(''),
    examples: z
      .array(
        z.object({
          input: z.string().max(2000),
          output: z.string().max(2000),
          explanation: z.string().max(2000).default(''),
        }),
      )
      .max(6)
      .default([]),
    testCases: z
      .array(
        z.object({
          input: z.string().min(1).max(20000),
          expected: z.string().min(1).max(20000),
          isHidden: z.boolean().default(true),
          label: z.string().max(80).default(''),
        }),
      )
      .min(1)
      .max(40),
    signature: z.object({
      functionName: z.string().trim().regex(/^[A-Za-z_][A-Za-z0-9_]*$/, 'Function name must be a valid identifier.'),
      params: z
        .array(
          z.object({
            name: z.string().trim().regex(/^[A-Za-z_][A-Za-z0-9_]*$/),
            type: z.enum(PARAM_TYPES),
          }),
        )
        .max(6),
      returnType: z.enum(PARAM_TYPES),
    }),
    compareMode: z.enum(COMPARE_MODES).default('exact'),
    starterCode: starterSchema.default({}),
    hints: z.array(z.string().trim().min(1).max(500)).max(5).default([]),
    solution: z.string().max(20000).default(''),
    timeLimit: z.coerce.number().min(1).max(15).default(2),
    order: z.coerce.number().int().min(0).max(100000).default(0),
    isPublished: z.boolean().default(true),
  })
  .strict();

export const aptitudeBodySchema = z
  .object({
    question: z.string().trim().min(8).max(2000),
    type: z.enum(['mcq', 'numeric']).default('mcq'),
    options: z.array(z.string().trim().min(1).max(300)).max(6).default([]),
    correctAnswer: z.string().trim().min(1).max(300),
    explanation: z.string().trim().min(8).max(8000),
    shortcut: z.string().max(500).default(''),
    topic: z.enum(APTITUDE_TOPICS),
    difficulty: z.enum(DIFFICULTIES),
    timeLimit: z.coerce.number().int().min(15).max(300).default(60),
    companyTags: z.array(z.enum(COMPANIES)).max(8).default([]),
    order: z.coerce.number().int().min(0).max(100000).default(0),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.type === 'mcq' && value.options.length < 2) {
      ctx.addIssue({ code: 'custom', path: ['options'], message: 'Multiple choice needs at least two options.' });
    }
    if (value.type === 'mcq' && !value.options.includes(value.correctAnswer)) {
      ctx.addIssue({ code: 'custom', path: ['correctAnswer'], message: 'The correct answer must be one of the options.' });
    }
  });

function cleanStarter(starter = {}) {
  return Object.fromEntries(LANGUAGE_IDS.map((id) => [id, starter[id] || '']).filter(([, code]) => code.trim()));
}

function serializeProblemAdmin(problem) {
  const plain = typeof problem.toObject === 'function' ? problem.toObject() : problem;
  return {
    id: String(plain._id),
    title: plain.title,
    slug: plain.slug,
    description: plain.description,
    difficulty: plain.difficulty,
    topic: plain.topic || [],
    companyTags: plain.companyTags || [],
    constraints: plain.constraints || '',
    examples: plain.examples || [],
    testCases: (plain.testCases || []).map((test) => ({
      id: test._id ? String(test._id) : undefined,
      input: test.input,
      expected: test.expected,
      isHidden: Boolean(test.isHidden),
      label: test.label || '',
    })),
    signature: plain.signature,
    compareMode: plain.compareMode,
    starterCode: Object.fromEntries(plain.starterCode instanceof Map ? plain.starterCode : Object.entries(plain.starterCode || {})),
    hints: plain.hints || [],
    solution: plain.solution || '',
    timeLimit: plain.timeLimit,
    order: plain.order || 0,
    isPublished: plain.isPublished,
    acceptance: acceptanceRate(plain.stats),
    updatedAt: plain.updatedAt,
  };
}

function serializeQuestionAdmin(question) {
  return {
    id: String(question._id),
    question: question.question,
    type: question.type,
    options: question.options || [],
    correctAnswer: question.correctAnswer,
    explanation: question.explanation,
    shortcut: question.shortcut || '',
    topic: question.topic,
    difficulty: question.difficulty,
    timeLimit: question.timeLimit,
    companyTags: question.companyTags || [],
    order: question.order || 0,
    attempts: question.stats?.attempts || 0,
    correct: question.stats?.correct || 0,
  };
}

export async function listAdminProblems(req, res) {
  const problems = await Problem.find({ type: 'dsa' }).sort({ order: 1, title: 1 }).select('title slug difficulty topic isPublished order stats').lean();
  res.json({
    items: problems.map((problem) => ({
      id: String(problem._id),
      title: problem.title,
      slug: problem.slug,
      difficulty: problem.difficulty,
      topic: problem.topic || [],
      isPublished: problem.isPublished,
      order: problem.order || 0,
      acceptance: acceptanceRate(problem.stats),
    })),
  });
}

export async function getAdminProblem(req, res) {
  const problem = await Problem.findById(req.params.id);
  if (!problem || problem.type !== 'dsa') throw notFound('Problem not found.');
  res.json({ problem: serializeProblemAdmin(problem) });
}

export async function createProblem(req, res) {
  const body = req.valid.body;
  const problem = await Problem.create({ ...body, type: 'dsa', starterCode: cleanStarter(body.starterCode) });
  res.status(201).json({ problem: serializeProblemAdmin(problem) });
}

export async function updateProblem(req, res) {
  const problem = await Problem.findById(req.params.id);
  if (!problem || problem.type !== 'dsa') throw notFound('Problem not found.');
  const body = req.valid.body;
  Object.assign(problem, { ...body, starterCode: cleanStarter(body.starterCode) });
  await problem.save();
  res.json({ problem: serializeProblemAdmin(problem) });
}

export async function deleteProblem(req, res) {
  const problem = await Problem.findOneAndDelete({ _id: req.params.id, type: 'dsa' });
  if (!problem) throw notFound('Problem not found.');
  res.json({ ok: true });
}

export async function listAdminQuestions(req, res) {
  const questions = await AptitudeQuestion.find({}).sort({ topic: 1, order: 1 }).select('question topic difficulty type order stats').lean();
  res.json({
    items: questions.map((question) => ({
      id: String(question._id),
      question: question.question,
      topic: question.topic,
      difficulty: question.difficulty,
      type: question.type,
      order: question.order || 0,
      attempts: question.stats?.attempts || 0,
    })),
  });
}

export async function getAdminQuestion(req, res) {
  const question = await AptitudeQuestion.findById(req.params.id).lean();
  if (!question) throw notFound('Question not found.');
  res.json({ question: serializeQuestionAdmin(question) });
}

export async function createQuestion(req, res) {
  const question = await AptitudeQuestion.create(req.valid.body);
  res.status(201).json({ question: serializeQuestionAdmin(question) });
}

export async function updateQuestion(req, res) {
  const question = await AptitudeQuestion.findById(req.params.id);
  if (!question) throw notFound('Question not found.');
  Object.assign(question, req.valid.body);
  await question.save();
  res.json({ question: serializeQuestionAdmin(question) });
}

export async function deleteQuestion(req, res) {
  const question = await AptitudeQuestion.findByIdAndDelete(req.params.id);
  if (!question) throw notFound('Question not found.');
  res.json({ ok: true });
}
