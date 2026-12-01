import { useNavigate } from "react-router-dom";
import OnboardingShell from "../components/layout/OnboardingShell";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import { getAccountType, getHasAadhaar } from "../services/applicationState";
import { DEMO, maskAccount } from "../demo/demoData";
import { nextStepPath } from "../steps/stepsConfig";

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-1.5 text-sm last:border-0">
      <span className="text-slate-400">{label}</span>
      <span className="text-right font-medium text-slate-800">{value || "—"}</span>
    </div>
  );
}

function SummaryCard({ title, subtitle, children }) {
  return (
    <Card className="p-5">
      <div className="mb-2">
        <p className="text-sm font-bold text-slate-900">{title}</p>
        <p className="text-xs text-slate-400">{subtitle}</p>
      </div>
      {children}
    </Card>
  );
}

// First client step: a read-only summary of everything the RM filled in.
// TEST MODE: the sample application; the confirmation is ticked for the tester.
export default function ReviewStep() {
  const navigate = useNavigate();
  const accountType = getAccountType();
  const hasAadhaar = getHasAadhaar();
  const { identity, personal, client, scheme, nominees } = DEMO;
  const bank = DEMO.bank[accountType];
  const proofs = [
    ...bank.documents.map((d) => d.title.replace(" (optional)", "")),
    "Indian address proof",
    "Foreign address proof",
    "Passport",
  ];

  return (
    <OnboardingShell currentStepId="review">
      <Card className="p-8">
        <p className="text-xs font-semibold tracking-wide text-pink-500">REVIEW YOUR DETAILS</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Review your application</h2>
        <p className="mt-1 text-sm text-slate-500">
          Your Relationship Manager has filled in these details. Please check them before you pay.
        </p>

        <form onSubmit={(e) => { e.preventDefault(); navigate(nextStepPath("review")); }} className="mt-8 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <SummaryCard title="Identity" subtitle="PAN and Aadhaar verification">
              <SummaryRow label="PAN" value={identity.pan} />
              <SummaryRow label="PAN status" value="Valid · Income Tax" />
              {hasAadhaar && <SummaryRow label="Aadhaar" value={`${identity.aadhaar.maskedNumber} · DigiLocker`} />}
              <SummaryRow label="Email" value={client.email} />
            </SummaryCard>

            <SummaryCard title="Personal profile" subtitle="Profile and tax details">
              <SummaryRow label="Full name" value={personal.fullName} />
              <SummaryRow label="Phone" value={`${personal.phoneCountryCode.split(" ")[0]} ${personal.phoneNumber}`} />
              <SummaryRow label="Residence" value={personal.countryOfResidence} />
              <SummaryRow label="Tax status" value={`${personal.citizenship} · FATCA declared`} />
            </SummaryCard>
          </div>

          <SummaryCard title={`Bank & document proofs (${accountType})`} subtitle="Bank and overseas proofs">
            <div className="flex flex-wrap gap-2 pt-1">
              <Badge tone="green">A/C detected · {maskAccount(bank.accountNumber)}</Badge>
              {proofs.map((label) => <Badge key={label} tone="green">{label}</Badge>)}
            </div>
          </SummaryCard>

          <div className="grid gap-4 sm:grid-cols-2">
            <SummaryCard title="Nominees" subtitle="Nomination and allocation">
              {nominees.map((n) => (
                <SummaryRow key={n.nomineeName} label={`${n.nomineeName} (${n.relation})`} value={`${n.allocationPercentage}%`} />
              ))}
            </SummaryCard>

            <SummaryCard title="Scheme & signing" subtitle="Chosen by your RM">
              <SummaryRow label="Scheme" value={scheme.label} />
              <SummaryRow label="Amount payable" value={`₹${scheme.totalAmount}`} />
              <SummaryRow label="Signing" value={hasAadhaar ? "Aadhaar e-sign" : "Signature collected by RM"} />
            </SummaryCard>
          </div>

          <p className="text-xs text-slate-400">
            Something not right? Please contact your Relationship Manager to correct it before you continue.
          </p>

          <label className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            <input type="checkbox" className="mt-0.5" checked readOnly disabled />
            I have reviewed the details above and confirm they are correct.
          </label>

          <div className="mt-2 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-end">
            <Button type="submit" className="justify-center">Continue →</Button>
          </div>
        </form>
      </Card>
    </OnboardingShell>
  );
}
