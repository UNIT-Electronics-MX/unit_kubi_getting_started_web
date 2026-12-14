import { createElement, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ModelViewerElement } from "@google/model-viewer";
import { kubiAsset } from "./content";
import s from "./Viewer3D.module.css";
import { FullscreenButton } from "./Fullscreen";
import { AxisGizmo } from "./AxisGizmo";

export type ViewerClip = { start: number; end: number };

export function Viewer3D({ clip, file, alt, onSwitch, isolated = false, orbit = "35deg 60deg auto", target = "auto auto auto", playbackLabel }: {
  clip: ViewerClip;
  file: string;
  alt: string;
  isolated?: boolean;
  onSwitch?: () => void;
  orbit?: string;
  target?: string;
  playbackLabel: string;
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
      // El frente y la tapa comparten este material en el ensamble y en las piezas sueltas.
      const shell = viewer.model?.getMaterialByName("ABS (azul)");
      if (shell?.isLoaded) {
        shell.pbrMetallicRoughness.setBaseColorFactor("#54738f");
        shell.pbrMetallicRoughness.setRoughnessFactor(0.92);
      }
      setModel(isolated || viewer.availableAnimations.length ? "ready" : "error");
      syncOrientation();
    };
    const failed = () => setModel("error");
    viewer.addEventListener("load", loaded);
    viewer.addEventListener("error", failed);
    viewer.addEventListener("camera-change", syncOrientation);
    viewer.setAttribute("src", kubiAsset(file));
    return () => {
      viewer.removeEventListener("load", loaded);
      viewer.removeEventListener("error", failed);
      viewer.removeEventListener("camera-change", syncOrientation);
    };
  }, [engine, file, isolated]);

  const [runningClip, setRunningClip] = useState<ViewerClip>();
  const playing = runningClip === clip;
  const [time, setTime] = useState(clip.end);
  const unavailable = engine === "error" || model === "error";

  useLayoutEffect(() => {
    const viewer = ref.current;
    if (isolated || !viewer || model !== "ready") return;
    // Activa el clip una vez. El reloj del taller controla la pose incluso al retroceder.
    viewer.play();
    viewer.pause();
  }, [model, isolated]);

  const seek = (seconds: number) => {
    const viewer = ref.current;
    if (!viewer) return;
    // El último instante exacto del GLB vuelve al primer fotograma.
    viewer.currentTime = Math.min(seconds, viewer.duration - 0.001);
    setTime(seconds);
  };

  useLayoutEffect(() => {
    setRunningClip(undefined);
    if (!isolated && model === "ready") seek(clip.end);
  }, [clip, model, isolated]);

  useLayoutEffect(() => {
    if (!playing) return;
    let frame: number;
    let previous = performance.now();
    let position = ref.current!.currentTime;
    const tick = (now: number) => {
      position = Math.min(clip.end, position + Math.min(200, Math.max(0, now - previous)) / 1000);
      previous = now;
      seek(position);
      if (position >= clip.end) setRunningClip(undefined);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, clip]);

  const toggle = () => {
    if (!playing && time >= clip.end) seek(clip.start);
    setRunningClip(playing ? undefined : clip);
  };

  return (
    <div ref={stageRef} className={s.stage}>
      <div className={s.canvas}>
        {engine === "ready" && createElement("model-viewer", {
          ref,
          className: s.viewer,
          alt,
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
        {(unavailable || model !== "ready") && (
          <p className={s.status} role="status">
            {unavailable ? "No se pudo cargar el modelo 3D." : "Cargando modelo 3D…"}
          </p>
        )}
        {model === "ready" && orientation && <div className={s.axisGizmo}><AxisGizmo {...orientation} /></div>}
      </div>
      <div className={s.toolbar}>
        {isolated && onSwitch && <button type="button" className={s.playback} onClick={onSwitch}>
          Ver Kubi completo
        </button>}
        {isolated ? <span className={s.hint}>Arrastra para girar</span> : <>
          <div className={s.timeline}>
            {onSwitch && <button type="button" className={s.back} onClick={onSwitch}>← Pieza</button>}
            <input type="range" aria-label="Posición de la animación" min={clip.start} max={clip.end}
              step="0.01" value={time} disabled={model !== "ready"}
              onChange={(event) => { setRunningClip(undefined); seek(event.target.valueAsNumber); }} />
            <output>{(time - clip.start).toFixed(1)} / {(clip.end - clip.start).toFixed(1)} s</output>
          </div>
          <button type="button" className={s.playback} disabled={model !== "ready"} onClick={toggle}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d={playing ? "M3 3h4v10H3zM9 3h4v10H9z" : "M5 3l8 5-8 5z"} /></svg>
            {playing ? "Pausar" : time > clip.start && time < clip.end ? "Continuar" : playbackLabel}
          </button>
          <button type="button" className={s.reset} disabled={model !== "ready"}
            aria-label="Volver al inicio de la animación" title="Volver al inicio"
            onClick={() => { setRunningClip(undefined); seek(clip.start); }}>↺</button>
        </>}
        <FullscreenButton target={stageRef} />
      </div>
    </div>
  );
}
