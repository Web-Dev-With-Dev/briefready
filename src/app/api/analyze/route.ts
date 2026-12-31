import { NextResponse } from "next/server";
import { AnalyzeRequestSchema } from "@/lib/schema";
import { analyzeWithLLM } from "@/lib/llm";
import { verifyAndAssembleAnalysis } from "@/lib/verifier";
import { buildFallbackAnalysis } from "@/lib/fallback";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message || "Invalid project request input.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const rawText = parsed.data.text;

  // If no key is configured, return deterministic rule-only analysis immediately
  if (!process.env.LLM_API_KEY?.trim()) {
    return NextResponse.json(
      buildFallbackAnalysis(
        rawText,
        "No LLM_API_KEY configured — showing deterministic Rule-Only Fallback analysis."
      )
    );
  }

  try {
    const rawLLM = await analyzeWithLLM(rawText);
    const verified = verifyAndAssembleAnalysis(rawText, rawLLM, "LLM_VERIFIED");
    return NextResponse.json(verified);
  } catch (err) {
    const reason =
      err instanceof Error
        ? `Live LLM unavailable (${err.message}). Switched safely to Rule-Only Fallback Mode.`
        : "Live LLM unavailable. Switched safely to Rule-Only Fallback Mode.";
    return NextResponse.json(buildFallbackAnalysis(rawText, reason));
  }
}
