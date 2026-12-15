import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { saveGuest } from "./lib/api.js";
import "@fontsource/roboto-condensed/400.css";
import "@fontsource/roboto-condensed/500.css";
import "@fontsource/roboto-condensed/600.css";
import "@fontsource/roboto-condensed/700.css";
import "./styles.css";

// /signout forgets the guest saved on this phone, then shows the name screen at the normal address
if (location.pathname.replace(/\/+$/, "") === "/signout") {
  saveGuest(null);
  history.replaceState(null, "", "/");
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
