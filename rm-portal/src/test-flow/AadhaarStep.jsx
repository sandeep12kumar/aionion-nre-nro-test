import { useState } from "react";
import { useNavigate } from "react-router-dom";
import OnboardingShell from "../components/layout/OnboardingShell";
import Card from "../components/ui/Card";
import Select from "../components/ui/Select";
import StepFooter from "../components/layout/StepFooter";
import { getHasAadhaar, setHasAadhaar, getBasePath } from "../services/applicationState";

// The answer decides how the client signs:
//   Yes -> DigiLocker on the Identity step, Aadhaar e-sign in client-portal
//   No  -> the signature the RM collects is the only signature
// TEST MODE: "Yes" is pre-selected; "No" shows the other branch.
export default function AadhaarStep() {
  const navigate = useNavigate();
  const saved = getHasAadhaar();
  const [answer, setAnswer] = useState(saved === false ? "No" : "Yes");

  const handleSubmit = (e) => {
    e.preventDefault();
    setHasAadhaar(answer === "Yes");
    navigate(`${getBasePath()}/identity`);
  };

  return (
    <OnboardingShell currentStepId="aadhaar">
      <Card className="p-8">
        <div>
          <p className="text-xs font-semibold tracking-wide text-pink-500">SIGNING METHOD</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Aadhaar check</h2>
          <p className="mt-1 text-sm text-slate-500">This decides how the client signs the application at the end.</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <Select
            label="Do you have Aadhaar card?"
            required
            options={["Yes", "No"]}
            value={answer}
            onChange={(e) => setAnswer(e.target.value || "Yes")}
            className="max-w-sm"
          />

          <p className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            {answer === "Yes"
              ? "You'll collect the client's signature at the last step, and the client will also sign using Aadhaar e-sign on their side, after payment and live photo."
              : "You'll collect the client's signature and upload at the last step, before sending the client link."}
          </p>
          <p className="text-xs text-slate-400">Test mode: "Yes" is selected by default. Choose "No" to walk through the no-Aadhaar branch.</p>

          <StepFooter onBack={() => navigate("/account-type")} submitLabel="Continue" />
        </form>
      </Card>
    </OnboardingShell>
  );
}
