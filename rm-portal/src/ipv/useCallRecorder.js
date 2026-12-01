import { useCallback, useEffect, useRef, useState } from "react";

// Records the video IPV in the RM's browser: the client's video full frame,
// the RM's own camera in a corner, and both voices. TEST MODE: the recording
// stays in this browser tab (nothing is uploaded) -- stop() returns it as a
// Blob for the "Download video call recording" button.
// The recording continues if the client's video drops and comes back (the
// canvas keeps drawing whatever the <video> shows).

const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 15;

function pickMimeType() {
  const candidates = ["video/mp4;codecs=avc1,mp4a", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  return candidates.find((t) => window.MediaRecorder?.isTypeSupported?.(t)) || "";
}

export function useCallRecorder({ remoteVideo, remoteStream, localStream }) {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const state = useRef(null);

  // the client's audio can change when the call reconnects: keep it wired up
  useEffect(() => {
    const s = state.current;
    if (!s || !remoteStream) return;
    try {
      s.remoteSource?.disconnect();
      if (remoteStream.getAudioTracks().length) {
        s.remoteSource = s.audio.createMediaStreamSource(remoteStream);
        s.remoteSource.connect(s.mix);
      }
    } catch {
      /* the recording carries on without the new audio */
    }
  }, [remoteStream]);

  const start = useCallback(() => {
    if (state.current) return;
    if (!window.MediaRecorder) {
      setError("This browser can't record the call. Please use an up-to-date Chrome or Edge.");
      return;
    }
    const mimeType = pickMimeType();

    // picture: the client full frame, the RM in the bottom-right corner
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext("2d");
    const own = document.createElement("video");
    own.muted = true;
    own.playsInline = true;
    own.srcObject = localStream || null;
    own.play().catch(() => {});
    const draw = () => {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      const v = remoteVideo.current;
      if (v?.videoWidth) {
        const scale = Math.min(WIDTH / v.videoWidth, HEIGHT / v.videoHeight);
        const w = v.videoWidth * scale;
        const h = v.videoHeight * scale;
        ctx.drawImage(v, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
      }
      if (own.videoWidth) {
        const w = 240;
        const h = (own.videoHeight / own.videoWidth) * w;
        ctx.drawImage(own, WIDTH - w - 16, HEIGHT - h - 16, w, h);
      }
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(12, 12, 330, 26);
      ctx.fillStyle = "#fff";
      ctx.font = "14px sans-serif";
      ctx.fillText(`TEST · ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST`, 20, 30);
    };
    const timer = setInterval(draw, 1000 / FPS);

    // sound: both voices mixed
    const audio = new AudioContext();
    const mix = audio.createMediaStreamDestination();
    let remoteSource = null;
    try {
      if (localStream?.getAudioTracks().length) audio.createMediaStreamSource(localStream).connect(mix);
      if (remoteStream?.getAudioTracks().length) {
        remoteSource = audio.createMediaStreamSource(remoteStream);
        remoteSource.connect(mix);
      }
    } catch {
      /* record without sound rather than not at all */
    }

    const stream = new MediaStream([...canvas.captureStream(FPS).getVideoTracks(), ...mix.stream.getAudioTracks()]);
    let recorder;
    try {
      recorder = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), videoBitsPerSecond: 1_200_000 });
    } catch {
      clearInterval(timer);
      audio.close().catch(() => {});
      setError("This browser can't record the call. Please use an up-to-date Chrome or Edge.");
      return;
    }
    const s = { recorder, timer, audio, mix, remoteSource, own, chunks: [] };
    state.current = s;
    recorder.ondataavailable = (e) => {
      if (e.data?.size) s.chunks.push(e.data);
    };
    recorder.start(4000);
    setRecording(true);
    setError("");
  }, [localStream, remoteStream, remoteVideo]);

  // Stops recording and returns it (a Blob), or null. Safe to call twice.
  const stop = useCallback(async () => {
    const s = state.current;
    if (!s) return null;
    state.current = null;
    setRecording(false);
    await new Promise((resolve) => {
      if (s.recorder.state === "inactive") return resolve();
      s.recorder.addEventListener("stop", resolve, { once: true });
      s.recorder.stop();
    });
    clearInterval(s.timer);
    s.own.srcObject = null;
    s.audio.close().catch(() => {});
    return s.chunks.length ? new Blob(s.chunks, { type: s.recorder.mimeType || "video/webm" }) : null;
  }, []);

  useEffect(() => () => {
    const s = state.current;
    if (s) {
      clearInterval(s.timer);
      if (s.recorder.state !== "inactive") s.recorder.stop();
    }
  }, []);

  return { recording, error, start, stop };
}
