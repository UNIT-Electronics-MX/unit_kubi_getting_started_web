import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/theme.css";
import { KubiApp } from "./kubi/KubiApp";
import { kubiAsset } from "./kubi/content";

// El visor lee la ruta del decodificador local al crearse.
Object.assign(window, {
  ModelViewerElement: { dracoDecoderLocation: new URL(kubiAsset("draco/"), document.baseURI).href },
});

createRoot(document.getElementById("root")!).render(<StrictMode><KubiApp /></StrictMode>);
