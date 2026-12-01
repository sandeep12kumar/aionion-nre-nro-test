import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./index.css";

// Restore the address the RM app handed over (see rm-portal/src/main.jsx), e.g.
// /nri/index.html?to=/ipv/abc123  ->  /nri/ipv/abc123
const to = new URLSearchParams(window.location.search).get("to");
if (to && to.startsWith("/") && !to.startsWith("//")) {
  window.history.replaceState(null, "", `/nri${to}`);
} else if (window.location.pathname === "/nri/index.html") {
  window.history.replaceState(null, "", "/nri/");
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter basename="/nri">
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
