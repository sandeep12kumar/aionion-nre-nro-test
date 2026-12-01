import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import OnboardingShell from "../components/layout/OnboardingShell";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import { CheckCircleIcon } from "../components/ui/icons";
import { clearSession, getAccountType, getHasAadhaar } from "../services/applicationState";
import { DEMO, downloadApplicationPdf, sleep } from "../demo/demoData";
import happyInvesting from "../assets/happy-investing.png";
import { LiveNote } from "./ui";

// End of the E-sign step: "Submitting…", then "Application submitted" with
// the client code, then the Happy Investing card. TEST MODE: nothing is
// submitted or emailed; the application PDF (filled from the sample data by
// the test Lambda) can be downloaded here, and there's no redirect to
// aionioncapital.com at the end.
export default function SubmitStep() {
  const navigate = useNavigate();
  const accountType = getAccountType();
  const hasAadhaar = getHasAadhaar();
  const [phase, setPhase] = useState("submitting"); // submitting -> submitted -> happy
  const [pdfBusy, setPdfBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    sleep(1500).then(() => !cancelled && setPhase("submitted"));
    return () => {
      cancelled = true;
    };
  }, []);

  const download = async () => {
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

  const startAgain = () => {
    clearSession();
    navigate("/", { replace: true });
  };

  if (phase === "happy") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 py-8">
        <img
          src={happyInvesting}
          alt="Happy Investing..! Congratulations! Your Demat Account Opening Process Has Been Completed Successfully. Your Demat Account will be activated within 2 working days. You will receive a confirmation notification once your account is active. Thank you for choosing us."
          className="w-full max-w-3xl"
        />
        <p className="mt-6 text-xs text-slate-400">In the live app the client is now taken to aionioncapital.com.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Button variant="outline" onClick={() => setPhase("submitted")}>← Back</Button>
          <Button onClick={startAgain}>Start the test again</Button>
        </div>
      </div>
    );
  }

  return (
    <OnboardingShell currentStepId="esign">
      <Card className="p-8 text-center">
        {phase === "submitting" ? (
          <>
            <h2 className="text-2xl font-bold text-slate-900">Submitting your application…</h2>
            <p className="mt-2 text-sm text-slate-500">This takes a few seconds. Please don't close this page.</p>
          </>
        ) : (
          <>
            <CheckCircleIcon className="mx-auto h-14 w-14 text-emerald-500" aria-hidden="true" />
            <h2 className="mt-4 text-2xl font-bold text-slate-900">Application submitted</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              Your NRI account opening application has been received by Aionion Capital and is now under review. Your
              client code and application PDF have been emailed to {DEMO.client.email.toLowerCase()}.
            </p>
            <div className="mx-auto mt-6 max-w-xs rounded-xl bg-[var(--regime-color)] p-4 text-white">
              <p className="text-xs font-semibold tracking-wide opacity-80">YOUR CLIENT CODE</p>
              <p className="mt-1 text-2xl font-bold tracking-wide">{DEMO.client.clientCode}</p>
            </div>

            <div className="mx-auto mt-6 max-w-md space-y-3 text-left">
              <LiveNote>
                the application PDF is generated{hasAadhaar ? " (Aadhaar e-signed by Setu)" : " with the RM-collected signature"}, a BO ID is
                assigned and the client is emailed. In test mode nothing is sent — download the sample PDF below.
              </LiveNote>
            </div>
            <div className="mt-5 flex flex-col items-center gap-3">
              <Button onClick={download} disabled={pdfBusy}>{pdfBusy ? "Generating PDF…" : "Download application PDF"}</Button>
              {error && <p className="text-sm text-red-500">{error}</p>}
              <button type="button" className="text-sm font-semibold text-slate-500 hover:text-slate-700" onClick={() => setPhase("happy")}>
                Continue →
              </button>
            </div>
          </>
        )}
      </Card>
    </OnboardingShell>
  );
}
