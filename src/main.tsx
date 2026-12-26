import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/theme.css";
import { KubiApp } from "./kubi/KubiApp";

createRoot(document.getElementById("root")!).render(<StrictMode><KubiApp /></StrictMode>);
