import { useEffect, useRef, useState } from "react";
import { Viewer3D, type ViewerClip } from "./Viewer3D";
import { ExpandableImage } from "@/ui/ExpandableImage";
import { Components, Connections, Firmware, Setup } from "./KubiDocs";
import { Examples } from "./Examples";
import { fullClip, kubiAsset, repository, steps } from "./content";
import s from "./Kubi.module.css";

const navigation = [
  { id: "componentes", label: "Piezas" },
  { id: "armado", label: "Armado" },
  { id: "configuracion", label: "Arduino" },
  { id: "ejemplos", label: "Pruebas" },
] as const;

const stepLink = (number: number) => `#kubi/armado/${number}`;
const wiringViews = {
  general: { label: "Vista general", orbit: "145deg 65deg auto" },
  qwiic: { label: "Qwiic", orbit: "145deg 62deg 0.105m", target: "-0.035m -0.010m -0.019m" },
  battery: { label: "Batería", orbit: "100deg 62deg auto" },
} as const;
type WiringView = keyof typeof wiringViews;
const wiringViewOrder: WiringView[] = ["general", "qwiic", "battery"];

function readLocation() {
  const [kit, section, number] = window.location.hash.slice(1).split("/");
  const page = kit === "kubi"
    ? (section === "conexiones" || section === "firmware" ? section : navigation.find(({ id }) => id === section)?.id)
    : undefined;
  return {
    page: page ?? "armado",
    step: page === "armado" ? steps.find((item) => String(item.number) === number) : undefined,
  };
}

