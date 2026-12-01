import { useState } from "react";
import { useNavigate } from "react-router-dom";
import OnboardingShell from "../components/layout/OnboardingShell";
import StepFooter from "../components/layout/StepFooter";
import Card from "../components/ui/Card";
import OtpDigitInputs from "../steps/02-email-verification/OtpDigitInputs";
import { getProgress, setProgress } from "../services/applicationState";
import { DEMO } from "../demo/demoData";
import { nextStepPath, prevStepPath } from "../steps/stepsConfig";
import { Simulated, useSimulated } from "./ui";

// One factor verification: a code is emailed to the address the RM entered
// and the client types it in. TEST MODE: no email -- the code is filled in.
export default function EmailVerificationStep() {
  const navigate = useNavigate();
  const [verified, setVerified] = useState(Boolean(getProgress().emailVerified));
  const [sent, setSent] = useState(false);
  const [busy, run] = useSimulated();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (verified) {
      navigate(nextStepPath("verify_email"));
      return;
    }
    if (!sent) {
      await run("send");
      setSent(true);
      return;
    }
    await run("verify", 600);
    setProgress({ emailVerified: true });
    setVerified(true);
    navigate(nextStepPath("verify_email"));
  };

  return (
    <OnboardingShell currentStepId="verify_email">
      <Card className="p-8">
        <p className="text-xs font-semibold tracking-wide text-pink-500">ONE FACTOR VERIFICATION</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Verify your email address</h2>
        <p className="mt-1 text-sm text-slate-500">
          We'll send a one-time code to the email your Relationship Manager entered. It's used for application updates
          and regulatory communication.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-700">Email address</p>
            <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800">{DEMO.client.email}</p>
            {!verified && <p className="mt-1.5 text-xs text-slate-400">Not your email? Contact your Relationship Manager to correct it before you continue.</p>}
          </div>

          {verified ? (
            <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">✓ Your email address is verified.</p>
          ) : (
            sent && (
              <div className="space-y-3">
                <p className="text-sm text-emerald-600">✓ Verification code sent to your email</p>
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Test mode: no email is sent — the code <strong>{DEMO.client.emailOtp}</strong> is filled in for you.
                </p>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Enter the 6-digit code *</label>
                  <div className="pointer-events-none">
                    <OtpDigitInputs value={DEMO.client.emailOtp} onChange={() => {}} />
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Code valid for 10:00</span>
                  <Simulated />
                </div>
              </div>
            )
          )}

          <StepFooter
            onBack={() => navigate(prevStepPath("verify_email"))}
            submitLabel={busy === "send" ? "Sending code…" : busy === "verify" ? "Verifying…" : verified ? "Continue" : sent ? "Verify & continue" : "Send code"}
            loading={Boolean(busy)}
          />
        </form>
      </Card>
    </OnboardingShell>
  );
}
