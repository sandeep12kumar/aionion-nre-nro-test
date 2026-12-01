import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import OnboardingShell from "../components/layout/OnboardingShell";
import PhaseTabs from "../components/layout/PhaseTabs";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import StepFooter from "../components/layout/StepFooter";
import { CheckCircleIcon } from "../components/ui/icons";
import { getAccountType, getBasePath, getHasAadhaar, clearApplication } from "../services/applicationState";
import { DEMO, clientLinkToken, clientPortalUrl, downloadApplicationPdf, signatureImage } from "../demo/demoData";
import { LiveNote, useSimulated } from "./ui";

function SchemeSelect({ onNext, onBack }) {
  const { scheme } = DEMO;
  return (
    <Card className="p-8">
      <p className="text-xs font-semibold tracking-wide text-pink-500">ACCOUNT OPENING CHARGES</p>
      <h2 className="mt-1 text-2xl font-bold text-slate-900">Client's scheme</h2>
      <p className="mt-1 text-sm text-slate-500">The client will pay for this scheme from the link you send them.</p>

      <form onSubmit={(e) => { e.preventDefault(); onNext(); }} className="mt-8 space-y-6">
        <div className="rounded-2xl border border-brand-blue bg-indigo-50/50 p-5 ring-1 ring-brand-blue">
          <p className="text-xs font-semibold tracking-wide text-pink-500">SCHEME</p>
          <p className="mt-1 text-base font-bold text-slate-900">{scheme.label}</p>
          <p className="mt-2 text-2xl font-bold text-brand-blue">
            ₹{scheme.baseAmount} <span className="text-sm font-medium text-slate-400">+ GST</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">{scheme.note}</p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm">
          <div className="flex justify-between py-1"><span className="text-slate-500">Base amount</span><span className="font-medium text-slate-800">₹{scheme.baseAmount.toFixed(2)}</span></div>
          <div className="flex justify-between py-1"><span className="text-slate-500">GST (18%)</span><span className="font-medium text-slate-800">₹{scheme.gstAmount.toFixed(2)}</span></div>
          <div className="mt-1 flex justify-between border-t border-slate-200 pt-2">
            <span className="font-semibold text-slate-800">Total payable by client</span>
            <span className="font-bold text-brand-blue">₹{scheme.totalAmount.toFixed(2)}</span>
          </div>
        </div>
        <StepFooter onBack={onBack} submitLabel="Continue" />
      </form>
    </Card>
  );
}

function ClientSignature({ onNext, onBack }) {
  return (
    <Card className="p-8">
      <p className="text-xs font-semibold tracking-wide text-pink-500">SIGNATURE REQUIRED</p>
      <h2 className="mt-1 text-2xl font-bold text-slate-900">Client signature</h2>
      <p className="mt-1 text-sm text-slate-500">
        {getHasAadhaar()
          ? "Collect the client's physical signature specimen here. They will also e-sign with Aadhaar after payment and live photo."
          : "The client doesn't have Aadhaar, so they can't e-sign. Collect their physical signature specimen here."}
      </p>

      <form onSubmit={(e) => { e.preventDefault(); onNext(); }} className="mt-8 space-y-5">
        <div className="rounded-xl border border-pink-200 bg-pink-50/50 p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <p className="mb-1 text-xs font-semibold tracking-wide text-pink-500">REQUIRED DOCUMENT</p>
              <p className="text-sm font-semibold text-slate-800">Physical signature specimen</p>
            </div>
            <Badge tone="green">Signature saved</Badge>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
            <img src={signatureImage} alt="Sample signature" className="mx-auto max-h-28" />
            <p className="mt-2 text-xs text-slate-500">{DEMO.signatureFile} · sample file</p>
          </div>
        </div>
        <StepFooter onBack={onBack} submitLabel="Continue" />
      </form>
    </Card>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-1.5 text-sm last:border-0">
      <span className="text-slate-400">{label}</span>
      <span className="text-right font-medium text-slate-800">{value || "—"}</span>
    </div>
  );
}

