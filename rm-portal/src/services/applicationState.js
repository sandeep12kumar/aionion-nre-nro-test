// rm-portal session (TEST MODE). Only the RM's place in the flow is kept, in
// this browser -- every value shown on the steps is the fixed sample
// application (demo/demoData.js). Keys are prefixed rm_ so they never collide
// with client-portal's session on a shared origin.
const RM_EMAIL_KEY = "rm_email";
const ACCOUNT_TYPE_KEY = "rm_account_type";
const HAS_AADHAAR_KEY = "rm_has_aadhaar";
const IPV_KEY = "rm_ipv";
const IPV_FRAMES_KEY = "rm_ipv_frames";

const read = (storage, key) => {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
};
const write = (storage, key, value) => {
  try {
    if (value == null) storage.removeItem(key);
    else storage.setItem(key, value);
  } catch {
    /* storage blocked (private window) -- the page still works for this visit */
  }
};

export function setRmEmail(email) {
  write(localStorage, RM_EMAIL_KEY, email);
}

export function getRmEmail() {
  return read(localStorage, RM_EMAIL_KEY) || "";
}

export function isLoggedIn() {
  return Boolean(getRmEmail());
}

// Mirrors tailwind.config.js's theme.colors.brand. Once an account type is
// chosen, primary buttons / progress switch to that regime's solid color via
// the --regime-color CSS custom property.
const REGIME_COLORS = { NRE: "#0023FF", NRO: "#FE667C" };

export function applyRegimeTheme() {
  if (typeof document === "undefined") return;
  document.documentElement.style.setProperty("--regime-color", REGIME_COLORS[getAccountType()]);
}

// NRE or NRO -- the test flow starts on NRE; the RM can pick NRO to see that branch.
export function setAccountType(accountType) {
  write(localStorage, ACCOUNT_TYPE_KEY, accountType);
  applyRegimeTheme();
}

export function getAccountType() {
  return read(localStorage, ACCOUNT_TYPE_KEY) === "NRO" ? "NRO" : "NRE";
}

export function hasChosenAccountType() {
  return ["NRE", "NRO"].includes(read(localStorage, ACCOUNT_TYPE_KEY));
}

export function getBasePath() {
  return getAccountType() === "NRE" ? "/nre" : "/nro";
}

// "Do you have an Aadhaar card?" -- Yes: DigiLocker + Aadhaar e-sign by the
// client; No: the RM's collected signature only. null = unanswered.
export function setHasAadhaar(hasAadhaar) {
  write(localStorage, HAS_AADHAAR_KEY, hasAadhaar ? "yes" : "no");
}

export function getHasAadhaar() {
  const value = read(localStorage, HAS_AADHAAR_KEY);
  return value === "yes" ? true : value === "no" ? false : null;
}

// The video IPV: { room, status: requested | completed | cancelled | skipped,
// startedAt, endedAt, location, remarks, recordingSize }.
export function getIpv() {
  try {
    return JSON.parse(read(localStorage, IPV_KEY) || "null");
  } catch {
    return null;
  }
}

export function setIpv(values) {
  write(localStorage, IPV_KEY, values === null ? null : JSON.stringify({ ...(getIpv() || {}), ...values }));
}

export function isIpvDone() {
  const ipv = getIpv();
  return Boolean(ipv && (ipv.status === "completed" || ipv.status === "skipped"));
}

// The frames the RM saved in the call ({ <docType>: { image, capturedAt } }),
// for the IPV report. Kept for this browser tab only.
export function getIpvFrames() {
  try {
    return JSON.parse(read(sessionStorage, IPV_FRAMES_KEY) || "{}");
  } catch {
    return {};
  }
}

export function setIpvFrames(frames) {
  write(sessionStorage, IPV_FRAMES_KEY, frames ? JSON.stringify(frames) : null);
}

// "Start over" / "Start a new application": keeps the RM signed in.
export function clearApplication() {
  write(localStorage, ACCOUNT_TYPE_KEY, null);
  write(localStorage, HAS_AADHAAR_KEY, null);
  write(localStorage, IPV_KEY, null);
  setIpvFrames(null);
  applyRegimeTheme();
}

export function clearSession() {
  clearApplication();
  write(localStorage, RM_EMAIL_KEY, null);
}
