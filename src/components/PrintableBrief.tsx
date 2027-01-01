"use client";

import { useEffect, useState } from "react";
import BriefReadyMark from "@/components/BriefReadyMark";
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
      className="printable-brief hidden bg-white text-[#14231C] print:block"
    >
      {/* Official Letterhead with Icon-Only BriefReadyMark */}
      <header className="flex items-start justify-between border-b-2 border-[#06422A] pb-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 shrink-0">
            <BriefReadyMark size={28} />
          </div>
          <div>
            <h1 className="text-[15.5px] font-bold leading-tight tracking-tight text-[#14231C]">
              Project Scope Brief
            </h1>
            <p className="mt-0.5 text-[7.8px] text-[#2B3B33]">
              Evidence-grounded scope summary prepared from the original client request
            </p>
          </div>
        </div>

        <table className="text-right text-[7.6px] leading-snug text-[#2B3B33]">
          <tbody>
            <tr>
              <td className="pr-2.5 font-medium text-[#4A5D54]">Reference</td>
              <td className="font-bold text-[#06422A]">{docRef}</td>
            </tr>
            <tr>
              <td className="pr-2.5 font-medium text-[#4A5D54]">Date</td>
              <td className="font-medium text-[#14231C]">{formattedDate}</td>
            </tr>
            <tr>
              <td className="pr-2.5 font-medium text-[#4A5D54]">Verification</td>
              <td className="font-medium text-[#14231C]">
                {analysis.mode === "LLM_VERIFIED"
                  ? "AI + Deterministic Verifier"
                  : "Rule-Only Fallback"}
              </td>
            </tr>
            <tr>
              <td className="pr-2.5 font-medium text-[#4A5D54]">Readiness</td>
              <td className="font-bold text-[#14231C]">
                {readiness.score}%{" "}
                <span
                  className={
                    readiness.level === "HIGH"
                      ? "text-[#0B5D3B]"
                      : readiness.level === "LOW"
                      ? "text-[#8A2C1B]"
                      : "text-[#6E4700]"
                  }
                >
                  ({readiness.level})
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </header>

      {/* Mint Summary Strip */}
      <section className="mt-2.5 rounded-lg bg-[#E1EFEB] px-3 py-2 text-[7.5px] text-[#14231C]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#BFE5C4] px-2 py-0.5 font-bold text-[#14231C]">
              Confirmed: {readiness.confirmedCount}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFD76A] px-2 py-0.5 font-bold text-[#14231C]">
              Unclear: {readiness.unclearCount}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFB4A0] px-2 py-0.5 font-bold text-[#14231C]">
              Missing (TBC): {readiness.missingCount}
            </span>
          </span>
          <span className="font-medium text-[#2B3B33]">
            Quotes verified: {validationSummary.verifiedQuotes} &nbsp;·&nbsp;
            Downgraded: {validationSummary.downgradedQuotes} &nbsp;·&nbsp;
            Rule flags: {validationSummary.vagueRulesFlagged} &nbsp;·&nbsp;
            Hedged demoted: {validationSummary.hedgedOrNegatedDemoted} &nbsp;·&nbsp;
            Contradictions: {validationSummary.contradictionsFound}
          </span>
        </div>
      </section>

      {/* Section 1: Project Brief Summary */}
      <section className="mt-3 break-inside-avoid">
        <h2 className="mb-1 border-b border-[#0B5D3B] pb-0.5 text-[8.4px] font-bold uppercase tracking-wider text-[#06422A]">
          1. Project Brief Summary
        </h2>
        <table className="w-full border-collapse text-[8px] leading-tight">
          <thead>
            <tr className="border-b border-[#D5E0DA] bg-[#E1EFEB] text-left text-[7.1px] uppercase tracking-wider text-[#14231C]">
              <th className="w-[27%] px-2 py-1 font-bold">Field</th>
              <th className="w-[55%] px-2 py-1 font-bold">Summary / Value</th>
              <th className="w-[18%] px-2 py-1 text-right font-bold">Status</th>
            </tr>
          </thead>
          <tbody>
            {analysis.briefFields.map((field) => (
              <tr key={field.id} className="border-b border-[#D5E0DA] align-top">
                <td className="px-2 py-[3.5px] font-semibold text-[#14231C]">
                  {field.label}
                </td>
                <td
                  className={`px-2 py-[3.5px] ${
                    field.source === "TBC"
                      ? "font-quote italic text-[#4A5D54]"
                      : "text-[#14231C]"
                  }`}
                >
                  {field.value}
                </td>
                <td className="px-2 py-[3.5px] text-right">
                  <span
                    className={`inline-block rounded-full px-1.5 py-[1px] text-[6.8px] font-bold uppercase tracking-wide text-[#14231C] ${
                      field.source === "CONFIRMED"
                        ? "bg-[#BFE5C4]"
                        : field.source === "USER_RESOLVED"
                        ? "bg-[#E1EFEB]"
                        : "bg-[#FFB4A0]"
                    }`}
                  >
                    {field.source === "CONFIRMED"
                      ? "Confirmed"
                      : field.source === "USER_RESOLVED"
                      ? "Resolved"
                      : "TBC"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Section 2: Confirmed Requirements & Verbatim Source Quotes */}
      <section className="mt-2.5">
        <h2 className="mb-1 border-b border-[#0B5D3B] pb-0.5 text-[8.2px] font-bold uppercase tracking-wider text-[#06422A]">
          2. Confirmed Requirements &amp; Source Evidence
        </h2>
        {confirmedItems.length === 0 ? (
          <p className="py-0.5 text-[7.8px] italic text-[#4A5D54]">
            No requirements are currently confirmed. Clarify open questions below before starting work.
          </p>
        ) : (
          <table className="w-full border-collapse text-[7.5px] leading-tight">
            <thead>
              <tr className="border-b border-[#D5E0DA] bg-[#E1EFEB] text-left text-[7px] uppercase tracking-wider text-[#14231C]">
                <th className="w-[26%] px-2 py-1 font-bold">Requirement</th>
                <th className="w-[38%] px-2 py-1 font-bold">Description</th>
                <th className="w-[36%] px-2 py-1 font-bold">Verbatim Quote</th>
              </tr>
            </thead>
            <tbody>
              {confirmedItems.map((item) => (
                <tr key={item.id} className="border-b border-[#D5E0DA] align-top">
                  <td className="px-2 py-[2.5px] font-semibold text-[#14231C]">
                    {item.title}
                  </td>
                  <td className="px-2 py-[2.5px] text-[#2B3B33]">{item.detail}</td>
                  <td className="px-2 py-[2.5px] font-quote italic text-[#0B5D3B]">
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
        <section className="mt-2.5">
          <h2 className="mb-1 border-b border-[#0B5D3B] pb-0.5 text-[8.2px] font-bold uppercase tracking-wider text-[#06422A]">
            3. Unclear Wording &amp; Flagged Risks
          </h2>
          <table className="w-full border-collapse text-[7.4px] leading-tight">
            <thead>
              <tr className="border-b border-[#D5E0DA] bg-[#E1EFEB] text-left text-[7px] uppercase tracking-wider text-[#14231C]">
                <th className="w-[26%] px-2 py-1 font-bold">Item</th>
                <th className="w-[44%] px-2 py-1 font-bold">Note / Scope Risk</th>
                <th className="w-[30%] px-2 py-1 font-bold">Quoted Phrase</th>
              </tr>
            </thead>
            <tbody>
              {unclearItems.map((item) => (
                <tr key={item.id} className="border-b border-[#D5E0DA] align-top">
                  <td className="px-2 py-[2.5px] font-semibold text-[#14231C]">
                    {item.title}
                  </td>
                  <td className="px-2 py-[2.5px] text-[#2B3B33]">{item.detail}</td>
                  <td className="px-2 py-[2.5px] font-quote italic text-[#6E4700]">
                    {item.exactQuote ? `“${item.exactQuote}”` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Sections 4 & 5: Deliverables & Out-of-Scope */}
      <div className="mt-3 grid grid-cols-2 gap-4 break-inside-avoid">
        <section>
          <h2 className="mb-1 border-b border-[#0B5D3B] pb-0.5 text-[8.4px] font-bold uppercase tracking-wider text-[#06422A]">
            4. Deliverables Checklist
          </h2>
          <ul className="space-y-1 pt-0.5 text-[7.8px] text-[#14231C]">
            {analysis.deliverables.map((d) => (
              <li key={d.id} className="flex items-start gap-1.5 leading-tight">
                <span
                  className={`mt-[1px] inline-flex h-2.5 w-2.5 shrink-0 items-center justify-center rounded-[2px] border ${
                    d.checked
                      ? "border-[#0B5D3B] bg-[#0B5D3B]"
                      : "border-[#6F8077] bg-white"
                  }`}
                >
                  {d.checked && (
                    <svg
                      viewBox="0 0 12 12"
                      className="h-2 w-2 text-white"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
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
          <h2 className="mb-1 border-b border-[#0B5D3B] pb-0.5 text-[8.4px] font-bold uppercase tracking-wider text-[#06422A]">
            5. Out-of-Scope Exclusions
          </h2>
          {analysis.exclusions.length === 0 ? (
            <p className="pt-0.5 text-[7.8px] italic text-[#4A5D54]">None listed.</p>
          ) : (
            <ul className="space-y-0.5 pt-0.5 text-[7.6px] leading-tight text-[#2B3B33]">
              {analysis.exclusions.map((ex, i) => (
                <li key={`${ex}-${i}`} className="flex items-start gap-1.5">
                  <span className="font-bold text-[#0B5D3B]">–</span>
                  <span>{ex}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Section 6: Open Questions */}
      {selectedQuestions.length > 0 && (
        <section className="mt-3 break-inside-avoid">
          <h2 className="mb-1 border-b border-[#0B5D3B] pb-0.5 text-[8.4px] font-bold uppercase tracking-wider text-[#06422A]">
            6. Open Questions for Client Confirmation
          </h2>
          <table className="w-full border-collapse text-[7.8px] leading-tight">
            <thead>
              <tr className="border-b border-[#D5E0DA] bg-[#E1EFEB] text-left text-[7.1px] uppercase tracking-wider text-[#14231C]">
                <th className="w-[5%] px-1.5 py-1 font-bold">#</th>
                <th className="w-[14%] px-1.5 py-1 font-bold">Priority</th>
                <th className="w-[20%] px-1.5 py-1 font-bold">Topic</th>
                <th className="w-[61%] px-1.5 py-1 font-bold">Question</th>
              </tr>
            </thead>
            <tbody>
              {selectedQuestions.map((q, idx) => (
                <tr key={q.id} className="border-b border-[#D5E0DA] align-top">
                  <td className="px-1.5 py-[3.5px] font-bold text-[#06422A]">
                    {idx + 1}
                  </td>
                  <td className="px-1.5 py-[3.5px]">
                    <span
                      className={`inline-block rounded-full px-1.5 py-[1px] text-[6.8px] font-bold uppercase text-[#14231C] ${
                        q.priority === "BLOCKER"
                          ? "bg-[#FFB4A0]"
                          : q.priority === "HIGH"
                          ? "bg-[#FFD76A]"
                          : "bg-[#E1EFEB]"
                      }`}
                    >
                      {q.priority}
                    </span>
                  </td>
                  <td className="px-1.5 py-[3.5px] font-semibold text-[#14231C]">
                    {q.topic}
                  </td>
                  <td className="px-1.5 py-[3.5px] text-[#2B3B33]">{q.question}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Section 7: Clarification Log */}
      {analysis.clarifications.length > 0 && (
        <section className="mt-3 break-inside-avoid">
          <h2 className="mb-1 border-b border-[#0B5D3B] pb-0.5 text-[8.4px] font-bold uppercase tracking-wider text-[#06422A]">
            7. Client Clarification Log
          </h2>
          <table className="w-full border-collapse text-[7.6px] leading-tight">
            <tbody>
              {analysis.clarifications.map((c) => (
                <tr key={c.id} className="border-b border-[#D5E0DA] align-top">
                  <td className="w-1/2 px-2 py-[3px] font-semibold text-[#14231C]">
                    {c.appliedSummary}
                  </td>
                  <td className="w-1/2 px-2 py-[3px] font-quote italic text-[#0B5D3B]">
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

      {/* Official Approval / Sign-off Block + Emerald Stamp + SHA-256 Digest */}
      <footer className="mt-auto break-inside-avoid pt-3">
        <div className="grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-5 text-[7.4px] text-[#2B3B33]">
          <div>
            <div className="mb-2 h-6 border-b border-[#0B5D3B]" />
            <div className="font-bold uppercase tracking-wider text-[#06422A]">
              Client Name &amp; Signature
            </div>
          </div>
          <div>
            <div className="mb-2 h-6 border-b border-[#0B5D3B]" />
            <div className="font-bold uppercase tracking-wider text-[#06422A]">
              Project Lead / Builder
            </div>
          </div>
          <div>
            <div className="mb-2 h-6 border-b border-[#0B5D3B]" />
            <div className="font-bold uppercase tracking-wider text-[#06422A]">
              Date Approved
            </div>
          </div>

          {/* Matching Deep Emerald Ink Stamp */}
          <div className="flex flex-col items-end pl-2">
            <svg
              viewBox="0 0 120 120"
              className="h-[74px] w-[74px] -rotate-6 select-none opacity-95"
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

              <circle cx="60" cy="60" r="56.5" fill="none" stroke="#06422A" strokeWidth="2.3" />
              <circle cx="60" cy="60" r="52.5" fill="#E1EFEB" fillOpacity="0.45" stroke="#0B5D3B" strokeWidth="0.9" />
              <circle cx="60" cy="60" r="35.5" fill="#FFFFFF" stroke="#06422A" strokeWidth="1.2" />

              <text
                fill="#06422A"
                fontSize="6.4"
                fontWeight="800"
                letterSpacing="1.0"
                fontFamily="Arial, Helvetica, sans-serif"
              >
                <textPath href="#br-stamp-top" startOffset="50%" textAnchor="middle">
                  BRIEFREADY · VERIFIED
                </textPath>
              </text>

              <text
                fill="#06422A"
                fontSize="6.6"
                fontWeight="800"
                letterSpacing="1.3"
                fontFamily="Arial, Helvetica, sans-serif"
              >
                <textPath href="#br-stamp-bottom" startOffset="50%" textAnchor="middle">
                  SCOPE DIGEST
                </textPath>
              </text>

              <text x="15" y="63" textAnchor="middle" fill="#0B5D3B" fontSize="6.5" fontWeight="800">
                ★
              </text>
              <text x="105" y="63" textAnchor="middle" fill="#0B5D3B" fontSize="6.5" fontWeight="800">
                ★
              </text>

              {/* Mini sorted state bar accent inside seal */}
              <rect x="44" y="37" width="32" height="3.2" rx="1.6" fill="#BFE5C4" />
              <text
                x="60"
                y="49"
                textAnchor="middle"
                fill="#06422A"
                fontSize="8.5"
                fontWeight="800"
                letterSpacing="1"
                fontFamily="Arial, Helvetica, sans-serif"
              >
                BR
              </text>
              <line x1="34" y1="53" x2="86" y2="53" stroke="#0B5D3B" strokeWidth="0.85" />
              <text
                x="35"
                y="62.5"
                fill="#2B3B33"
                fontSize="5"
                fontWeight="700"
                fontFamily="Arial, Helvetica, sans-serif"
              >
                SIGN:
              </text>
              <text
                x="53"
                y="62.5"
                fill="#06422A"
                fontSize="6.2"
                fontWeight="700"
                fontStyle="italic"
                fontFamily="Georgia, serif"
              >
                Verified
              </text>
              <line x1="51" y1="64.5" x2="85" y2="64.5" stroke="#0B5D3B" strokeWidth="0.75" />
              <text
                x="35"
                y="73.5"
                fill="#2B3B33"
                fontSize="5"
                fontWeight="700"
                fontFamily="Arial, Helvetica, sans-serif"
              >
                DATE:
              </text>
              <text
                x="53"
                y="73.5"
                fill="#06422A"
                fontSize="5.1"
                fontWeight="700"
                fontFamily="Arial, Helvetica, sans-serif"
              >
                {compactDate}
              </text>
              <line x1="51" y1="75.5" x2="85" y2="75.5" stroke="#0B5D3B" strokeWidth="0.75" />
            </svg>
          </div>
        </div>

        <div className="mt-2.5 border-t border-[#D5E0DA] pt-1.5 text-[6.8px] text-[#4A5D54]">
          {digest && (
            <p className="mb-0.5 font-mono text-[6.4px] text-[#2B3B33]">
              <strong className="font-sans font-bold uppercase tracking-wide text-[#06422A]">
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
