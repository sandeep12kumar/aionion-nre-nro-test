import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import logo from "../assets/aionion-logo.png";
import Card from "../components/ui/Card";
import { parseLinkToken, setClientSession, clearSession } from "../services/applicationState";

const STARTS = [
  ["nre-aadhaar", "NRE · with Aadhaar (Aadhaar e-sign)"],
  ["nre-no-aadhaar", "NRE · without Aadhaar (RM-collected signature)"],
  ["nro-aadhaar", "NRO · with Aadhaar (Aadhaar e-sign)"],
  ["nro-no-aadhaar", "NRO · without Aadhaar (RM-collected signature)"],
];

// Landing page for the client link (/continue/:token). TEST MODE: the token
// is the account type and the Aadhaar answer (e.g. nre-aadhaar), as shown at
// the end of the RM portal; it starts the client's steps at Review. Without a
// link, the tester can start any of the four branches here.
export default function ContinuePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const start = (value) => {
    const parsed = parseLinkToken(value);
    setClientSession({ token: value, ...parsed });
    navigate(`/${parsed.accountType.toLowerCase()}/review`, { replace: true });
  };

  useEffect(() => {
    if (!token) return;
    if (parseLinkToken(token)) start(token);
    else {
      clearSession();
      setError("This link isn't a test-mode client link. Start one of the sample applications below.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div className="app-bg relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-brand-blue/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-brand-pink/15 blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="mb-6 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-pink">NRI onboarding · test mode</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 lg:text-3xl">Complete your NRI account opening</h1>
        </div>

        <Card className="overflow-hidden">
          <div className="h-1.5 bg-brand-gradient" />
          <div className="p-8 text-center">
            <div className="flex justify-center">
              <img src={logo} alt="Aionion Capital" className="h-16" />
            </div>
            {token && !error ? (
              <p className="mt-6 text-sm text-slate-500">Opening your application…</p>
            ) : (
              <>
                <p className="mt-6 text-sm text-slate-600">
                  {error || "Open the link from the last step of the RM portal, or start a sample application here."}
                </p>
                <div className="mt-5 grid gap-2">
                  {STARTS.map(([value, label]) => (
                    <button key={value} type="button" onClick={() => start(value)}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-[var(--regime-color)] hover:text-[var(--regime-color)]">
                      {label} →
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
