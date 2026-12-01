import { useCallback, useState } from "react";
import Input from "../components/ui/Input";
import { sleep } from "../demo/demoData";

// Read-only building blocks for the TEST MODE steps: the same look as the
// live form controls, with the sample values filled in and locked.

export function Field({ label, value, required = true, helperText, suffix, className = "" }) {
  return <Input label={label} required={required} value={value ?? ""} readOnly helperText={helperText} suffix={suffix} className={className} />;
}

// A pill saying a third-party check was simulated.
export function Simulated({ children = "Simulated in test mode" }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
      ⚙ {children}
    </span>
  );
}

// A note under a step explaining what the live app does here.
export function LiveNote({ children }) {
  return (
    <p className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
      <span className="font-semibold">In the live app: </span>
      {children}
    </p>
  );
}

// An "uploaded" document: the sample file, read-only.
export function SampleFileTile({ title, subtitle, fileName, required = true, children }) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m5 12 4 4L19 6" />
          </svg>
        </span>
        <div className="min-w-0 flex-1 break-words">
          <p className="text-sm font-semibold text-slate-800">
            {title}
            {required && <span className="ml-0.5 text-pink-500">*</span>}
          </p>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          <p className="break-all text-xs text-emerald-600">{fileName}</p>
        </div>
        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500">Sample file</span>
      </div>
      {children}
    </div>
  );
}

// Label/value grid of what the live app reads off a document (OCR).
export function DetailsGrid({ title = "Details read from the document", rows }) {
  return (
    <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs">
      <p className="mb-2 font-semibold uppercase tracking-wide text-slate-400">{title}</p>
      <dl className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
        {rows.filter(([, value]) => value).map(([label, value]) => (
          <div key={label} className="flex min-w-0 justify-between gap-2 border-b border-slate-100 pb-1 sm:block sm:border-0 sm:pb-0">
            <dt className="text-slate-400">{label}</dt>
            <dd className="break-words font-medium text-slate-800">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// Runs a short "please wait" for a simulated third-party call, so the tester
// sees the same in-progress state as the live app.
export function useSimulated() {
  const [busy, setBusy] = useState("");
  const run = useCallback(async (label, ms = 900) => {
    setBusy(label);
    await sleep(ms);
    setBusy("");
  }, []);
  return [busy, run];
}
