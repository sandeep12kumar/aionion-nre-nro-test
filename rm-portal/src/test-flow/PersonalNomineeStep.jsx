import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import OnboardingShell from "../components/layout/OnboardingShell";
import PhaseTabs from "../components/layout/PhaseTabs";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Modal from "../components/ui/Modal";
import StepFooter from "../components/layout/StepFooter";
import { DocumentIcon } from "../components/ui/icons";
import { getBasePath } from "../services/applicationState";
import { DEMO, formatDate } from "../demo/demoData";
import { Field } from "./ui";

const STANDING_INSTRUCTION_QUESTIONS = [
  { key: "depositoryCredit", label: "I/We instruct the DP to receive each and every Depository credit in my/our account.", options: ["Yes", "No"] },
  { key: "pledgeInstructions", label: "I/We would like to instruct the DP to accept all the pledge instructions in my/our account without any further instruction from my end.", options: ["Yes", "No"] },
  { key: "accountStatementRequirement", label: "Account Statement Requirement (as per SEBI Regulation)", options: ["Daily", "Weekly", "Fortnightly", "Monthly"] },
  { key: "electronicTransactionStatement", label: "I/We request you to send Electronic Transaction-cum-Holding Statement to the email ID.", options: ["Yes", "No"] },
  { key: "shareEmailWithRta", label: "I/We would like to share the email ID with RTA.", options: ["Yes", "No"] },
  { key: "annualReport", label: "I/We would like to receive the Annual Report.", options: ["Physical", "Electronic", "Both Physical and Electronic"] },
  { key: "dividendInterestEcs", label: "I/We wish to receive dividend/interest directly into my/our account as given below through ECS.", options: ["Yes", "No"] },
  { key: "contractNote", label: "Whether you wish to receive contract note through.", options: ["Physical", "Electronic"] },
  { key: "trustFacility", label: "I/We wish to avail the TRUST facility using the Mobile number registered for SMS Alert Facility.", options: ["Yes", "No"] },
  { key: "disAtAccountOpening", label: "Whether you wish to receive DIS at the time of account opening.", options: ["Yes", "No"] },
];

function ageFromDob(dob) {
  const birth = new Date(`${dob}T00:00:00`);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age -= 1;
  return age;
}

function PersonalProfile({ onNext, onBack }) {
  const [showStanding, setShowStanding] = useState(false);
  const p = DEMO.personal;
  const si = DEMO.standingInstructions;

  return (
    <>
      <Card className="p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wide text-pink-500">YOUR PROFILE</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">Personal and tax details</h2>
            <p className="mt-1 text-sm text-slate-500">
              We've prefilled the details verified on the Identity step. Please review and complete the remaining fields.
            </p>
          </div>
          <Badge tone="green">PREFILLED</Badge>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); onNext(); }} className="mt-8 space-y-6">
          <div>
            <p className="mb-3 text-xs font-semibold tracking-wide text-slate-400">PERSONAL INFORMATION</p>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Full name as per PAN" value={p.fullName} />
              <Field label="Father's name/ Spouse name" value={p.fatherSpouseName} />
              <Field label="Mother's name" value={p.motherName} />
              <Field label="Gender" value={p.gender} />
              <Field label="Marital status" value={p.maritalStatus} />
              <Field label="Occupation" value={p.occupation} />
              <Field label="Country of birth" value={p.countryOfBirth} />
              <Field label="Citizenship" value={p.citizenship} />
              <Field label="Trading experience" value={p.tradingExperience} />
              <Field label="Annual income" value={p.annualIncome} />
              <Field label="Net worth" value={p.netWorth} />
            </div>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold tracking-wide text-slate-400">TAX RESIDENCY</p>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Current country of residence" value={p.countryOfResidence} />
              <Field label="Tax identification number" value={p.taxIdentificationNumber} />
            </div>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold tracking-wide text-slate-400">CONTACT DETAILS</p>
            <div className="grid grid-cols-[minmax(0,140px)_1fr] gap-3">
              <Field label="Country code" value={p.phoneCountryCode} />
              <Field label="Phone number" value={p.phoneNumber} />
            </div>
            <Field className="mt-5" label="Email address" value={p.email} helperText="The client confirms this email with a one-time code in their link." />
          </div>

          <button
            type="button"
            className="flex w-full items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-left"
            onClick={() => setShowStanding(true)}
          >
            <div className="flex items-center gap-3">
              <DocumentIcon className="h-5 w-5 shrink-0 text-[var(--regime-color)]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-slate-800">Standing Instruction</p>
                <p className="text-xs text-slate-500">Demat account operating preferences (required) — click to view</p>
              </div>
            </div>
            <Badge tone="green">COMPLETED</Badge>
          </button>

          <StepFooter onBack={onBack} submitLabel="Save & continue" />
        </form>
      </Card>

      <Modal
        open={showStanding}
        title="Standing Instructions"
        size="lg"
        footer={<Button type="button" onClick={() => setShowStanding(false)}>Close</Button>}
      >
        <p className="mb-2 text-xs text-amber-700">Test mode: the sample answers are fixed.</p>
        {STANDING_INSTRUCTION_QUESTIONS.map((q) => (
          <div key={q.key} className="border-b border-slate-100 py-3 last:border-0">
            <p className="text-sm text-slate-700">{q.label}</p>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
              {q.options.map((option) => (
                <label key={option} className="flex items-center gap-1.5 text-sm text-slate-600">
                  <input type="radio" name={q.key} checked={si[q.key] === option} readOnly disabled />
                  {option}
                </label>
              ))}
            </div>
          </div>
        ))}
      </Modal>
    </>
  );
}