function SendClientLink({ onBack }) {
  const navigate = useNavigate();
  const accountType = getAccountType();
  const hasAadhaar = getHasAadhaar();
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [error, setError] = useState("");
  const [busy, run] = useSimulated();
  const link = `${clientPortalUrl()}/continue/${clientLinkToken(accountType, hasAadhaar)}`;

  const send = async () => {
    await run("send", 900);
    setSent(true);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  const preview = async () => {
    setError("");
    setPdfBusy(true);
    try {
      await downloadApplicationPdf({ accountType, hasAadhaar });
    } catch (err) {
      setError(err.message);
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <>
      <Card className="p-8">
        <p className="text-xs font-semibold tracking-wide text-pink-500">HAND OVER TO CLIENT</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Send link to client</h2>
        <p className="mt-1 text-sm text-slate-500">
          The client will open this link to review their details, pay, take a live photo{hasAadhaar ? ", e-sign with Aadhaar" : ""} and submit the application.
        </p>

        <div className="mt-8 space-y-5">
          <div className="rounded-xl border border-slate-100 p-4">
            <SummaryRow label="Client name" value={DEMO.personal.fullName} />
            <SummaryRow label="PAN" value={DEMO.identity.pan} />
            <SummaryRow label="Account type" value={accountType} />
            <SummaryRow label="Registered email" value={DEMO.client.email} />
            <SummaryRow label="Scheme" value={`${DEMO.scheme.label} · ₹${DEMO.scheme.totalAmount}`} />
            <div className="flex items-center justify-between py-1.5 text-sm">
              <span className="text-slate-400">Signing</span>
              <Badge tone="regime">{hasAadhaar ? "Aadhaar e-sign by client" : "Signature collected by RM"}</Badge>
            </div>
          </div>

          {sent ? (
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-5 text-center">
              <CheckCircleIcon className="mx-auto h-12 w-12 text-emerald-500" aria-hidden="true" />
              <p className="mt-3 text-base font-bold text-slate-900">Link generated</p>
              <p className="mt-1 text-sm text-slate-500">
                Test mode: no email is sent. Open the link below to continue as the client ({DEMO.client.email.toLowerCase()}).
              </p>
              <div className="mx-auto mt-4 flex max-w-xl flex-col gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 sm:flex-row sm:items-center">
                <span className="min-w-0 flex-1 break-all text-left text-xs text-slate-600">{link}</span>
                <div className="flex shrink-0 justify-center gap-3">
                  <button type="button" className="text-xs font-semibold text-brand-blue" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
                  <a className="text-xs font-semibold text-brand-blue" href={link} target="_blank" rel="noreferrer">Open ↗</a>
                </div>
              </div>
            </div>
          ) : (
            <>
              <LiveNote>the link is emailed to the client's registered email and is valid for 7 days. Here it's shown on screen instead.</LiveNote>
              <div className="flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <Button type="button" variant="outline" className="justify-center" onClick={onBack}>← Back</Button>
                <Button type="button" className="justify-center" onClick={send} disabled={Boolean(busy)}>
                  {busy ? "Please wait…" : "Generate & send link to client →"}
                </Button>
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
            <p className="text-xs text-slate-500">The application PDF as it will look once the client has paid, taken the live photo and signed (sample data).</p>
            <button type="button" className="text-sm font-semibold text-brand-blue disabled:opacity-50" onClick={preview} disabled={pdfBusy}>
              {pdfBusy ? "Generating PDF…" : "Preview application PDF"}
            </button>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
        </div>
      </Card>

      {sent && (
        <Card className="mt-6 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-slate-900">Done with this client?</p>
            <p className="mt-0.5 text-sm text-slate-500">Start onboarding the next client. In test mode this starts the same sample flow again.</p>
          </div>
          <Button className="shrink-0 justify-center" onClick={() => { clearApplication(); navigate("/ipv"); }}>
            Start a new application →
          </Button>
        </Card>
      )}
    </>
  );
}

const PHASES = ["scheme", "signature", "client-link"];

export default function SchemeLinkStep() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [phase, setPhase] = useState(() => Math.max(PHASES.indexOf(searchParams.get("phase")), 0));

  return (
    <OnboardingShell currentStepId="scheme_link">
      <PhaseTabs phases={["Scheme", "Client signature", "Client link"]} activeIndex={phase} />
      {phase === 0 && <SchemeSelect onNext={() => setPhase(1)} onBack={() => navigate(`${getBasePath()}/profile?phase=nominees`)} />}
      {phase === 1 && <ClientSignature onNext={() => setPhase(2)} onBack={() => setPhase(0)} />}
      {phase === 2 && <SendClientLink onBack={() => setPhase(1)} />}
    </OnboardingShell>
  );
}
