"use client";

import { useEffect, useState } from "react";
import type { BriefAnalysis } from "@/types/brief";

interface PrintableBriefProps {
  analysis: BriefAnalysis;
}

export default function PrintableBrief({ analysis }: PrintableBriefProps) {
  const [digest, setDigest] = useState<string>("");

  useEffect(() => {
    let active = true;
    async function computeDigest() {
      try {
        const canonical = JSON.stringify({
          originalText: analysis.originalText,
          confirmed: analysis.items
            .filter((i) => i.status === "CONFIRMED")
            .map((i) => ({ title: i.title, exactQuote: i.exactQuote })),
          briefFields: analysis.briefFields.map((f) => ({
            label: f.label,
            value: f.value,
            source: f.source,
          })),
          analyzedAt: analysis.analyzedAt,
        });
        const data = new TextEncoder().encode(canonical);
        const hashBuffer = await crypto.subtle.digest("SHA-256", data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hex = hashArray
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
        if (active) setDigest(hex);
      } catch {
        if (active) setDigest("");
      }
    }
    void computeDigest();
    return () => {
      active = false;
    };
  }, [analysis]);

  const confirmedItems = analysis.items.filter((item) => item.status === "CONFIRMED");
  const unclearItems = analysis.items.filter((item) => item.status === "UNCLEAR");
  const selectedQuestions = analysis.questions.filter((q) => q.selected);
  const { readiness, validationSummary } = analysis;

  const formattedDate = (() => {
    try {
      return new Date(analysis.analyzedAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
    } catch {
      return "";
    }
  })();

  const compactDate = (() => {
    try {
      return new Date(analysis.analyzedAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "";
    }
  })();

  const docRef = `BR-${analysis.analyzedAt.slice(2, 10).replace(/-/g, "")}`;

  return (
    <article
      aria-hidden="true"
      className="printable-brief hidden bg-white text-neutral-900 print:block"
    >
      {/* Official Letterhead */}
      <header className="flex items-start justify-between border-b border-neutral-900 pb-2.5">
        <div>
          <img
            src="/logo.png"
            alt="BriefReady"
            className="mb-1.5 h-6 w-auto object-contain"
          />
          <h1 className="text-[15px] font-bold tracking-tight text-neutral-950">
            Project Scope Brief
          </h1>
          <p className="mt-0.5 text-[7.8px] text-neutral-600">
            Evidence-grounded scope summary prepared from the original client request
          </p>
        </div>

        <table className="text-right text-[7.8px] leading-snug text-neutral-700">
          <tbody>
            <tr>
              <td className="pr-2.5 font-medium text-neutral-500">Reference</td>
              <td className="font-semibold text-neutral-900">{docRef}</td>
            </tr>
            <tr>
              <td className="pr-2.5 font-medium text-neutral-500">Date</td>
              <td className="text-neutral-900">{formattedDate}</td>
            </tr>
            <tr>
              <td className="pr-2.5 font-medium text-neutral-500">Verification</td>
              <td className="text-neutral-900">
                {analysis.mode === "LLM_VERIFIED"
                  ? "AI + Deterministic Verifier"
                  : "Rule-Only Fallback"}
              </td>
            </tr>
            <tr>
              <td className="pr-2.5 font-medium text-neutral-500">Readiness</td>
              <td className="font-semibold text-neutral-900">
                {readiness.score}%{" "}
                <span
                  className={
                    readiness.level === "HIGH"
                      ? "text-emerald-700"
                      : readiness.level === "LOW"
                      ? "text-red-700"
                      : "text-neutral-800"
                  }
                >
                  ({readiness.level})
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </header>

      {/* Summary Line */}
      <section className="mt-2 border-b border-neutral-300 pb-2 text-[7.6px] text-neutral-700">
        <div className="flex flex-wrap justify-between gap-2">
          <span>
            <strong className="text-emerald-700">Confirmed:</strong>{" "}
            <span className="font-semibold text-emerald-700">
              {readiness.confirmedCount}
            </span>
            <span className="mx-1.5 text-neutral-300">|</span>
            <strong className="text-neutral-900">Unclear:</strong>{" "}
            {readiness.unclearCount}
            <span className="mx-1.5 text-neutral-300">|</span>
            <strong className="text-red-700">Missing (TBC):</strong>{" "}
            <span className="font-semibold text-red-700">
              {readiness.missingCount}
            </span>
          </span>
          <span className="text-neutral-600">
            Quotes verified: {validationSummary.verifiedQuotes} &nbsp;·&nbsp;
            Downgraded: {validationSummary.downgradedQuotes} &nbsp;·&nbsp;
            Rule flags: {validationSummary.vagueRulesFlagged} &nbsp;·&nbsp;
            Hedged demoted: {validationSummary.hedgedOrNegatedDemoted} &nbsp;·&nbsp;
            Contradictions: {validationSummary.contradictionsFound}
          </span>
        </div>
      </section>

      {/* Section 1: Project Brief Summary */}
      <section className="mt-2.5 break-inside-avoid">
        <h2 className="mb-1 border-b border-neutral-800 pb-0.5 text-[8.5px] font-bold uppercase tracking-wider text-neutral-950">
          1. Project Brief Summary
        </h2>
        <table className="w-full border-collapse text-[8px] leading-tight">
          <thead>
            <tr className="border-b border-neutral-400 bg-neutral-100 text-left text-[7.3px] uppercase tracking-wider text-neutral-700">
              <th className="w-[27%] px-2 py-1 font-semibold">Field</th>
              <th className="w-[57%] px-2 py-1 font-semibold">Summary / Value</th>
              <th className="w-[16%] px-2 py-1 text-right font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {analysis.briefFields.map((field) => (
              <tr key={field.id} className="border-b border-neutral-200 align-top">
                <td className="px-2 py-[3px] font-semibold text-neutral-900">
                  {field.label}
                </td>
                <td
                  className={`px-2 py-[3px] ${
                    field.source === "TBC"
                      ? "italic text-neutral-500"
                      : "text-neutral-800"
                  }`}
                >
                  {field.value}
                </td>
                <td
                  className={`px-2 py-[3px] text-right text-[7.3px] font-semibold uppercase tracking-wide ${
                    field.source === "CONFIRMED"
                      ? "text-emerald-700"
                      : field.source === "USER_RESOLVED"
                      ? "text-neutral-800"
                      : "text-red-700"
                  }`}
                >
                  {field.source === "CONFIRMED"
                    ? "Confirmed"
                    : field.source === "USER_RESOLVED"
                    ? "Resolved"
                    : "To be confirmed"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Section 2: Confirmed Requirements & Verbatim Source Quotes */}
      <section className="mt-2.5 break-inside-avoid">
        <h2 className="mb-1 border-b border-neutral-800 pb-0.5 text-[8.5px] font-bold uppercase tracking-wider text-neutral-950">
          2. Confirmed Requirements &amp; Source Evidence
        </h2>
        {confirmedItems.length === 0 ? (
          <p className="py-1 text-[8px] italic text-neutral-500">
            No requirements are currently confirmed. Clarify open questions below before starting work.
          </p>
        ) : (
          <table className="w-full border-collapse text-[7.8px] leading-tight">
            <thead>
              <tr className="border-b border-neutral-400 bg-neutral-100 text-left text-[7.3px] uppercase tracking-wider text-neutral-700">
                <th className="w-[26%] px-2 py-1 font-semibold">Requirement</th>
                <th className="w-[38%] px-2 py-1 font-semibold">Description</th>
                <th className="w-[36%] px-2 py-1 font-semibold">Verbatim Quote</th>
              </tr>
            </thead>
            <tbody>
              {confirmedItems.map((item) => (
                <tr key={item.id} className="border-b border-neutral-200 align-top">
                  <td className="px-2 py-[3px] font-semibold text-neutral-900">
                    {item.title}
                  </td>
                  <td className="px-2 py-[3px] text-neutral-700">{item.detail}</td>
                  <td className="px-2 py-[3px] italic text-neutral-600">
                    {item.exactQuote ? `“${item.exactQuote}”` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Section 3: Unclear Wording & Flagged Scope Risks */}
      {unclearItems.length > 0 && (
        <section className="mt-2.5 break-inside-avoid">
          <h2 className="mb-1 border-b border-neutral-800 pb-0.5 text-[8.5px] font-bold uppercase tracking-wider text-neutral-950">
            3. Unclear Wording &amp; Flagged Risks
          </h2>
          <table className="w-full border-collapse text-[7.8px] leading-tight">
            <thead>
              <tr className="border-b border-neutral-400 bg-neutral-100 text-left text-[7.3px] uppercase tracking-wider text-neutral-700">
                <th className="w-[26%] px-2 py-1 font-semibold">Item</th>
                <th className="w-[44%] px-2 py-1 font-semibold">Note / Scope Risk</th>
                <th className="w-[30%] px-2 py-1 font-semibold">Quoted Phrase</th>
              </tr>
            </thead>
            <tbody>
              {unclearItems.map((item) => (
                <tr key={item.id} className="border-b border-neutral-200 align-top">
                  <td className="px-2 py-[3px] font-semibold text-neutral-900">
                    {item.title}
                  </td>
                  <td className="px-2 py-[3px] text-neutral-700">{item.detail}</td>
                  <td className="px-2 py-[3px] italic text-neutral-600">
                    {item.exactQuote ? `“${item.exactQuote}”` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Sections 4 & 5: Deliverables & Out-of-Scope */}
      <div className="mt-2.5 grid grid-cols-2 gap-4 break-inside-avoid">
        <section>
          <h2 className="mb-1 border-b border-neutral-800 pb-0.5 text-[8.5px] font-bold uppercase tracking-wider text-neutral-950">
            4. Deliverables Checklist
          </h2>
          <ul className="space-y-1 pt-0.5 text-[7.8px] text-neutral-800">
            {analysis.deliverables.map((d) => (
              <li key={d.id} className="flex items-start gap-1.5 leading-tight">
                <span className="mt-[1px] inline-flex h-2.5 w-2.5 shrink-0 items-center justify-center border border-neutral-700">
                  {d.checked && (
                    <svg
                      viewBox="0 0 12 12"
                      className="h-2 w-2 text-neutral-900"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M2 6.5L4.8 9.2L10 3" />
                    </svg>
                  )}
                </span>
                <span>{d.text}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-1 border-b border-neutral-800 pb-0.5 text-[8.5px] font-bold uppercase tracking-wider text-neutral-950">
            5. Out-of-Scope Exclusions
          </h2>
          {analysis.exclusions.length === 0 ? (
            <p className="pt-0.5 text-[7.8px] italic text-neutral-500">None listed.</p>
          ) : (
            <ul className="space-y-0.5 pt-0.5 text-[7.6px] leading-tight text-neutral-700">
              {analysis.exclusions.map((ex, i) => (
                <li key={`${ex}-${i}`} className="flex items-start gap-1">
                  <span className="text-neutral-500">–</span>
                  <span>{ex}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Section 6: Open Questions */}
      {selectedQuestions.length > 0 && (
        <section className="mt-2.5 break-inside-avoid">
          <h2 className="mb-1 border-b border-neutral-800 pb-0.5 text-[8.5px] font-bold uppercase tracking-wider text-neutral-950">
            6. Open Questions for Client Confirmation
          </h2>
          <table className="w-full border-collapse text-[7.8px] leading-tight">
            <thead>
              <tr className="border-b border-neutral-400 bg-neutral-100 text-left text-[7.3px] uppercase tracking-wider text-neutral-700">
                <th className="w-[5%] px-1.5 py-1 font-semibold">#</th>
                <th className="w-[13%] px-1.5 py-1 font-semibold">Priority</th>
                <th className="w-[20%] px-1.5 py-1 font-semibold">Topic</th>
                <th className="w-[62%] px-1.5 py-1 font-semibold">Question</th>
              </tr>
            </thead>
            <tbody>
              {selectedQuestions.map((q, idx) => (
                <tr key={q.id} className="border-b border-neutral-200 align-top">
                  <td className="px-1.5 py-[3px] font-semibold text-neutral-900">
                    {idx + 1}
                  </td>
                  <td
                    className={`px-1.5 py-[3px] text-[7.3px] font-semibold uppercase ${
                      q.priority === "BLOCKER" ? "text-red-700" : "text-neutral-700"
                    }`}
                  >
                    {q.priority}
                  </td>
                  <td className="px-1.5 py-[3px] font-semibold text-neutral-900">
                    {q.topic}
                  </td>
                  <td className="px-1.5 py-[3px] text-neutral-800">{q.question}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Section 7: Clarification Log */}
      {analysis.clarifications.length > 0 && (
        <section className="mt-2.5 break-inside-avoid">
          <h2 className="mb-1 border-b border-neutral-800 pb-0.5 text-[8.5px] font-bold uppercase tracking-wider text-neutral-950">
            7. Client Clarification Log
          </h2>
          <table className="w-full border-collapse text-[7.6px] leading-tight">
            <tbody>
              {analysis.clarifications.map((c) => (
                <tr key={c.id} className="border-b border-neutral-200 align-top">
                  <td className="w-1/2 px-2 py-[3px] font-semibold text-neutral-900">
                    {c.appliedSummary}
                  </td>
                  <td className="w-1/2 px-2 py-[3px] italic text-neutral-600">
                    {c.verifiedQuoteInReply
                      ? `“${c.verifiedQuoteInReply}”`
                      : "No verbatim quote verified — review manually."}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Official Approval / Sign-off Block + Stamp + SHA-256 Integrity Digest */}
      <footer className="mt-auto break-inside-avoid pt-4">
        <div className="grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-5 text-[7.4px] text-neutral-600">
          <div>
            <div className="mb-2 h-6 border-b border-neutral-500" />
            <div className="font-semibold uppercase tracking-wider text-neutral-900">
              Client Name &amp; Signature
            </div>
          </div>
          <div>
            <div className="mb-2 h-6 border-b border-neutral-500" />
            <div className="font-semibold uppercase tracking-wider text-neutral-900">
              Project Lead / Builder
            </div>
          </div>
          <div>
            <div className="mb-2 h-6 border-b border-neutral-500" />
            <div className="font-semibold uppercase tracking-wider text-neutral-900">
              Date Approved
            </div>
          </div>

          {/* Classic Round Blue Ink Corporate Rubber Stamp */}
          <div className="flex flex-col items-end pl-2">
            <svg
              viewBox="0 0 120 120"
              className="h-[74px] w-[74px] -rotate-6 select-none opacity-90"
              aria-hidden="true"
            >
              <defs>
                <path
                  id="br-stamp-top"
                  d="M 16,60 A 44,44 0 1,1 104,60"
                />
                <path
                  id="br-stamp-bottom"
                  d="M 13,60 A 47,47 0 0,0 107,60"
                />
              </defs>

              {/* Double outer ring + inner ring */}
              <circle cx="60" cy="60" r="56.5" fill="none" stroke="#1E3A8A" strokeWidth="2.3" />
              <circle cx="60" cy="60" r="52.5" fill="none" stroke="#1E3A8A" strokeWidth="0.9" />
              <circle cx="60" cy="60" r="35.5" fill="none" stroke="#1E3A8A" strokeWidth="1.2" />

              {/* Curved top arc text (fits cleanly inside arc with space before stars) */}
              <text
                fill="#1E3A8A"
                fontSize="6.4"
                fontWeight="800"
                letterSpacing="1.0"
                fontFamily="Arial, Helvetica, sans-serif"
              >
                <textPath href="#br-stamp-top" startOffset="50%" textAnchor="middle">
                  BRIEFREADY · VERIFIED
                </textPath>
              </text>

              {/* Curved bottom arc text (no extra stars touching letters) */}
              <text
                fill="#1E3A8A"
                fontSize="6.6"
                fontWeight="800"
                letterSpacing="1.3"
                fontFamily="Arial, Helvetica, sans-serif"
              >
                <textPath href="#br-stamp-bottom" startOffset="50%" textAnchor="middle">
                  SCOPE DIGEST
                </textPath>
              </text>

              {/* Left & right separator stars cleanly centered between arcs */}
              <text x="15" y="63" textAnchor="middle" fill="#1E3A8A" fontSize="6.5" fontWeight="800">
                ★
              </text>
              <text x="105" y="63" textAnchor="middle" fill="#1E3A8A" fontSize="6.5" fontWeight="800">
                ★
              </text>

              {/* Inner seal: compact BR + SIGN + short DATE fitting comfortably inside r=35.5 */}
              <text
                x="60"
                y="45"
                textAnchor="middle"
                fill="#1E3A8A"
                fontSize="8.5"
                fontWeight="800"
                letterSpacing="1"
                fontFamily="Arial, Helvetica, sans-serif"
              >
                BR
              </text>
              <line x1="34" y1="51" x2="86" y2="51" stroke="#1E3A8A" strokeWidth="0.85" />
              <text
                x="35"
                y="61"
                fill="#1E3A8A"
                fontSize="5"
                fontWeight="700"
                fontFamily="Arial, Helvetica, sans-serif"
              >
                SIGN:
              </text>
              <text
                x="53"
                y="61"
                fill="#1E3A8A"
                fontSize="6.2"
                fontWeight="700"
                fontStyle="italic"
                fontFamily="Georgia, serif"
              >
                Verified
              </text>
              <line x1="51" y1="63" x2="85" y2="63" stroke="#1E3A8A" strokeWidth="0.75" />
              <text
                x="35"
                y="72.5"
                fill="#1E3A8A"
                fontSize="5"
                fontWeight="700"
                fontFamily="Arial, Helvetica, sans-serif"
              >
                DATE:
              </text>
              <text
                x="53"
                y="72.5"
                fill="#1E3A8A"
                fontSize="5.1"
                fontWeight="700"
                fontFamily="Arial, Helvetica, sans-serif"
              >
                {compactDate}
              </text>
              <line x1="51" y1="74.5" x2="85" y2="74.5" stroke="#1E3A8A" strokeWidth="0.75" />
            </svg>
          </div>
        </div>

        <div className="mt-2.5 border-t border-neutral-200 pt-1.5 text-[6.8px] text-neutral-500">
          {digest && (
            <p className="mb-0.5 font-mono text-[6.4px] text-neutral-600">
              <strong className="font-sans font-semibold uppercase tracking-wide text-neutral-800">
                SHA-256 Document Integrity Digest:
              </strong>{" "}
              {digest}
            </p>
          )}
          <p>
            Prepared with BriefReady. Confirmed items are matched verbatim against the original
            client request; unresolved items remain marked <em>To be confirmed</em> until agreed
            in writing.
          </p>
        </div>
      </footer>
    </article>
  );
}
