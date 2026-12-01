import { useState } from "react";
import { useNavigate } from "react-router-dom";
import OnboardingShell from "../components/layout/OnboardingShell";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import OtpDigitInputs from "../steps/02-email-verification/OtpDigitInputs";
import { getBasePath, setProgress } from "../services/applicationState";
import { DEMO } from "../demo/demoData";
import { prevStepPath } from "../steps/stepsConfig";
import { LiveNote, Simulated, useSimulated } from "./ui";

const AADHAAR_OTP = "112233";

// Aadhaar e-sign (clients with Aadhaar). In the live app "Sign with Aadhaar"
// goes to Setu's page, where the client enters the OTP sent to their
// Aadhaar-linked mobile, and comes back here. TEST MODE: that page is
// simulated with the sample Aadhaar and a filled-in OTP; then the application
// is submitted.
export default function EsignStep() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState("consent"); // consent -> setu
  const [busy, run] = useSimulated();

  const openSetu = async () => {
    await run("prepare", 1200);
    setPhase("setu");
  };

  const sign = async () => {
    await run("sign", 1500);
    setProgress({ esigned: true });
    navigate(`${getBasePath()}/submit`, { replace: true });
  };

  return (
    <OnboardingShell currentStepId="esign">
      <Card className="p-8">
        <p className="text-xs font-semibold tracking-wide text-pink-500">AADHAAR E-SIGN</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Sign your application</h2>
        <p className="mt-1 text-sm text-slate-500">
          You'll be taken to our e-sign partner (Setu) to sign your account opening form with the OTP sent to your
          Aadhaar-linked mobile number, then brought back here.
        </p>

        <div className="mt-8 space-y-5">
          {phase === "consent" ? (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center">
              <label className="flex max-w-lg items-start gap-3 text-left text-sm text-slate-600">
                <input type="checkbox" className="mt-0.5" checked readOnly disabled />
                I consent to using my Aadhaar number and OTP to electronically sign this application, for the sole
                purpose of opening my account with Aionion Capital.
              </label>
              <Button type="button" onClick={openSetu} disabled={Boolean(busy)}>
                {busy === "prepare" ? "Preparing your document…" : "Sign with Aadhaar"}
              </Button>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900">Aadhaar e-sign</p>
                <Simulated>Setu e-sign page simulated</Simulated>
              </div>
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">Document</p>
                  <p className="font-medium text-slate-800">NRI account opening form · {DEMO.identity.pan}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Aadhaar number</p>
                  <p className="font-medium text-slate-800">{DEMO.identity.aadhaar.maskedNumber}</p>
                </div>
              </div>
              <p className="mt-4 text-xs text-emerald-700">✓ OTP sent to the mobile linked to Aadhaar (test mode: filled in)</p>
              <div className="pointer-events-none mt-2">
                <OtpDigitInputs value={AADHAAR_OTP} onChange={() => {}} />
              </div>
              <Button type="button" className="mt-5" onClick={sign} disabled={Boolean(busy)}>
                {busy === "sign" ? "Signing…" : "Verify OTP & sign"}
              </Button>
            </div>
          )}

          <LiveNote>Setu checks that the Aadhaar name matches the application, signs the PDF and returns it; the application is then submitted.</LiveNote>

          <div className="flex border-t border-slate-100 pt-6">
            <Button type="button" variant="outline" onClick={() => (phase === "setu" ? setPhase("consent") : navigate(prevStepPath("esign")))}>
              ← Back
            </Button>
          </div>
        </div>
      </Card>
    </OnboardingShell>
  );
}
