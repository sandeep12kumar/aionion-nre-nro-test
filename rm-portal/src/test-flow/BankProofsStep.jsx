import { useNavigate } from "react-router-dom";
import OnboardingShell from "../components/layout/OnboardingShell";
import Card from "../components/ui/Card";
import StepFooter from "../components/layout/StepFooter";
import { getAccountType, getBasePath } from "../services/applicationState";
import { DEMO, formatDate, maskAccount } from "../demo/demoData";
import { DetailsGrid, Field, LiveNote, SampleFileTile, Simulated } from "./ui";

// Bank details + bank & PIS proofs, per account type. TEST MODE: the sample
// bank account, already "verified" (IFSC lookup + penny drop simulated) and
// the proofs already "uploaded" and read.
export default function BankProofsStep() {
  const navigate = useNavigate();
  const accountType = getAccountType();
  const bank = DEMO.bank[accountType];

  const statementRows = [
    ["Account number", maskAccount(bank.accountNumber)],
    ["IFSC", bank.ifscCode],
    ["Latest transaction", formatDate(bank.latestTransactionDate)],
  ];
  const pisRows = [
    ["Account number", bank.pis.accountNumber],
    ["IFSC", bank.pis.ifscCode],
    ["Account holder", bank.pis.accountHolderName],
    ["Account type", bank.pis.accountType],
    ["Bank", bank.pis.bankName],
    ["Branch", bank.pis.branchName],
    ["City", bank.pis.city],
    ["Latest transaction", formatDate(bank.pis.latestTransactionDate)],
  ];

  return (
    <OnboardingShell currentStepId="bank_proofs">
      <Card className="p-4 sm:p-6 lg:p-8">
        <p className="text-xs font-semibold tracking-wide text-pink-500">FINANCIAL DETAILS</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">{accountType} bank proofs</h2>
        <p className="mt-1 text-sm text-slate-500">
          Enter the {accountType} bank details and upload the bank proofs. We'll read the details off each document and
          check the account statement against the bank details you enter.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(`${getBasePath()}/address`);
          }}
          className="mt-8 space-y-6"
        >
          {accountType === "NRE" && (
            <p className="text-xs font-semibold text-pink-500">Only HDFC Bank and AXIS Bank are accepted for NRE demat account opening.</p>
          )}
          <section className="rounded-xl border border-slate-200 p-4 sm:p-5">
            <h3 className="text-base font-semibold text-slate-900">Enter your bank details</h3>
            <p className="mt-1 text-xs text-slate-500">Enter the details shown on your {accountType} bank proof.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Account Number" value={"X".repeat(bank.accountNumber.length)} />
              <Field label="Confirm Account Number" value={"X".repeat(bank.accountNumber.length)} />
              <Field label="Enter IFSC" value={bank.ifscCode} />
              <Field label="Account Type" value={bank.accountType} />
            </div>
            <div className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-3">
              <p>Bank: <strong>{bank.bankName}</strong></p>
              <p>Branch: <strong>{bank.branchName}</strong></p>
              <p>MICR: <strong>{bank.micrCode}</strong></p>
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-xs font-medium text-green-600">
              ✓ Verified — Account holder: {bank.accountHolderName}
              <Simulated>Penny drop simulated</Simulated>
            </p>
          </section>

          <div>
            <p className="mb-3 text-xs font-semibold tracking-wide text-slate-400">BANK PROOFS</p>
            <div className="grid gap-3">
              {bank.documents.map((doc) => (
                <SampleFileTile key={doc.type} title={doc.title} subtitle={doc.subtitle} fileName={doc.file} required={!doc.optional}>
                  {doc.details === "statement" && (
                    <>
                      <DetailsGrid rows={statementRows} />
                      <div className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                        <p className="font-semibold">Matches the bank details entered</p>
                        <p className="mt-1">✓ Account number &nbsp; ✓ IFSC</p>
                      </div>
                    </>
                  )}
                  {doc.details === "pis" && <DetailsGrid title="PIS account details read from the document" rows={pisRows} />}
                </SampleFileTile>
              ))}
            </div>
          </div>

          <LiveNote>
            the RM types the account number and IFSC; the bank and branch are looked up from the IFSC, the account is
            verified by penny drop, and each uploaded proof is read (OCR) and matched against the details entered.
          </LiveNote>

          <StepFooter onBack={() => navigate(`${getBasePath()}/identity`)} submitLabel="Continue" />
        </form>
      </Card>
    </OnboardingShell>
  );
}
