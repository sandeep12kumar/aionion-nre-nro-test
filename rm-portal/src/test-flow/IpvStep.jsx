import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import OnboardingShell from "../components/layout/OnboardingShell";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import { CheckCircleIcon } from "../components/ui/icons";
import RmIpvCall from "../ipv/RmIpvCall";
import { DEMO, clientPortalUrl, downloadIpvReport, saveBlob } from "../demo/demoData";
import { getIpv, setIpv, getIpvFrames, setIpvFrames, getAccountType } from "../services/applicationState";
import { LiveNote } from "./ui";

const newRoom = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, "0")).join("");

// The call recording stays in this browser tab (test mode): kept here so it
// survives moving between steps, until the page is reloaded.
let lastRecording = null;

function CopyLink({ link }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="mt-2 flex flex-col gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 sm:flex-row sm:items-center">
      <span className="min-w-0 flex-1 break-all text-xs text-slate-600">{link}</span>
      <div className="flex shrink-0 gap-3">
        <button type="button" className="text-xs font-semibold text-brand-blue" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
        <a className="text-xs font-semibold text-brand-blue" href={link} target="_blank" rel="noreferrer">Open ↗</a>
      </div>
    </div>
  );
}

// The RM's first step for each client (/ipv). TEST MODE: "Send video IPV
// link" makes a call room and shows the client's link here instead of
// emailing it -- open it on another device (or another browser) as the
// client, then join the call from here. The call is a real two-way video
// call; the frames, recording and report stay in this browser.
export default function IpvStep() {
  const navigate = useNavigate();
  const [ipv, setIpvState] = useState(getIpv());
  const [inCall, setInCall] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const update = useCallback((values) => {
    setIpv(values);
    setIpvState(getIpv());
  }, []);

  const sendLink = (e) => {
    e?.preventDefault();
    setError("");
    setIpvFrames(null);
    lastRecording = null;
    setIpv(null);
    update({ room: newRoom(), status: "requested", requestedAt: new Date().toISOString() });
    setNotice("Test mode: no email is sent. Open the link below as the client.");
  };

  const onClose = useCallback((status, result) => {
    setInCall(false);
    if (!status) return;
    if (status === "completed") {
      lastRecording = result?.recording || null;
      update({
        status, startedAt: result.startedAt, endedAt: result.endedAt, location: result.location, remarks: result.remarks,
        recordingSize: result.recording?.size || 0,
      });
      setNotice("Video IPV completed.");
    } else {
      update({ status });
      setNotice("");
    }
  }, [update]);

  const report = async () => {
    setError("");
    setBusy(true);
    try {
      await downloadIpvReport({
        attemptId: ipv.room, accountType: getAccountType(), startedAt: ipv.startedAt, endedAt: ipv.endedAt,
        remarks: ipv.remarks, location: ipv.location, frames: getIpvFrames(), recording: { size: ipv.recordingSize || 0 },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const status = ipv?.status || null;
  const link = ipv?.room ? `${clientPortalUrl()}/ipv/${ipv.room}` : "";
  const open = status === "requested";

  return (
    <OnboardingShell currentStepId="ipv">
      <Card className="p-8">
        <div>
          <p className="text-xs font-semibold tracking-wide text-pink-500">FIRST STEP</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Video IPV</h2>
          <p className="mt-1 text-sm text-slate-500">
            Verify the client on a video call before filling in their account opening details. They'll get the link by
            email and join from their phone or laptop.
          </p>
        </div>

        {!status || status === "cancelled" ? (
          <form onSubmit={sendLink} className="mt-8 space-y-5">
            {status === "cancelled" && (
              <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
                The last video IPV was ended without completing it. Send a new link to try again.
              </p>
            )}
            <Input
              label="Client's email address"
              required
              type="email"
              value={DEMO.client.email}
              readOnly
              helperText="The video IPV link is sent here. Use the email the client will verify for the account."
            />
            <Input
              label="IPV RM's email address (optional)"
              type="email"
              value=""
              readOnly
              placeholder="Leave empty to do the video IPV yourself"
              helperText="When another RM does the video call, enter their email: they get the call link by email, and you continue here once the IPV is completed."
            />
            <LiveNote>the link is emailed to the client (and to the IPV RM, if one is entered). Here it's shown on the next screen instead.</LiveNote>
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" className="text-sm font-semibold text-slate-500 hover:text-slate-700"
                onClick={() => { update({ status: "skipped" }); navigate("/account-type"); }}>
                Skip the video call (test mode) →
              </button>
              <Button type="submit" className="justify-center">Send video IPV link →</Button>
            </div>
          </form>
        ) : status === "completed" || status === "skipped" ? (
          <div className="mt-8 rounded-xl border border-emerald-100 bg-emerald-50/60 p-5 text-center">
            <CheckCircleIcon className="mx-auto h-12 w-12 text-emerald-500" aria-hidden="true" />
            <p className="mt-3 text-base font-bold text-slate-900">{status === "skipped" ? "Video IPV skipped (test mode)" : "Video IPV completed"}</p>
            <p className="mt-1 text-sm text-slate-500">{DEMO.personal.fullName} · {DEMO.client.email.toLowerCase()}</p>
            {status === "completed" && (
              <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2">
                <button type="button" className="text-sm font-semibold text-brand-blue disabled:opacity-50" disabled={busy} onClick={report}>
                  {busy ? "Preparing the report…" : "Download IPV report (PDF)"}
                </button>
                {lastRecording ? (
                  <button type="button" className="text-sm font-semibold text-brand-blue"
                    onClick={() => saveBlob(lastRecording, `IPV_TEST_${DEMO.identity.pan}.${lastRecording.type.includes("mp4") ? "mp4" : "webm"}`)}>
                    Download video call recording
                  </button>
                ) : (
                  <span className="text-sm text-slate-400">{ipv.recordingSize ? "The recording was kept in the browser tab that ran the call" : "No call recording saved"}</span>
                )}
              </div>
            )}
            <div className="mt-6 flex flex-col items-center gap-3">
              <Button className="justify-center" onClick={() => navigate("/account-type")}>
                Continue to account opening →
              </Button>
              <button type="button" className="text-xs font-semibold text-slate-500 hover:text-slate-700" onClick={sendLink}>
                Do the video IPV again
              </button>
            </div>
          </div>
        ) : open ? (
          <div className="mt-8 space-y-5">
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-5">
              <p className="text-xs font-semibold tracking-wide text-pink-500">LINK FOR {DEMO.client.email}</p>
              <p className="mt-1 text-base font-bold text-slate-900">Open the client's link, then join the call</p>
              <p className="mt-1 text-sm text-slate-600">
                Open this link on another phone or laptop (or another browser) as the client. Either side can join first.
              </p>
              <CopyLink link={link} />
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button className="justify-center" onClick={() => setInCall(true)}>Join video IPV</Button>
                <button type="button" className="text-sm font-semibold text-slate-500 hover:text-slate-700" onClick={sendLink}>
                  Send a new link
                </button>
              </div>
            </div>
            <LiveNote>the RM sees whether the client has opened the link before joining. In test mode, just join — the call screen shows when the client is there.</LiveNote>
          </div>
        ) : null}

        {notice && <p className="mt-4 text-sm text-emerald-700">{notice}</p>}
        {error && <p className="mt-4 text-sm text-red-500">{error}</p>}
      </Card>
      {inCall && ipv?.room && <RmIpvCall room={ipv.room} requestedAt={ipv.requestedAt} onClose={onClose} />}
    </OnboardingShell>
  );
}
