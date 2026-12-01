import { useCallback, useEffect, useRef, useState } from "react";
import { Button, ErrorBanner, Header, VideoTile, formatTime, useElapsed } from "./ipvUi";
import { useLocalMedia } from "./useLocalMedia";
import { STATUS_LABEL, useIpvCall } from "./useIpvCall";
import { useCallRecorder } from "./useCallRecorder";
import { IPV_DOCUMENTS } from "./ipvDocuments";
import { DEMO, formatDate } from "../demo/demoData";
import { getAccountType, getIpvFrames, setIpvFrames } from "../services/applicationState";

// Video frames vary in sharpness (focus hunting, the card moving, compression),
// so for a document a few frames are taken over about a second and the
// sharpest kept -- judged by the variance of the Laplacian (edge contrast).
function sharpness(canvas) {
  const w = Math.min(480, canvas.width);
  const h = Math.round((canvas.height / canvas.width) * w);
  const small = document.createElement("canvas");
  small.width = w;
  small.height = h;
  const ctx = small.getContext("2d");
  ctx.drawImage(canvas, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const g = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const lap = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w];
      sum += lap;
      sumSq += lap * lap;
      n++;
    }
  }
  return n ? sumSq / n - (sum / n) ** 2 : 0;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// TEST MODE: frames are kept in this browser tab (sessionStorage) and sent to
// the test Lambda only to build the report, so they're kept small.
const FRAME_MAX_WIDTH = 1280;
function toJpeg(canvas) {
  const scale = Math.min(1, FRAME_MAX_WIDTH / canvas.width);
  if (scale === 1) return canvas.toDataURL("image/jpeg", 0.82);
  const out = document.createElement("canvas");
  out.width = Math.round(canvas.width * scale);
  out.height = Math.round(canvas.height * scale);
  out.getContext("2d").drawImage(canvas, 0, 0, out.width, out.height);
  return out.toDataURL("image/jpeg", 0.82);
}

// The first frames arrive a moment after the call connects: wait up to ~3 s for them.
async function waitForFrames(video, ms = 3000) {
  for (let waited = 0; video && !video.videoWidth && waited < ms; waited += 100) await sleep(100);
  return Boolean(video?.videoWidth);
}

async function grabSharpestFrame(video, tries = 6, gapMs = 180) {
  if (!(await waitForFrames(video))) return null;
  let best = null;
  for (let i = 0; i < tries; i++) {
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    const score = sharpness(canvas);
    if (!best || score > best.score) best = { canvas, score };
    if (i < tries - 1) await sleep(gapMs);
  }
  return toJpeg(best.canvas);
}

// The live session photo: a screenshot of the RM's own call screen (client
// video, RM video, checklist, client details and location together), taken
// with the browser's screen capture -- it asks the RM to share this tab.
// Returns null when the RM declines or the browser can't capture the screen.
async function grabScreen() {
  if (!navigator.mediaDevices?.getDisplayMedia) return null;
  let stream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { displaySurface: "browser", frameRate: 5 },
      audio: false,
      preferCurrentTab: true, // Chrome / Edge: offer this tab first
      selfBrowserSurface: "include",
      surfaceSwitching: "exclude",
    });
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    await video.play();
    await sleep(500); // let the first frames arrive (and the picker close)
    if (!video.videoWidth) return null;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    return toJpeg(canvas);
  } catch {
    return null;
  } finally {
    stream?.getTracks().forEach((track) => track.stop());
  }
}

// Fallback live session photo: the client's and the RM's video side by side, with the time.
async function composeSession(remoteVideo, localStream) {
  if (!(await waitForFrames(remoteVideo))) return null;
  const own = document.createElement("video");
  own.muted = true;
  own.playsInline = true;
  own.srcObject = localStream || null;
  await own.play().catch(() => {});
  await sleep(200);
  const height = 540;
  const clientWidth = Math.round((remoteVideo.videoWidth / remoteVideo.videoHeight) * height);
  const rmWidth = own.videoWidth ? Math.round((own.videoWidth / own.videoHeight) * height) : 0;
  const canvas = document.createElement("canvas");
  canvas.width = clientWidth + rmWidth;
  canvas.height = height + 40;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(remoteVideo, 0, 0, clientWidth, height);
  if (rmWidth) ctx.drawImage(own, clientWidth, 0, rmWidth, height);
  own.srcObject = null;
  ctx.fillStyle = "#fff";
  ctx.font = "16px sans-serif";
  ctx.fillText(`Client  |  RM  |  ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST`, 12, height + 26);
  return toJpeg(canvas);
}

