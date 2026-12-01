import { useState } from "react";
import { useNavigate } from "react-router-dom";
import OnboardingShell from "../components/layout/OnboardingShell";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import StepFooter from "../components/layout/StepFooter";
import { getBasePath, getHasAadhaar } from "../services/applicationState";
import { DEMO, formatDate } from "../demo/demoData";
import { Field, LiveNote, SampleFileTile, Simulated, useSimulated } from "./ui";

function Rows({ rows }) {
  return (
    <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
      {rows.map(([label, value, note]) => (
        <div key={label} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
          <span className="text-slate-500">{label}</span>
          <span className="min-w-0 max-w-[75%] break-words text-right font-medium text-slate-800">
            {String(value ?? "").trim() || "-"}
            {note && <span className={`block text-xs font-normal ${note.tone}`}>{note.text}</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

const ok = "text-emerald-700";

// Identity: PAN + date of birth + PAN card -> "Verify & continue" checks the
// PAN with the Income Tax Department; a client with Aadhaar then goes through
// DigiLocker; then both are reviewed. TEST MODE: the values are fixed and
// both checks are simulated (no call to Setu / Income Tax / DigiLocker).
export default function IdentityStep() {
  const navigate = useNavigate();
  const hasAadhaar = getHasAadhaar();
  const [phase, setPhase] = useState("form"); // form -> digilocker -> result
  const [busy, run] = useSimulated();
  const { identity } = DEMO;
  const aadhaar = identity.aadhaar;

  const verify = async (e) => {
    e.preventDefault();
    await run("itr", 1200);
    setPhase(hasAadhaar ? "digilocker" : "result");
  };

  const digilocker = async () => {
    await run("digilocker", 1500);
    setPhase("result");
  };

  const aadhaarAddress = [aadhaar.house, aadhaar.street, aadhaar.landmark, aadhaar.locality, aadhaar.villageTownCity, aadhaar.subDistrict, aadhaar.district, aadhaar.state]
    .filter(Boolean)
    .filter((part, i, parts) => parts.findIndex((p) => p.toUpperCase() === part.toUpperCase()) === i)
    .join(", ") + ` - ${aadhaar.pincode}`;

  return (
    <OnboardingShell currentStepId="identity_contact">
      <Card className="p-8">
        {phase === "form" && (
          <>
            <p className="text-xs font-semibold tracking-wide text-pink-500">LET'S BEGIN</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">Verify your identity</h2>
            <p className="mt-1 text-sm text-slate-500">
              {hasAadhaar
                ? "We'll verify the PAN with the Income Tax Department, then fetch the Aadhaar details from DigiLocker."
                : "We'll verify the PAN with the Income Tax Department."}
            </p>

            <form onSubmit={verify} className="mt-8 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Permanent Account Number (PAN)" value={identity.pan} suffix="PAN" helperText="Prefilled from the PAN card read in the video IPV" />
                <Field label="Date of birth" value={formatDate(identity.dob)} />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="block text-sm font-medium text-slate-700">Upload PAN card<span className="ml-0.5 text-pink-500">*</span></span>
                  <Badge tone="blue">REQUIRED</Badge>
                </div>
                <SampleFileTile title="PAN card" subtitle="A clear copy showing the photograph, PAN number, name and date of birth." fileName={identity.panCardFile} />
              </div>
              <LiveNote>
                "Verify &amp; continue" checks the PAN and date of birth with the Income Tax Department (via Setu) and
                checks the PAN isn't already an Aionion NRI client.
              </LiveNote>
              {busy === "itr" && <p className="text-sm text-slate-500">Verifying the PAN with the Income Tax Department… <Simulated /></p>}
              <StepFooter onBack={() => navigate(`${getBasePath()}/aadhaar`)} submitLabel={busy ? "Verifying…" : "Verify & continue"} loading={Boolean(busy)} />
            </form>
          </>
        )}

        {phase === "digilocker" && (
          <div>
            <p className="text-xs font-semibold tracking-wide text-pink-500">DIGILOCKER</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">Aadhaar verification</h2>
            <p className="mt-1 text-sm text-slate-500">PAN {identity.pan} is verified. Next, the Aadhaar details come from DigiLocker.</p>
            <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <p className="text-sm font-semibold text-slate-800">DigiLocker consent</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                The client enters their Aadhaar number, the OTP sent to their Aadhaar-linked mobile and their DigiLocker PIN,
                and allows Aionion Capital to read their Aadhaar.
              </p>
              <div className="mt-3"><Simulated>DigiLocker is simulated in test mode</Simulated></div>
              <Button className="mt-5" onClick={digilocker} disabled={Boolean(busy)}>
                {busy === "digilocker" ? "Fetching the Aadhaar details from DigiLocker…" : "Allow & fetch Aadhaar details →"}
              </Button>
            </div>
            <div className="mt-5">
              <LiveNote>the RM is sent to Setu's DigiLocker page and brought back to this step once the client has allowed access.</LiveNote>
            </div>
          </div>
        )}

        {phase === "result" && (
          <div>
            <p className="text-xs font-semibold tracking-wide text-pink-500">IDENTITY VERIFIED</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">Here's what we found</h2>
            <p className="mt-1 text-sm text-slate-500">
              {hasAadhaar
                ? "The PAN is verified with the Income Tax Department and the Aadhaar details are fetched from DigiLocker."
                : "The PAN is verified with the Income Tax Department."}
            </p>

            <div className="mt-6">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold tracking-wide text-slate-400">PAN DETAILS</p>
                <Badge tone="blue">INCOME TAX</Badge>
                <Simulated />
              </div>
              <Rows rows={[
                ["PAN", identity.pan, { tone: ok, text: "Valid" }],
                ["Name on PAN", identity.itr.fullName],
                ["Category", identity.itr.category],
                ["Aadhaar linked", identity.itr.aadhaarSeedingStatus === "LINKED" ? "Linked" : "Not linked"],
              ]} />
            </div>

            {hasAadhaar && (
              <div className="mt-6">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold tracking-wide text-slate-400">AADHAAR DETAILS</p>
                  <Badge tone="green">DIGILOCKER</Badge>
                  <Simulated />
                </div>
                <Rows rows={[
                  ["Name", aadhaar.name, { tone: ok, text: "Matches the name on PAN" }],
                  ["Date of birth", formatDate(aadhaar.dateOfBirth)],
                  ["Gender", aadhaar.gender],
                  ["Aadhaar number", aadhaar.maskedNumber],
                  ["Care of", aadhaar.careOf],
                  ["Address", aadhaarAddress],
                  ["Sub-district", aadhaar.subDistrict],
                  ["District", aadhaar.district],
                  ["State", aadhaar.state],
                  ["Pin code", aadhaar.pincode],
                  ["Country", aadhaar.country],
                ]} />
              </div>
            )}

            <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-between">
              <Button variant="outline" className="justify-center" onClick={() => setPhase("form")}>← Back</Button>
              <Button className="justify-center" onClick={() => navigate(`${getBasePath()}/bank`)}>Continue →</Button>
            </div>
          </div>
        )}
      </Card>
    </OnboardingShell>
  );
}
