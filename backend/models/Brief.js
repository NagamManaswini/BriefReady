const mongoose = require('mongoose');

const confirmedItemSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    evidence: { type: String, required: true, trim: true },
    status: { type: String, enum: ['confirmed'], default: 'confirmed' },
  },
  { _id: false }
);

const unclearItemSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    evidence: { type: String, required: true, trim: true },
    reason: { type: String, required: true, trim: true },
    status: { type: String, enum: ['unclear'], default: 'unclear' },
  },
  { _id: false }
);

const missingItemSchema = new mongoose.Schema(
  {
    field: { type: String, required: true, trim: true },
    status: { type: String, enum: ['missing'], default: 'missing' },
    value: { type: String, default: 'To be confirmed', trim: true },
  },
  { _id: false }
);

const vagueTermSchema = new mongoose.Schema(
  {
    phrase: { type: String, required: true, trim: true },
    explanation: { type: String, required: true, trim: true },
    suggestion: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const deliverableSchema = new mongoose.Schema(
  {
    task: { type: String, required: true, trim: true },
    completed: { type: Boolean, default: false },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    priority: { type: String, enum: ['high', 'medium', 'low'], required: true },
    relatedField: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const projectBriefSchema = new mongoose.Schema(
  {
    projectTitle: { type: String, default: '', trim: true },
    overview: { type: String, default: '', trim: true },
    objectives: { type: [String], default: [] },
    targetUsers: { type: String, default: 'To be confirmed', trim: true },
    functionalRequirements: { type: [String], default: [] },
    nonFunctionalRequirements: { type: [String], default: [] },
    deliverables: { type: [String], default: [] },
    timeline: { type: String, default: 'To be confirmed', trim: true },
    dependencies: { type: [String], default: [] },
    acceptanceCriteria: { type: [String], default: [] },
  },
  { _id: false }
);

const briefSchema = new mongoose.Schema(
  {
    requestText: {
      type: String,
      required: [true, 'Original project request text is required.'],
      trim: true,
      maxlength: [10000, 'Project request text must not exceed 10,000 characters.'],
    },
    confirmed: {
      type: [confirmedItemSchema],
      default: [],
    },
    unclear: {
      type: [unclearItemSchema],
      default: [],
    },
    missing: {
      type: [missingItemSchema],
      default: [],
    },
    vagueTerms: {
      type: [vagueTermSchema],
      default: [],
    },
    projectBrief: {
      type: projectBriefSchema,
      default: () => ({}),
    },
    deliverables: {
      type: [deliverableSchema],
      default: [],
    },
    questions: {
      type: [questionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

briefSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Brief', briefSchema);
