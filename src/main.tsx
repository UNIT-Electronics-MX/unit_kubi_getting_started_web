import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { KubiApp } from "./kubi/KubiApp";
import "./styles/tokens.css";
import "./styles/base.css";
import "./kubi/theme.css";

createRoot(document.getElementById("root")!).render(<StrictMode><KubiApp /></StrictMode>);