function Detail({ label, value }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="break-words text-sm font-medium text-slate-900">{value || "-"}</p>
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      <h2 className="mb-3 text-sm font-bold text-slate-900">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function LocationPanel({ location }) {
  if (!location) return <Panel title="Client location"><p className="text-sm text-slate-500">Not shared yet — the client shares it before joining.</p></Panel>;
  const lat = Number(location.latitude).toFixed(6);
  const lng = Number(location.longitude).toFixed(6);
  return (
    <Panel title="Client location">
      <Detail label="Place" value={location.place || "Place name not available"} />
      <Detail label="Latitude, longitude" value={`${lat}, ${lng}`} />
      <Detail label="Accuracy" value={location.accuracy != null ? `within ${Math.round(location.accuracy)} m` : null} />
      <Detail label="Recorded" value={formatTime(location.recordedAt)} />
      <a className="text-sm font-semibold text-brand-blue hover:underline" href={`https://www.google.com/maps?q=${lat},${lng}`} target="_blank" rel="noreferrer">
        Open in Google Maps
      </a>
    </Panel>
  );
}

// The values the live app reads off the passport and PAN card (OCR). TEST
// MODE: the fixed sample values, read-only.
const OCR_VALUES = {
  passport_front: [["Passport number", DEMO.ipv.passport.number], ["Name", DEMO.ipv.passport.name], ["Expiry date", formatDate(DEMO.ipv.passport.date)]],
  pan_card: [["PAN number", DEMO.ipv.pan.number], ["Name", DEMO.ipv.pan.name], ["Date of birth", formatDate(DEMO.ipv.pan.date)]],
};

function OcrValues({ type }) {
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-semibold text-slate-700">OCR values</p>
      <p className="text-xs text-amber-700">Test mode: OCR is simulated — these are the fixed sample values.</p>
      {OCR_VALUES[type].map(([label, value]) => (
        <div key={label} className="text-xs">
          <span className="text-slate-500">{label}</span>
          <p className="mt-0.5 rounded-lg border border-slate-200 bg-slate-100 px-2 py-1.5 text-sm text-slate-900">{value}</p>
        </div>
      ))}
    </div>
  );
}

// plain ASCII: the report PDF's standard font can't print an em dash
const REMARKS = "Test IPV - client verified on video, all documents shown.";

