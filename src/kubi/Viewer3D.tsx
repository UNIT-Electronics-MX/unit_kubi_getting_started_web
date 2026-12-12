import { createElement, useEffect, useRef, useState } from "react";
import type { ModelViewerElement } from "@google/model-viewer";
import { kubiAsset } from "./content";
import s from "./Viewer3D.module.css";
import { FullscreenButton } from "./Fullscreen";
import { AxisGizmo } from "./AxisGizmo";

export type ViewerClip = { start: number; end: number; play?: boolean };

export function Viewer3D({ clip, orbit = "35deg 60deg auto", target = "auto auto auto", playbackLabel, onPlay }: {
  clip: ViewerClip;
  orbit?: string;
  target?: string;
  playbackLabel: string;
  onPlay: () => void;
}) {
  const ref = useRef<ModelViewerElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [engine, setEngine] = useState<"loading" | "ready" | "error">("loading");
  const [model, setModel] = useState<"loading" | "ready" | "error">("loading");
  const [orientation, setOrientation] = useState<{ theta: number; phi: number }>();

  useEffect(() => {
    let disposed = false;
    void import("@google/model-viewer").then(
      ({ ModelViewerElement }) => {
        if (disposed) return;
        ModelViewerElement.dracoDecoderLocation = new URL(kubiAsset("draco/"), document.baseURI).href;
        setEngine("ready");
      },
      () => { if (!disposed) setEngine("error"); },
    );
    return () => { disposed = true; };
  }, []);

  useEffect(() => {
    const viewer = ref.current;
    if (!viewer || engine !== "ready") return;
    const syncOrientation = () => {
      const { theta, phi } = viewer.getCameraOrbit();
      setOrientation((previous) => previous?.theta === theta && previous.phi === phi ? previous : { theta, phi });
    };
    const loaded = () => {
      setModel("ready");
      syncOrientation();
    };
    const failed = () => setModel("error");
    viewer.addEventListener("load", loaded);
    viewer.addEventListener("error", failed);
    viewer.addEventListener("camera-change", syncOrientation);
    viewer.setAttribute("src", kubiAsset("kubi-ensamble-cableado.glb"));
    return () => {
      viewer.removeEventListener("load", loaded);
      viewer.removeEventListener("error", failed);
      viewer.removeEventListener("camera-change", syncOrientation);
    };
  }, [engine]);

  useEffect(() => {
    const viewer = ref.current;
    if (!viewer || model !== "ready" || !viewer.availableAnimations.length) return;

    viewer.play({ repetitions: 1, pingpong: false });
    // La duración está disponible al activar la animación. Evita llegar al punto de reinicio.
    const end = Math.min(clip.end, viewer.duration - 0.001);
    viewer.currentTime = clip.play ? clip.start : end;
    if (!clip.play) {
      viewer.pause();
      return;
    }

    let frame: number;
    const stopAtEnd = () => {
      if (viewer.currentTime >= end || viewer.paused) {
        // Si el clip completo ya acabó, reactiva la acción antes de buscar la pose.
        viewer.play({ repetitions: 1, pingpong: false });
        viewer.currentTime = end;
        viewer.pause();
      } else {
        frame = requestAnimationFrame(stopAtEnd);
      }
    };
    frame = requestAnimationFrame(stopAtEnd);
    return () => {
      cancelAnimationFrame(frame);
      viewer.pause();
    };
  }, [model, clip]);

  return (
    <div ref={stageRef} className={s.stage}>
      <div className={s.canvas}>
        {engine === "ready" && createElement("model-viewer", {
          ref,
          className: s.viewer,
          alt: "Kubi Basic en 3D",
          "camera-controls": "",
          "camera-orbit": orbit,
          "camera-target": target,
          "min-camera-orbit": "auto 2deg auto",
          "max-camera-orbit": "auto 178deg auto",
          "touch-action": "none",
          "interaction-prompt": "none",
          "shadow-intensity": ".8",
          exposure: "0.95",
          "tone-mapping": "neutral",
          "environment-image": "neutral",
          loading: "eager",
        })}
        {model !== "ready" && (
          <p className={s.status} role="status">
            {engine === "error" || model === "error" ? "No se pudo cargar el modelo 3D." : "Cargando modelo 3D…"}
          </p>
        )}
        {model === "ready" && orientation && <div className={s.axisGizmo}><AxisGizmo {...orientation} /></div>}
      </div>
      <div className={s.toolbar}>
        <button type="button" className={s.playback} disabled={model !== "ready"} onClick={onPlay}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3l8 5-8 5z" /></svg>
          {playbackLabel}
        </button>
        <span className={s.hint}>Arrastra para girar</span>
        <FullscreenButton target={stageRef} />
      </div>
    </div>
  );
}
