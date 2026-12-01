import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./index.css";

// One Amplify app serves both portals: the client portal lives under /nri/. If the host's rewrite
// rules send an /nri/... address (e.g. the client's IPV link) to this RM app, hand it over to the
// client portal's own index.html, which is a real file and always served.
const { pathname, search, hash } = window.location;
if (/^\/nri(\/|$)/.test(pathname)) {
  const to = pathname.replace(/^\/nri/, "") || "/";
  window.location.replace(`/nri/index.html?to=${encodeURIComponent(to + search + hash)}`);
} else {
  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>,
  );
}
