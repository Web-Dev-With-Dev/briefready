export type ItemStatus = "CONFIRMED" | "UNCLEAR" | "MISSING";

export type ItemCategory =
  | "DELIVERABLE"
  | "FEATURE"
  | "CONSTRAINT"
  | "TIMELINE"
  | "RESPONSIBILITY"
  | "DESIGN"
  | "BUDGET"
  | "DONE_CRITERIA";

export type VerificationState =
  | "VERIFIED"
  | "DOWNGRADED_UNVERIFIED"
  | "LEXICON_RULE"
  | "HEDGED_DEMOTED"
  | "CONTRADICTION_FLAG"
  | "NOT_APPLICABLE"
  | "USER_RESOLVED";

export type QuestionPriority = "BLOCKER" | "HIGH" | "MEDIUM";

export type MessageTone = "FRIENDLY" | "FORMAL";

export interface RequirementItem {
  id: string;
  category: ItemCategory;
  title: string;
  detail: string;
  status: ItemStatus;
  exactQuote: string | null;
  startIndex: number | null;
  endIndex: number | null;
  verification: VerificationState;
  linkedQuestionId?: string | null;
  userEdited?: boolean;
}

export interface ClientQuestion {
  id: string;
  priority: QuestionPriority;
  topic: string;
  question: string;
  reason: string;
  selected: boolean;
  linkedItemIds: string[];
}

export interface BriefField {
  id: string;
  label: string;
  value: string;
  source: "CONFIRMED" | "TBC" | "USER_RESOLVED";
  sourceItemIds: string[];
}

export interface DeliverableItem {
  id: string;
  text: string;
  checked: boolean;
  source: "CONFIRMED" | "TBC" | "USER_RESOLVED";
}

export interface ScopeReadiness {
  score: number;
  level: "LOW" | "MEDIUM" | "HIGH";
  summary: string;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
}

export interface ValidationSummary {
  verifiedQuotes: number;
  downgradedQuotes: number;
  vagueRulesFlagged: number;
  hedgedOrNegatedDemoted: number;
  contradictionsFound: number;
}

export interface ClarificationEntry {
  id: string;
  questionId: string;
  replyText: string;
  verifiedQuoteInReply: string | null;
  appliedSummary: string;
  createdAt: string;
}

export interface BriefAnalysis {
  originalText: string;
  mode: "LLM_VERIFIED" | "FALLBACK_RULES";
  notice?: string;
  items: RequirementItem[];
  questions: ClientQuestion[];
  briefFields: BriefField[];
  deliverables: DeliverableItem[];
  exclusions: string[];
  readiness: ScopeReadiness;
  validationSummary: ValidationSummary;
  clarifications: ClarificationEntry[];
  analyzedAt: string;
}

export interface SampleRequest {
  id: string;
  label: string;
  channel: string;
  text: string;
}

export interface AnalyzeRequestBody {
  text: string;
}

export interface ClarifyRequestBody {
  questionId: string;
  questionText: string;
  replyText: string;
  originalText: string;
}

export interface ClarifyResponseBody {
  verifiedQuoteInReply: string | null;
  resolvedValue: string;
  confidence: "CONFIRMED" | "UNCLEAR";
  note: string;
  mode: "LLM_VERIFIED" | "FALLBACK_RULES";
}
