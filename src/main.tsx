import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
// Schriften liegen im Projekt (über npm gebündelt), damit kein Aufruf an Google Fonts geht.
import "@fontsource/literata/400.css";
import "@fontsource/literata/400-italic.css";
import "@fontsource/literata/600.css";
import "@fontsource/pixelify-sans/400.css";
import "@fontsource/pixelify-sans/500.css";
import "@fontsource/vt323/400.css";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
