import { useCallback, useState } from "react";
import { useParams } from "react-router-dom";
import logo from "../assets/aionion-logo.png";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import ClientIpvCall from "../ipv/ClientIpvCall";

const DOCUMENTS = [
  { type: "passport_front", label: "Passport (front)" },
  { type: "passport_back", label: "Passport (back)" },
  { type: "pan_card", label: "PAN card" },
  { type: "foreign_id", label: "Foreign ID proof" },
  { type: "signature", label: "Your signature on a white paper" },
  { type: "session_frame", label: "Live session photo" },
];

// The video IPV link (/ipv/:room) -- the first step of the account opening,
// before the RM fills in the details. The client joins the call here; the RM
// joins from rm-portal's Video IPV step. TEST MODE: the RM portal shows this
// link instead of emailing it; the call is a real two-way video call.
export default function IpvLinkPage() {
  const { token: room } = useParams();
  const [status, setStatus] = useState("open");
  const [inCall, setInCall] = useState(false);

  const onEnded = useCallback((result) => {
    setInCall(false);
    setStatus(result);
  }, []);

  return (
    <div className="app-bg min-h-screen">
      <div className="brand-strip" />
      <header className="sticky top-0 z-30 flex items-center border-b border-slate-200/60 bg-white/80 px-4 py-3 backdrop-blur-md lg:px-8">
        <img src={logo} alt="Aionion Capital" className="h-9 lg:h-11" />
      </header>
      <main className="mx-auto max-w-2xl px-4 py-8">
        <Card className="p-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-[var(--regime-soft)] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--regime-color)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--regime-color)]" />Video IPV
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">Video verification with your RM</h2>

          {status === "completed" ? (
            <div className="mt-6 rounded-xl border border-emerald-100 bg-emerald-50/60 p-5 text-center">
              <p className="text-3xl text-emerald-500" aria-hidden="true">✓</p>
              <p className="mt-2 text-base font-bold text-slate-900">Your video verification is complete</p>
              <p className="mt-1 text-sm text-slate-600">
                Thank you. Your Relationship Manager will now fill in your account opening details. You'll then get an
                email with a link to review them, pay and sign.
              </p>
              <p className="mt-3 text-xs text-amber-700">Test mode: the RM portal shows that link at its last step.</p>
            </div>
          ) : status === "cancelled" ? (
            <div className="mt-6 space-y-4">
              <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
                This video call ended before the verification was completed. Your Relationship Manager will send you a new link.
              </p>
              <Button type="button" variant="outline" onClick={() => setStatus("open")}>Join again</Button>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              <p className="text-sm text-slate-500">
                Your Relationship Manager will verify you on a short video call. Join when you're ready — your RM joins from their side.
              </p>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-5 text-sm text-slate-600">
                <p className="font-semibold text-slate-800">Please keep these originals with you</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {DOCUMENTS.map((d) => <li key={d.type}>{d.label}</li>)}
                </ul>
                <p className="mt-3">Use a phone or laptop with a camera and microphone, in a quiet, well-lit place.</p>
                <p className="mt-2 text-xs text-amber-700">Test mode: any card or paper can stand in for the documents.</p>
              </div>
              {inCall ? (
                <ClientIpvCall room={room} documents={DOCUMENTS} onEnded={onEnded} onClose={() => setInCall(false)} />
              ) : (
                <Button type="button" onClick={() => setInCall(true)}>Join the video call</Button>
              )}
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}
