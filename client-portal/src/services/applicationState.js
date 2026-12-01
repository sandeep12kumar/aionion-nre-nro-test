// client-portal session (TEST MODE), set by ContinuePage from the link the RM
// portal shows (/continue/<nre|nro>-<aadhaar|no-aadhaar>). Only the place in
// the flow is kept, in this browser; every value shown is the fixed sample
// application. Keys are prefixed client_ so they never collide with
// rm-portal's session on a shared origin.
const ACCOUNT_TYPE_KEY = "client_account_type";
const HAS_AADHAAR_KEY = "client_has_aadhaar";
const LINK_TOKEN_KEY = "client_link_token";
const PROGRESS_KEY = "client_test_progress";

const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage blocked (private window) -- the page still works for this visit */
  }
};

// "nre-aadhaar" -> { accountType: "NRE", hasAadhaar: true }; null if not a test link
export function parseLinkToken(token) {
  const match = String(token || "").toLowerCase().match(/^(nre|nro)-(aadhaar|no-aadhaar)$/);
  return match ? { accountType: match[1].toUpperCase(), hasAadhaar: match[2] === "aadhaar" } : null;
}

export function setClientSession({ token, accountType, hasAadhaar }) {
  write(LINK_TOKEN_KEY, token);
  write(HAS_AADHAAR_KEY, hasAadhaar ? "yes" : "no");
  write(PROGRESS_KEY, null);
  setAccountType(accountType);
}

export function isLoggedIn() {
  return Boolean(read(LINK_TOKEN_KEY));
}

export function getLinkToken() {
  return read(LINK_TOKEN_KEY);
}

// true -> the client e-signs with Aadhaar (the E-sign step is shown)
export function getHasAadhaar() {
  return read(HAS_AADHAAR_KEY) === "yes";
}

const REGIME_COLORS = { NRE: "#0023FF", NRO: "#FE667C" };

export function applyRegimeTheme() {
  if (typeof document === "undefined") return;
  document.documentElement.style.setProperty("--regime-color", REGIME_COLORS[getAccountType()]);
}

function setAccountType(accountType) {
  write(ACCOUNT_TYPE_KEY, accountType);
  applyRegimeTheme();
}

export function getAccountType() {
  return read(ACCOUNT_TYPE_KEY) === "NRO" ? "NRO" : "NRE";
}

export function getBasePath() {
  return getAccountType() === "NRE" ? "/nre" : "/nro";
}

// What the tester has done so far in this session: { emailVerified, paid,
// photo: { latitude, longitude, accuracy, sample }, esigned }
export function getProgress() {
  try {
    return JSON.parse(read(PROGRESS_KEY) || "{}");
  } catch {
    return {};
  }
}

export function setProgress(values) {
  write(PROGRESS_KEY, JSON.stringify({ ...getProgress(), ...values }));
}

export function clearSession() {
  write(ACCOUNT_TYPE_KEY, null);
  write(HAS_AADHAAR_KEY, null);
  write(LINK_TOKEN_KEY, null);
  write(PROGRESS_KEY, null);
}
