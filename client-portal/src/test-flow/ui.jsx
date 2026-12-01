import { useCallback, useState } from "react";
import { sleep } from "../demo/demoData";

// A pill saying a third-party step was simulated.
export function Simulated({ children = "Simulated in test mode" }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
      ⚙ {children}
    </span>
  );
}

// A note explaining what the live app does at this point.
export function LiveNote({ children }) {
  return (
    <p className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
      <span className="font-semibold">In the live app: </span>
      {children}
    </p>
  );
}

// A short "please wait" for a simulated third-party call.
export function useSimulated() {
  const [busy, setBusy] = useState("");
  const run = useCallback(async (label, ms = 900) => {
    setBusy(label);
    await sleep(ms);
    setBusy("");
  }, []);
  return [busy, run];
}
