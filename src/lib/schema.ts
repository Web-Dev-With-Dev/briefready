import { z } from "zod";

export const ItemStatusSchema = z.enum(["CONFIRMED", "UNCLEAR", "MISSING"]);

export const ItemCategorySchema = z.enum([
  "DELIVERABLE",
  "FEATURE",
  "CONSTRAINT",
  "TIMELINE",
  "RESPONSIBILITY",
  "DESIGN",
  "BUDGET",
  "DONE_CRITERIA",
]);

export const QuestionPrioritySchema = z.enum(["BLOCKER", "HIGH", "MEDIUM"]);

export const AnalyzeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(10, "Please paste at least 10 characters of a project request.")
    .max(5000, "Please keep the pasted request under 5,000 characters."),
});

export const ClarifyRequestSchema = z.object({
  questionId: z.string().min(1),
  questionText: z.string().min(1).max(1000),
  replyText: z
    .string()
    .trim()
    .min(3, "Please paste at least 3 characters of the client's reply.")
    .max(2000, "Please keep the client reply under 2,000 characters."),
  originalText: z.string().min(1).max(5000),
});

export const RawLLMItemSchema = z.object({
  category: ItemCategorySchema.catch("CONSTRAINT"),
  title: z.string().min(1).max(140),
  detail: z.string().min(1).max(500),
  status: ItemStatusSchema,
  exactQuote: z.string().nullable().default(null),
});

export const RawLLMQuestionSchema = z.object({
  priority: QuestionPrioritySchema,
  topic: z.string().min(1).max(80),
  question: z.string().min(1).max(320),
  reason: z.string().min(1).max(260),
});

export const RawLLMAnalysisSchema = z.object({
  items: z.array(RawLLMItemSchema).min(1).max(25),
  questions: z.array(RawLLMQuestionSchema).max(12).default([]),
  exclusions: z.array(z.string().min(1).max(180)).max(10).default([]),
});

export const RawLLMClarifySchema = z.object({
  exactQuoteInReply: z.string().nullable().default(null),
  resolvedValue: z.string().min(1).max(300),
  confidence: z.enum(["CONFIRMED", "UNCLEAR"]),
  note: z.string().min(1).max(300),
});

export type RawLLMAnalysis = z.infer<typeof RawLLMAnalysisSchema>;
export type RawLLMClarify = z.infer<typeof RawLLMClarifySchema>;
