import { useCallback, useEffect, useRef, useState } from "react";
import Peer from "peerjs";

// TEST MODE video call between the RM and the client (WebRTC).
//
// The live app passes the call setup messages through its backend, which
// keeps them in Postgres (Lambda runs many instances, so they can't live in
// memory). The test app has no database, so the setup goes through a PeerJS
// broker instead: by default the free PeerJS cloud server, which also
// provides STUN/TURN. The video and the RM's prompts (data channel) go
// directly between the two browsers; nothing passes through our Lambda.
// The same file is used by rm-portal and client-portal.
//
// Each side registers as  aionion-nri-test-<room>-rm  /  ...-client.
// The RM dials the client (a data connection + the media call) and redials
// until the client is there, so either side can join first and a refreshed
// tab reconnects by itself.
//
// onEvent(event, data):
//   client receives: doc:request, doc:clear, doc:captured, recording:state, session:ended
//   rm receives:     location
//   both:            peer:connected (the data channel to the other side is open)
//
// Optional build settings (both portals must use the same ones):
//   VITE_PEERJS_HOST, VITE_PEERJS_PORT, VITE_PEERJS_PATH, VITE_PEERJS_KEY,
//   VITE_PEERJS_SECURE  -- your own PeerJS server instead of the cloud one
//   VITE_ICE_SERVERS    -- JSON list of RTCIceServer (STUN / TURN)

export const STATUS_LABEL = {
  idle: "Not connected",
  joining: "Joining…",
  waiting: "Waiting for the other side to join",
  connecting: "Connecting video…",
  connected: "Connected",
  reconnecting: "Connection lost, reconnecting…",
  replaced: "Opened in another window",
  ended: "Call ended",
  error: "Connection problem",
};

const PREFIX = "aionion-nri-test";
export const peerIdFor = (room, role) => `${PREFIX}-${String(room).replace(/[^A-Za-z0-9]/g, "")}-${role}`;

const DIAL_RETRY_MS = 3000;
const CONNECT_TIMEOUT_MS = 15000;
const ID_RETRY_MS = 3000;
const ID_RETRIES = 15; // ~45 s for a closed tab's id to be released

function peerOptions() {
  const env = import.meta.env;
  const options = { debug: 1 };
  if (env.VITE_PEERJS_HOST) {
    options.host = env.VITE_PEERJS_HOST;
    options.port = Number(env.VITE_PEERJS_PORT || 443);
    options.path = env.VITE_PEERJS_PATH || "/";
    options.secure = env.VITE_PEERJS_SECURE !== "false";
    if (env.VITE_PEERJS_KEY) options.key = env.VITE_PEERJS_KEY;
  }
  try {
    const iceServers = JSON.parse(env.VITE_ICE_SERVERS || "null");
    if (Array.isArray(iceServers) && iceServers.length) options.config = { iceServers };
  } catch {
    console.warn("[IPV] VITE_ICE_SERVERS is not valid JSON -- using PeerJS's default STUN/TURN servers");
  }
  return options;
}

// The client shows documents to the camera: when the connection is weak,
// keep the resolution (text stays readable) and lower the frame rate instead.
function sharpenVideo(conn) {
  for (const sender of conn?.getSenders?.() || []) {
    if (sender.track?.kind !== "video") continue;
    try {
      const params = sender.getParameters();
      if (!params.encodings?.length) continue;
      params.degradationPreference = "maintain-resolution";
      params.encodings[0].maxBitrate = 2_500_000;
      sender.setParameters(params).catch(() => {});
    } catch {
      /* not supported */
    }
  }
}