function Nominees({ onNext, onBack }) {
  const total = DEMO.nominees.reduce((sum, n) => sum + Number(n.allocationPercentage), 0);
  return (
    <Card className="p-8">
      <p className="text-xs font-semibold tracking-wide text-pink-500">NOMINATION</p>
      <h2 className="mt-1 text-2xl font-bold text-slate-900">Nominee &amp; allocation</h2>
      <p className="mt-1 text-sm text-slate-500">
        Add at least one and up to 3 nominees for this account, with a percentage allocation that adds up to 100%.
      </p>

      <form onSubmit={(e) => { e.preventDefault(); onNext(); }} className="mt-8 space-y-5">
        <div className="space-y-4">
          {DEMO.nominees.map((n, index) => {
            const age = ageFromDob(n.dob);
            return (
              <Card key={n.nomineeName} className="p-5">
                <p className="mb-4 text-sm font-bold text-slate-900">Nominee {index + 1}</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Relation" value={n.relation} />
                  <Field label="Nominee name" value={n.nomineeName} />
                  <Field label="Date of birth" value={formatDate(n.dob)} />
                  <Field label="Allocation %" value={n.allocationPercentage} />
                  <Field label="Mobile number" value={n.mobile} />
                  <Field label="Email" value={n.email} />
                  <Field label="Nominee proof" value={n.idProofType} />
                  <Field label={`${n.idProofType} number`} value={n.idProofNumber} />
                </div>
                <p className={`mt-4 text-sm ${age < 18 ? "font-semibold text-amber-700" : "text-slate-500"}`}>
                  Age: {age} years{age < 18 ? " — minor, guardian details required below" : ""}
                </p>
                {age < 18 && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-5">
                    <p className="mb-4 text-sm font-bold uppercase text-amber-800">Guardian details (nominee is a minor)</p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Guardian relation" value={n.guardianRelation} />
                      <Field label="Guardian name" value={n.guardianName} />
                      <Field label="Guardian mobile" value={n.guardianMobile} />
                      <Field label="Guardian date of birth" value={formatDate(n.guardianDob)} />
                      <Field label="Guardian address" value={n.guardianAddress} className="sm:col-span-2" />
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
        <div className="flex justify-end">
          <Badge tone={total === 100 ? "green" : "grey"}>Total allocation: {total}%</Badge>
        </div>
        <StepFooter onBack={onBack} submitLabel="Save & continue" />
      </form>
    </Card>
  );
}

const PHASES = ["personal", "nominees"];

export default function PersonalNomineeStep() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [phase, setPhase] = useState(() => Math.max(PHASES.indexOf(searchParams.get("phase")), 0));

  return (
    <OnboardingShell currentStepId="personal_nominee">
      <PhaseTabs phases={["Personal profile", "Nominee & allocation"]} activeIndex={phase} />
      {phase === 0 && <PersonalProfile onNext={() => setPhase(1)} onBack={() => navigate(`${getBasePath()}/address`)} />}
      {phase === 1 && <Nominees onNext={() => navigate(`${getBasePath()}/scheme`)} onBack={() => setPhase(0)} />}
    </OnboardingShell>
  );
}