// The RM's side of the video IPV, full screen over the IPV step: see the
// client, ask for each document, save a frame of it, then complete the IPV.
// onClose(status, result) when it ends or the RM leaves the call:
//   status "completed" -> result { startedAt, endedAt, location, remarks, recording (Blob | null) }
export default function RmIpvCall({ room, requestedAt, onClose }) {
  useEffect(() => {
    const elements = [document.documentElement, document.body];
    const previous = elements.map((element) => element.style.overflow);
    elements.forEach((element) => { element.style.overflow = "hidden"; });
    return () => elements.forEach((element, index) => { element.style.overflow = previous[index]; });
  }, []);
  const media = useLocalMedia();
  const remoteVideo = useRef(null);
  const [location, setLocation] = useState(null);
  const [frames, setFrames] = useState(() => getIpvFrames());
  const [open, setOpen] = useState(() => IPV_DOCUMENTS.find((d) => !getIpvFrames()[d.type])?.type || null);
  const [asked, setAsked] = useState(null);
  const [savingType, setSavingType] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [startedAt, setStartedAt] = useState(null);

  useEffect(() => {
    media.start("user");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recorderRef = useRef(null);
  const sendRef = useRef(null);
  const onEvent = useCallback((event, data) => {
    if (event === "location") setLocation({ ...data, recordedAt: data?.recordedAt || new Date().toISOString() });
    // the client (re)joined: tell them whether the call is being recorded
    if (event === "peer:connected") sendRef.current?.("recording:state", { recording: Boolean(recorderRef.current?.recording) });
  }, []);
  const call = useIpvCall({ token: room, role: "rm", localStream: media.stream, active: Boolean(media.stream), onEvent });
  sendRef.current = call.send;
  const connected = call.status === "connected";
  useEffect(() => {
    if (connected && !startedAt) setStartedAt(new Date().toISOString());
  }, [connected, startedAt]);

  // The call is recorded from the moment the client's video connects until
  // the RM completes, ends or leaves the IPV (kept in this browser).
  const recorder = useCallRecorder({ remoteVideo, remoteStream: call.remoteStream, localStream: media.stream });
  recorderRef.current = recorder;
  const recordingStarted = useRef(false);
  useEffect(() => {
    if (connected && !recordingStarted.current) {
      recordingStarted.current = true;
      recorder.start();
      call.send("recording:state", { recording: true });
    }
  }, [connected, recorder, call]);

  const leave = async () => {
    setBusy(true);
    await recorder.stop();
    media.stop();
    onClose(null);
  };
  const timer = useElapsed(startedAt);

  const askToShow = (doc) => {
    setAsked(doc.type);
    call.send("doc:request", { type: doc.type, label: doc.label, instruction: doc.instruction });
  };

  const saveFrame = async (doc) => {
    setError("");
    setSavingType(doc.type);
    try {
      // the live session photo is the RM's whole call screen; documents are the client's video
      const image = doc.type === "session_frame"
        ? (await grabScreen()) || (await composeSession(remoteVideo.current, media.stream))
        : await grabSharpestFrame(remoteVideo.current);
      if (!image) {
        setError("The client's video isn't showing yet, so there's nothing to save.");
        return;
      }
      const next = { ...frames, [doc.type]: { image, capturedAt: new Date().toISOString() } };
      setFrames(next);
      setIpvFrames(next);
      setAsked(null);
      call.send("doc:captured", { docType: doc.type, label: doc.label });
      if (doc.type === "passport_front" || doc.type === "pan_card") setOpen(doc.type);
      else setOpen(IPV_DOCUMENTS.find((d) => d.type !== doc.type && !next[d.type])?.type || null);
    } finally {
      setSavingType(null);
    }
  };

  const finish = async (kind) => {
    if (kind === "cancel" && !window.confirm("End this video IPV without completing it? You'll need to send a new link.")) return;
    setBusy(true);
    setError("");
    const recording = await recorder.stop();
    await call.send("session:ended", { status: kind === "complete" ? "completed" : "cancelled" });
    await sleep(400); // let the message reach the client before the call closes
    media.stop();
    onClose(kind === "complete" ? "completed" : "cancelled", {
      startedAt: startedAt || new Date().toISOString(),
      endedAt: new Date().toISOString(),
      location,
      remarks: REMARKS,
      recording,
    });
  };

  const docs = IPV_DOCUMENTS;
  const savedCount = docs.filter((d) => frames[d.type]).length;
  const allSaved = savedCount === docs.length;
  const { personal, identity, addressProofs } = DEMO;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-50">
      <Header
        title={`Live verification: ${personal.fullName}`}
        subtitle={`${identity.pan} · ${getAccountType()} · Room ${room} · TEST MODE`}
        right={(
          <div className="flex flex-wrap items-center gap-3">
            <span ref={timer} className="font-mono text-sm font-semibold text-slate-700">00:00</span>
            {recorder.recording && (
              <span className="flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white">
                <span className="h-2 w-2 animate-pulse rounded-full bg-white" /> Recording
              </span>
            )}
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${connected ? "bg-emerald-50 text-emerald-700" : "bg-indigo-50 text-brand-blue"}`}>
              {STATUS_LABEL[call.status]}
            </span>
            <Button variant="outline" small onClick={leave} disabled={busy}>Leave call</Button>
            <Button variant="danger" small onClick={() => finish("cancel")} disabled={busy}>End IPV</Button>
          </div>
        )}
      />
      <main className="grid gap-5 p-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,0.75fr)] lg:p-6">
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-2xl bg-black">
            <VideoTile ref={remoteVideo} stream={call.remoteStream} label="Client video" className="aspect-video w-full object-contain" />
            <span className="absolute left-3 top-2 text-xs font-semibold text-white/80">Client</span>
            {!connected && (
              <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-white">
                {call.status === "waiting" ? "Waiting for the client to join…" : STATUS_LABEL[call.status]}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-36 overflow-hidden rounded-xl bg-black">
              <VideoTile stream={media.stream} muted mirrored label="Your video" className="aspect-video w-full" />
              <span className="absolute bottom-1 left-2 text-[10px] font-semibold text-white">You</span>
            </div>
            <Button variant="outline" small onClick={media.toggleMic}>{media.micOn ? "Mute" : "Unmute"}</Button>
            <Button variant="outline" small onClick={media.toggleCamera}>{media.cameraOn ? "Camera off" : "Camera on"}</Button>
            <span className="text-xs text-slate-500">{call.peerOnline ? "Client is online" : "Client is not on the call"}</span>
          </div>
          <ErrorBanner message={media.error || call.error || recorder.error} />
          {media.error && <Button variant="outline" small onClick={() => media.start("user")}>Try again</Button>}
          <LocationPanel location={location} />
        </div>

        <section className="flex flex-col rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Verification checklist</h2>
              <span className="text-xs text-slate-500">{savedCount}/{docs.length} saved</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-brand-blue transition-all" style={{ width: `${(savedCount / docs.length) * 100}%` }} />
            </div>
          </div>
          <ol className="flex-1 divide-y divide-slate-100">
            {docs.map((doc, i) => {
              const isOpen = open === doc.type;
              const saved = frames[doc.type];
              return (
                <li key={doc.type}>
                  <button type="button" className="flex w-full items-center gap-3 px-4 py-3 text-left" onClick={() => setOpen(isOpen ? null : doc.type)}>
                    <span className={`flex h-5 w-5 items-center justify-center rounded-full border text-[11px] ${saved ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300"}`}>
                      {saved ? "✓" : ""}
                    </span>
                    <span className="flex-1 text-sm font-semibold text-slate-900">{i + 1}. {doc.label}</span>
                    {saved && <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">Saved</span>}
                    <span className="text-slate-400">{isOpen ? "▴" : "▾"}</span>
                  </button>
                  {isOpen && (
                    <div className="space-y-3 px-4 pb-4 pl-12">
                      <p className="text-xs text-slate-500">{doc.instruction}</p>
                      {saved && OCR_VALUES[doc.type] && <OcrValues type={doc.type} />}
                      {saved && <img src={saved.image} alt={`${doc.label} as saved`} className="max-h-40 rounded-lg border border-slate-200" />}
                      {saved && <p className="text-xs text-emerald-700">Saved {formatTime(saved.capturedAt)}</p>}
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" small onClick={() => askToShow(doc)} disabled={!connected}>
                          {asked === doc.type ? "Asked — ask again" : "Ask client to show"}
                        </Button>
                        <Button small onClick={() => saveFrame(doc)} disabled={!connected || Boolean(savingType)}>
                          {savingType === doc.type ? "Saving…" : saved ? "Save again" : "Save frame"}
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          <div className="space-y-3 border-t border-slate-100 p-4">
            <label className="block text-xs font-semibold text-slate-600" htmlFor="remarks">Remarks</label>
            <textarea id="remarks" rows={2} value={REMARKS} readOnly className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-sm" />
            <ErrorBanner message={error} />
            <Button className="w-full" onClick={() => finish("complete")} disabled={busy || !allSaved || !location || Boolean(savingType)}>
              {busy ? "Completing…" : "Complete IPV"}
            </Button>
            {!allSaved && <p className="text-xs text-slate-500">Save all {docs.length} documents to complete the IPV.</p>}
            {allSaved && !location && <p className="text-xs text-slate-500">The client's location hasn't been received yet.</p>}
          </div>
        </section>

        <div className="space-y-4">
          <Panel title="Customer details">
            <Detail label="Name" value={personal.fullName} />
            <Detail label="Date of birth" value={formatDate(identity.dob)} />
            <Detail label="PAN" value={identity.pan} />
            <Detail label="Indian address proof" value={`${addressProofs.local.documentLabel} ${addressProofs.local.documentNumber}`} />
            <Detail label="Foreign ID" value={`${addressProofs.foreign.documentLabel} ${addressProofs.foreign.documentNumber}`} />
            <Detail label="Country of residence" value={personal.countryOfResidence} />
            <Detail label="Citizenship" value={personal.citizenship} />
            <Detail label="Overseas address" value={Object.values(addressProofs.foreign.address).filter(Boolean).join(", ")} />
            <Detail label="Phone" value={`${personal.phoneCountryCode.split(" ")[0]} ${personal.phoneNumber}`} />
          </Panel>
          <Panel title="Session">
            <Detail label="Requested" value={formatTime(requestedAt)} />
            <Detail label="Status" value={connected ? "Live" : STATUS_LABEL[call.status]} />
          </Panel>
        </div>
      </main>
    </div>
  );
}