export function useIpvCall({ token: room, role, localStream, active, onEvent }) {
  const [status, setStatus] = useState("idle");
  const [remoteStream, setRemoteStream] = useState(null);
  const [peerOnline, setPeerOnline] = useState(false);
  const [error, setError] = useState("");

  const peerRef = useRef(null);
  const callRef = useRef(null);
  const connRef = useRef(null);
  const stream = useRef(localStream);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;
  stream.current = localStream;

  const send = useCallback(async (event, data) => {
    const conn = connRef.current;
    if (conn?.open) conn.send({ event, data: data ?? {} });
  }, []);

  useEffect(() => {
    if (!active || !localStream || !room) return undefined;
    let stopped = false;
    let ended = false;
    let connected = false;
    let idRetries = 0;
    const timers = new Set();
    const later = (fn, ms) => {
      const t = setTimeout(() => {
        timers.delete(t);
        if (!stopped) fn();
      }, ms);
      timers.add(t);
      return t;
    };
    let connectTimer = null;
    const otherId = peerIdFor(room, role === "rm" ? "client" : "rm");

    const dropCall = () => {
      clearTimeout(connectTimer);
      const call = callRef.current;
      const conn = connRef.current;
      callRef.current = null;
      connRef.current = null;
      call?.close();
      conn?.close();
      connected = false;
      setRemoteStream(null);
      setPeerOnline(false);
    };

    const endCall = () => {
      ended = true;
      dropCall();
      setStatus("ended");
    };

    // The other side went away: the RM redials, the client waits for that.
    const lost = () => {
      if (stopped || ended) return;
      const wasConnected = connected;
      dropCall();
      setStatus(wasConnected ? "reconnecting" : "waiting");
      if (role === "rm") later(dial, wasConnected ? 1000 : DIAL_RETRY_MS); // eslint-disable-line no-use-before-define
    };

    const watchCall = (call) => {
      callRef.current = call;
      call.on("stream", (remote) => {
        if (callRef.current !== call) return;
        connected = true;
        clearTimeout(connectTimer);
        setRemoteStream(remote);
        setStatus("connected");
        if (role === "client") sharpenVideo(call.peerConnection);
      });
      call.on("close", () => {
        if (callRef.current === call) lost();
      });
      call.on("error", () => {
        if (callRef.current === call) lost();
      });
      const pc = call.peerConnection;
      pc?.addEventListener("connectionstatechange", () => {
        if (callRef.current !== call) return;
        if (pc.connectionState === "connected" && connected) setStatus("connected");
        else if (pc.connectionState === "disconnected") setStatus("reconnecting");
        else if (pc.connectionState === "failed") lost();
      });
    };

    const watchConn = (conn) => {
      connRef.current = conn;
      conn.on("open", () => {
        if (connRef.current !== conn) return;
        setPeerOnline(true);
        if (!connected) setStatus("connecting");
        onEventRef.current?.("peer:connected", {});
      });
      conn.on("data", (message) => {
        if (connRef.current !== conn || !message?.event) return;
        onEventRef.current?.(message.event, message.data);
        if (message.event === "session:ended") endCall();
      });
      conn.on("close", () => {
        if (connRef.current === conn) lost();
      });
      conn.on("error", () => {
        if (connRef.current === conn) lost();
      });
    };

    // RM: call the client (data channel for the prompts + the media call).
    function dial() {
      const peer = peerRef.current;
      if (stopped || ended || role !== "rm" || !peer || peer.destroyed || peer.disconnected || callRef.current) return;
      watchConn(peer.connect(otherId, { serialization: "json", reliable: true }));
      watchCall(peer.call(otherId, stream.current));
      clearTimeout(connectTimer);
      connectTimer = later(() => {
        if (!connected) lost();
      }, CONNECT_TIMEOUT_MS);
    }

    function openPeer() {
      if (stopped) return;
      setStatus("joining");
      const peer = new Peer(peerIdFor(room, role), peerOptions());
      peerRef.current = peer;

      peer.on("open", () => {
        if (stopped) return;
        idRetries = 0;
        setError("");
        setStatus((s) => (s === "connected" ? s : "waiting"));
        if (role === "rm") dial();
      });

      peer.on("error", (err) => {
        if (stopped) return;
        switch (err.type) {
          case "peer-unavailable": // RM: the client hasn't joined (yet)
            dropCall();
            setStatus("waiting");
            later(dial, DIAL_RETRY_MS);
            return;
          case "unavailable-id": // this side is open in another tab (or a closed tab's id isn't released yet)
            peer.destroy();
            idRetries += 1;
            if (idRetries > ID_RETRIES) {
              setStatus("replaced");
              setError("This call is already open in another window or device. Close it there, then reload this page.");
              return;
            }
            later(openPeer, ID_RETRY_MS);
            return;
          case "browser-incompatible":
            setStatus("error");
            setError("This browser can't make video calls. Please use an up-to-date Chrome, Safari or Edge.");
            return;
          case "network":
          case "server-error":
          case "socket-error":
          case "socket-closed":
          case "disconnected":
            setStatus((s) => (s === "connected" ? s : "reconnecting"));
            if (peer.destroyed) later(openPeer, ID_RETRY_MS);
            return;
          default:
            console.warn("[IPV] peer error", err.type, err);
        }
      });

      // lost the broker (not the call): reconnect to it, the media carries on
      peer.on("disconnected", () => {
        if (stopped || peer.destroyed) return;
        later(() => {
          if (!peer.destroyed && peer.disconnected) peer.reconnect();
        }, 2000);
      });

      if (role === "client") {
        peer.on("connection", (conn) => {
          if (ended) return conn.close();
          if (connRef.current && connRef.current !== conn) connRef.current.close();
          watchConn(conn);
        });
        peer.on("call", (call) => {
          if (ended) return call.close();
          const previous = callRef.current;
          callRef.current = null;
          previous?.close();
          call.answer(stream.current);
          watchCall(call);
          setStatus((s) => (s === "connected" ? s : "connecting"));
        });
      }
    }

    // release this side's id straight away when the tab closes, so a reload rejoins at once
    const release = () => peerRef.current?.destroy();
    window.addEventListener("pagehide", release);

    setError("");
    openPeer();
    return () => {
      stopped = true;
      window.removeEventListener("pagehide", release);
      timers.forEach(clearTimeout);
      clearTimeout(connectTimer);
      dropCall();
      peerRef.current?.destroy();
      peerRef.current = null;
    };
    // join once per call; the stream is swapped below without rejoining
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, Boolean(localStream), room, role]);

  // A new camera (front / back switch): swap the tracks in place.
  useEffect(() => {
    const conn = callRef.current?.peerConnection;
    if (!conn || !localStream) return;
    for (const track of localStream.getTracks()) {
      const sender = conn.getSenders().find((s) => s.track?.kind === track.kind);
      if (sender) sender.replaceTrack(track).catch(() => {});
    }
  }, [localStream]);

  return { status, remoteStream, peerOnline, error, send };
}
