export default function AmbientAirBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[44rem] overflow-hidden [mask-image:linear-gradient(to_bottom,black_50%,transparent_100%)] print:hidden"
    >
      <div className="air-blob air-blob-1" />
      <div className="air-blob air-blob-2" />
      <div className="air-blob air-blob-3" />
    </div>
  );
}
