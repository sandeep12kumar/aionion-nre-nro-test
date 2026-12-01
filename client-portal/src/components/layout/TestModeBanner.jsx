// Shown on every page of the test build.
export default function TestModeBanner() {
  return (
    <div role="note" className="bg-amber-400 px-4 py-1.5 text-center text-xs font-semibold text-amber-950">
      TEST MODE · Sample data only — nothing is saved, and no emails, OTPs, payments or e-signs are sent. The video IPV call is live.
    </div>
  );
}