export function KubiApp() {
  const [{ page, step }, setLocation] = useState(readLocation);
  const root = useRef<HTMLDivElement>(null);
  const resources = useRef<HTMLDetailsElement>(null);
  const navigated = useRef(false);
  useEffect(() => {
    const sync = () => {
      navigated.current = true;
      setLocation(readLocation());
      resources.current?.removeAttribute("open");
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    if (!navigated.current) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    root.current?.querySelector("h1")?.focus({ preventScroll: true });
  }, [page, step]);
  const activeStage = page === "firmware" ? "ejemplos" : page === "armado" && !step ? undefined : page;

  return (
    <div ref={root} className={s.app} data-assembly={page === "armado" || undefined}>
      <header className={s.topbar}>
        <a className={s.brand} href="#kubi/armado" aria-label="Kubi Desk Pet · Inicio">
          <img src={kubiAsset("unit-logo.png")} alt="" width="36" height="36" />
          <span className={s.brandName}>Kubi <b>Desk Pet</b></span>
        </a>
        <nav className={s.overviewNav} aria-label="Recorrido de Kubi">
          {navigation.map(({ id, label }, index) => (
            <a key={id} href={id === "armado" ? stepLink(step?.number ?? 1) : `#kubi/${id}`}
              aria-current={activeStage === id ? "location" : undefined}>
              <span className={s.stageNumber}>{index + 1}</span>
              <span>{label}</span>
            </a>
          ))}
        </nav>
        <details ref={resources} className={s.resources}>
          <summary>Recursos</summary>
          <nav aria-label="Recursos">
            <a href="#kubi/conexiones" aria-current={page === "conexiones" ? "page" : undefined}>Cableado y pines</a>
            <a href={repository}>Repositorio</a>
            <a href={kubiAsset("referencia.pdf")}>Manual PDF</a>
          </nav>
        </details>
      </header>
      {page === "armado" ? <Assembly step={step} /> : (
        <main className={s.docs}>
          <article className={s.article}>
            {page === "componentes" && <Components />}
            {page === "conexiones" && <Connections />}
            {page === "configuracion" && <Setup />}
            {page === "ejemplos" && <Examples />}
            {page === "firmware" && <Firmware />}
          </article>
        </main>
      )}
    </div>
  );
}

function Assembly({ step }: { step: (typeof steps)[number] | undefined }) {
  const [requested, setRequested] = useState<{ step: number | undefined; clip: ViewerClip }>();
  const [wiringView, setWiringView] = useState<WiringView>("general");
  const lessonBody = useRef<HTMLDivElement>(null);
  const bench = useRef<HTMLElement>(null);
  useEffect(() => {
    lessonBody.current?.scrollTo(0, 0);
    setRequested(undefined);
    setWiringView("general");
  }, [step]);
  const clip = requested && requested.step === step?.number ? requested.clip : step?.clip ?? fullClip;
  const orbit = step && step.number >= 7 && step.number <= 9
    ? wiringViews[step.number === 7 ? wiringView : "general"].orbit
    : undefined;
  const target = step?.number === 7 && wiringView === "qwiic" ? wiringViews.qwiic.target : undefined;
  const play = () => setRequested({ step: step?.number, clip: { ...(step?.clip ?? fullClip), play: true } });

  return (
    <main className={s.layout} aria-labelledby="assembly-title" data-step={step ? true : undefined}>
      <header className={s.lessonHead}>
        {step && (
          <label className={s.stepPicker}>
            <span aria-hidden="true">Paso {step.number} de {steps.length}</span>
            <span className="visually-hidden">Ir a un paso del ensamble</span>
            <select value={step.number} onChange={(event) => { window.location.hash = stepLink(Number(event.target.value)); }}>
              {steps.map(({ number, title }) => <option key={number} value={number}>{number}. {title}</option>)}
            </select>
          </label>
        )}
        <h1 className={s.lessonTitle} id="assembly-title" tabIndex={-1}>
          {step?.title ?? "Primeros pasos con Kubi Basic"}
        </h1>
      </header>
      <section ref={bench} className={s.bench} aria-label="Modelo de ensamble">
        <Viewer3D clip={clip} orbit={orbit} target={target}
          playbackLabel={step ? "Reproducir paso" : "Ver armado completo"} onPlay={play} />
      </section>
      <section className={s.lessonBody} ref={lessonBody} aria-label={step ? "Instrucciones del paso" : "Cómo empezar"}>
        {step ? (
          <>
            <p className={s.lessonIntro}>{step.text}</p>
            <div className={s.stepParts}>
              <h2>Piezas de este paso</h2>
              <ul>{step.parts.map((part) => <li key={part}>{part}</li>)}</ul>
            </div>
            {step.number === 7 && (
              <aside className={s.wiringNote}>
                <h2>Vistas del cableado</h2>
                <div className={s.wiringViews} role="group" aria-label="Vistas del cableado">
                  {wiringViewOrder.map((view) => (
                    <button key={view} type="button" className={s.btnGhost} aria-pressed={wiringView === view} onClick={() => {
                      setWiringView(view);
                      if (window.matchMedia("(max-width: 999px)").matches) bench.current?.scrollIntoView({ block: "start" });
                    }}>{wiringViews[view].label}</button>
                  ))}
                </div>
                <a href="#kubi/conexiones">Ver conexiones, pines y direcciones I²C →</a>
                <p><span>Negro · GND</span><span>Rojo · 3.3 V</span><span>Azul · SDA</span><span>Amarillo · SCL</span></p>
                <small>El recorrido 3D es orientativo. <a href="https://www.sparkfun.com/qwiic">Estándar Qwiic</a></small>
              </aside>
            )}
            <h2>Imágenes de montaje</h2>
            <div className={s.gallery}>
              {step.images.map((image, i) => (
                <ExpandableImage key={image} src={image} title={`Paso ${step.number} · Imagen ${i + 1}`} />
              ))}
            </div>
          </>
        ) : (
          <>
            <p className={s.lessonIntro}>Prepara las piezas, arma Kubi en diez pasos y prueba la pantalla y el sensor desde Arduino.</p>
            <div className={s.startActions}>
              <a className={s.btnPrimary} href="#kubi/componentes">Empezar con las piezas →</a>
              <a href={stepLink(1)}>Ya tengo las piezas · Ir al armado</a>
            </div>
            <details className={s.stepList}>
              <summary>Ir a un paso del ensamble</summary>
              <ol>{steps.map(({ number, title }) => <li key={number}><a href={stepLink(number)}>{title}</a></li>)}</ol>
            </details>
          </>
        )}
      </section>
      {step && (
          <nav className={s.lessonFoot} aria-label="Navegación del ensamble">
            <a className={s.btnGhost} href={step.number === 1 ? "#kubi/componentes" : stepLink(step.number - 1)}>
              {step.number === 1 ? "← Piezas" : "← Atrás"}
            </a>
            <a className={s.btnPrimary} href={step.number === steps.length ? "#kubi/configuracion" : stepLink(step.number + 1)}>
              {step.number === steps.length ? "Configurar Arduino →" : step.number === 7 ? "Colocar la carcasa →" : "Siguiente →"}
            </a>
          </nav>
      )}
    </main>
  );
}
