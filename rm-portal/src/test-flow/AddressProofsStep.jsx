import { useNavigate } from "react-router-dom";
import OnboardingShell from "../components/layout/OnboardingShell";
import Card from "../components/ui/Card";
import StepFooter from "../components/layout/StepFooter";
import { getBasePath } from "../services/applicationState";
import { DEMO, formatDate } from "../demo/demoData";
import { DetailsGrid, Field, LiveNote, SampleFileTile } from "./ui";

function IdProof({ title, uploadTitle, uploadSubtitle, proof }) {
  const a = proof.address;
  return (
    <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
      <h3 className="text-base font-semibold text-slate-900">
        {title}
        <span className="ml-0.5 text-pink-500">*</span>
      </h3>
      <div className="mt-4">
        <SampleFileTile title={uploadTitle} subtitle={uploadSubtitle} fileName={proof.file}>
          <DetailsGrid rows={[["Document", proof.documentLabel], ["Document number", proof.documentNumber], ["Expiry date", formatDate(proof.expiryDate)]]} />
        </SampleFileTile>
      </div>
      <div className="mt-5 border-t border-slate-100 pt-4">
        <p className="text-xs font-semibold tracking-wide text-slate-400">READ FROM THE DOCUMENT</p>
        <p className="mt-1 text-xs text-slate-500">Check these against the document and correct anything that's wrong.</p>
        <div className="mt-4 grid gap-4">
          <Field label="Name (as on the document)" value={proof.name} />
          <Field label="Address line 1" value={a.address1} />
          <Field label="Address line 2" value={a.address2} required={false} />
          <Field label="Address line 3" value={a.address3} required={false} />
          <Field label="Landmark" value={a.landmark} required={false} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="City" value={a.city} />
            <Field label="District" value={a.district} required={false} />
            <Field label="Pin code" value={a.pincode} required={Boolean(a.pincode)} />
            <Field label="State" value={a.state} />
          </div>
          <Field label="Country" value={a.country} />
        </div>
      </div>
    </div>
  );
}

// Indian + foreign address proofs and the passport. TEST MODE: the sample
// documents, already "uploaded" and read (OCR simulated).
export default function AddressProofsStep() {
  const navigate = useNavigate();
  const { addressProofs } = DEMO;

  return (
    <OnboardingShell currentStepId="address_proofs">
      <Card className="p-4 sm:p-6 lg:p-8">
        <p className="text-xs font-semibold tracking-wide text-pink-500">ADDRESS PROOFS</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Indian and foreign address proofs</h2>
        <p className="mt-1 text-sm text-slate-500">
          Upload the passport or Aadhaar as the Indian address proof, and any foreign address proof. We'll read the name
          and address from the document — check them and correct anything that's wrong.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(`${getBasePath()}/profile`);
          }}
          className="mt-8 space-y-6"
        >
          <div className="grid gap-4">
            <IdProof
              title="Indian address proof"
              uploadTitle="Upload Passport or Aadhaar"
              uploadSubtitle="Passport (with the address page) or Aadhaar (both sides) — image or PDF."
              proof={addressProofs.local}
            />
            <IdProof
              title="Foreign address proof"
              uploadTitle="Upload any foreign address proof"
              uploadSubtitle="Passport, OCI card, driving licence, utility bill or bank statement — image or PDF."
              proof={addressProofs.foreign}
            />
            <SampleFileTile title="Passport" subtitle="The client's passport — image or PDF." fileName={addressProofs.passportFile} />
          </div>
          <LiveNote>the RM uploads each document; its type, number, expiry, name and address are read by OCR and the RM corrects anything wrong.</LiveNote>
          <StepFooter onBack={() => navigate(`${getBasePath()}/bank`)} submitLabel="Continue" />
        </form>
      </Card>
    </OnboardingShell>
  );
}
