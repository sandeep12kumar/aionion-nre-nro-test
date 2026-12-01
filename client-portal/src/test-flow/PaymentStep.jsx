import { useState } from "react";
import { useNavigate } from "react-router-dom";
import OnboardingShell from "../components/layout/OnboardingShell";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import StepFooter from "../components/layout/StepFooter";
import { CheckCircleIcon } from "../components/ui/icons";
import { getBasePath, getProgress, setProgress } from "../services/applicationState";
import { DEMO } from "../demo/demoData";
import { nextStepPath, prevStepPath } from "../steps/stepsConfig";
import { LiveNote, Simulated, useSimulated } from "./ui";

// Stands in for Razorpay Checkout: no payment gateway is opened and nothing is charged.
function TestCheckout({ amount, onPay, onCancel, busy }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Test payment">
      <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-lift">
        <div className="bg-slate-900 px-6 py-4 text-white">
          <p className="text-xs uppercase tracking-wide text-white/60">Aionion Capital</p>
          <p className="mt-1 text-lg font-bold">₹{amount.toFixed(2)}</p>
        </div>
        <div className="space-y-4 p-6">
          <Simulated>Payment gateway simulated — nothing is charged</Simulated>
          <p className="text-sm text-slate-600">
            In the live app Razorpay Checkout opens here (UPI, card or net banking). Choose a result to continue the test.
          </p>
          <Button className="w-full justify-center" onClick={onPay} disabled={busy}>
            {busy ? "Processing payment…" : "Simulate successful payment"}
          </Button>
          <Button variant="outline" className="w-full justify-center" onClick={onCancel} disabled={busy}>Cancel payment</Button>
        </div>
      </div>
    </div>
  );
}

// The RM chose the scheme in rm-portal; the client pays for it here.
export default function PaymentStep() {
  const navigate = useNavigate();
  const { scheme } = DEMO;
  const [alreadyPaid] = useState(Boolean(getProgress().paid));
  const [checkout, setCheckout] = useState(false);
  const [error, setError] = useState("");
  const [busy, run] = useSimulated();

  const handlePay = (e) => {
    e.preventDefault();
    setError("");
    if (alreadyPaid) navigate(nextStepPath("payment"));
    else setCheckout(true);
  };

  const pay = async () => {
    await run("pay", 1500);
    setProgress({ paid: true });
    navigate(`${getBasePath()}/payment-complete`);
  };

  return (
    <OnboardingShell currentStepId="payment">
      <Card className="p-8">
        <p className="text-xs font-semibold tracking-wide text-pink-500">ACCOUNT OPENING CHARGES</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Complete your payment</h2>
        <p className="mt-1 text-sm text-slate-500">Pay for the scheme your Relationship Manager selected to activate your account.</p>

        <form onSubmit={handlePay} className="mt-8 space-y-6">
          <div className="rounded-2xl border border-brand-blue bg-indigo-50/50 p-5 ring-1 ring-brand-blue">
            <p className="text-xs font-semibold tracking-wide text-pink-500">SELECTED SCHEME</p>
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
              <span className="font-semibold text-slate-800">Total payable</span>
              <span className="font-bold text-brand-blue">₹{scheme.totalAmount.toFixed(2)}</span>
            </div>
          </div>

          {alreadyPaid && (
            <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              <CheckCircleIcon className="h-5 w-5" aria-hidden="true" /> Payment already completed.
            </p>
          )}
          <LiveNote>"Pay Now" opens Razorpay Checkout. Once the payment succeeds the client code is created.</LiveNote>
          {error && <p className="text-sm text-red-500">{error}</p>}

          <StepFooter onBack={() => navigate(prevStepPath("payment"))} submitLabel={alreadyPaid ? "Continue" : "Pay Now"} />
        </form>
      </Card>
      {checkout && (
        <TestCheckout
          amount={scheme.totalAmount}
          busy={busy === "pay"}
          onPay={pay}
          onCancel={() => {
            setCheckout(false);
            setError("Payment was cancelled before it completed. You can try again.");
          }}
        />
      )}
    </OnboardingShell>
  );
}
