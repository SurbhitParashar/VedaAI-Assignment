import mongoose, { Schema } from "mongoose";

const questionConfigSchema = new Schema({
  type: { type: String, required: true },
  count: { type: Number, required: true },
  marks: { type: Number, required: true }
}, { _id: false });

const generatedQuestionSchema = new Schema({
  id: String,
  text: String,
  type: String,
  difficulty: String,
  marks: Number,
  answer: String,
  rubric: [String]
}, { _id: false });

const generatedSectionSchema = new Schema({
  id: String,
  title: String,
  instruction: String,
  questions: [generatedQuestionSchema]
}, { _id: false });

const assignmentSchema = new Schema({
  title: { type: String, required: true },
  subject: { type: String, required: true },
  className: { type: String, required: true },
  dueDate: { type: Date, required: true },
  timeAllowedMinutes: { type: Number, required: true },
  board: { type: String, required: true },
  schoolName: { type: String, required: true },
  questionConfigs: [questionConfigSchema],
  additionalInstructions: String,
  sourceText: String,
  sourceFileName: String,
  status: { type: String, default: "queued" },
  progress: { type: Number, default: 0 },
  jobId: String,
  cacheHit: { type: Boolean, default: false },
  generationProvider: { type: String, default: "mock" },
  errorMessage: String,
  paper: {
    assignmentId: String,
    title: String,
    schoolName: String,
    subject: String,
    className: String,
    timeAllowedMinutes: Number,
    maximumMarks: Number,
    sections: [generatedSectionSchema],
    blueprint: [new Schema({
      type: String,
      count: Number,
      marksEach: Number,
      totalMarks: Number
    }, { _id: false })],
    generatedAt: String
  }
}, { timestamps: true });

export const AssignmentModel = mongoose.model("Assignment", assignmentSchema);
