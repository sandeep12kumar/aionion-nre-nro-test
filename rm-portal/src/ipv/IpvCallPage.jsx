import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import logo from "../assets/aionion-logo.png";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import { CheckCircleIcon } from "../components/ui/icons";
import RmIpvCall from "./RmIpvCall";
import { errorMessage, ipvApi } from "./ipvApi";
import { downloadIpvReport } from "./ipvDownloads";

const POLL_MS = 5000;
const lower = (email) => String(email || "").toLowerCase();

// /ipv-call/<token> -- the page an RM opens from the email when another RM
// (e.g. the Dubai team) sent them a client's video IPV. No RM login: the
// emailed link is the RM's call token. They join the call here; once it's
// completed, the RM who sent it continues the account opening.
export default function IpvCallPage() {
  const { token } = useParams();
  const [session, setSession] = useState(null);
  const [inCall, setInCall] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await ipvApi(token).get("/ipv/session");
      if (data.role !== "rm") {
        setError("This link isn't a video IPV call link for an RM.");
        setSession(null);
        return;
      }
      setSession(data);
      setError("");
    } catch (err) {
      setSession(null);
      setError(errorMessage(err, "Unable to load this video IPV right now."));
    }
  }, [token]);

  useEffect(() => {
    if (inCall) return undefined;
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [inCall, load]);

  const onClose = useCallback(() => {
    setInCall(false);
    setTimeout(load, 300);
  }, [load]);

  const downloadReport = async () => {
    setBusy(true);
    try {
      await downloadIpvReport(token, session?.linkedPan || session?.documentDetails?.pan_card?.number || `IPV-${session?.id}`);
    } catch (err) {
      setError(errorMessage(err, "The report couldn't be downloaded."));
    } finally {
      setBusy(false);
    }
  };

  const status = session?.status;
  const open = status === "requested" || status === "live";
  const startedBy = session?.startedByEmail && session.startedByEmail !== session.rmEmail ? lower(session.startedByEmail) : null;

  return (
    <div className="app-bg flex min-h-screen flex-col items-center px-4 py-10">
      <img src={logo} alt="Aionion Capital" className="h-10" />
      <Card className="mt-8 w-full max-w-xl p-8">
        <p className="text-xs font-semibold tracking-wide text-pink-500">VIDEO IPV</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Client verification call</h1>

        {!session && !error && <p className="mt-6 text-sm text-slate-500">Loading…</p>}

        {session && (
          <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-slate-500">Client</dt>
            <dd className="font-semibold text-slate-900 break-all">
              {session.client?.name ? `${session.client.name} · ` : ""}{lower(session.clientEmail)}
            </dd>
            <dt className="text-slate-500">IPV by</dt>
            <dd className="text-slate-700 break-all">{lower(session.rmEmail)}</dd>
            {startedBy && (
              <>
                <dt className="text-slate-500">Sent by</dt>
                <dd className="text-slate-700 break-all">{startedBy}</dd>
              </>
            )}
          </dl>
        )}

        {open && (
          <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50/50 p-5">
            <p className="text-base font-bold text-slate-900">
              {session.clientOnline ? "The client is ready for the video IPV" : "Waiting for the client to open their link"}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Join the call, ask the client to show each document and save a frame of it, then complete the IPV.
              {startedBy ? ` ${startedBy} is notified when it's completed.` : ""}
            </p>
            <div className="mt-4">
              <Button className="justify-center" onClick={() => setInCall(true)}>Join video IPV</Button>
            </div>
          </div>
        )}

        {status === "completed" && (
          <div className="mt-6 rounded-xl border border-emerald-100 bg-emerald-50/60 p-5 text-center">
            <CheckCircleIcon className="mx-auto h-12 w-12 text-emerald-500" aria-hidden="true" />
            <p className="mt-3 text-base font-bold text-slate-900">Video IPV completed</p>
            <p className="mt-1 text-sm text-slate-500">
              {startedBy ? `${startedBy} has been emailed and continues the account opening.` : "The account opening can continue in the RM portal."}
              {" "}You can close this page.
            </p>
            {session.hasReport && (
              <button type="button" className="mt-4 text-sm font-semibold text-brand-blue disabled:opacity-50" disabled={busy} onClick={downloadReport}>
                Download IPV report (PDF)
              </button>
            )}
          </div>
        )}

        {status === "cancelled" && (
          <p className="mt-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
            This video IPV was ended without completing it.{startedBy ? ` ${startedBy} can send a new one.` : ""}
          </p>
        )}

        {error && <p className="mt-6 text-sm text-red-500">{error}</p>}
      </Card>
      {inCall && <RmIpvCall token={token} onClose={onClose} />}
    </div>
  );
}
