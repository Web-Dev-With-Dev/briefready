export default function BriefReadyMark({
  size = 38,
  variant = "default",
  className = "",
}: {
  size?: number;
  variant?: "default" | "inverted";
  className?: string;
}) {
  const tileFill = variant === "inverted" ? "#FFFFFF" : "#06422A";
  const slipMain = variant === "inverted" ? "#06422A" : "#FFFFFF";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Rounded container tile */}
      <rect width="40" height="40" rx="11" fill={tileFill} />

      {/* Three sorted state bars (Confirmed, Unclear, Missing) */}
      <rect x="9" y="11" width="22" height="5" rx="2.5" fill="#BFE5C4" />
      <rect x="9" y="18.5" width="16" height="5" rx="2.5" fill="#FFD76A" />
      <rect x="9" y="26" width="10" height="5" rx="2.5" fill="#FFB4A0" />

      {/* Clean check mark dot on bottom right */}
      <circle cx="27.5" cy="27.5" r="4.5" fill={slipMain} />
      <path
        d="M25.7 27.6L27 28.9L29.5 26.2"
        stroke={tileFill}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
