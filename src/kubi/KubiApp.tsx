import { useEffect, useRef, useState } from "react";
import { Viewer3D, type ViewerClip } from "./Viewer3D";
import { ExpandableImage } from "@/ui/ExpandableImage";
import { componentSteps, Connections, Firmware, setupSteps } from "./KubiDocs";
import { exampleSteps } from "./Examples";
import { Lesson, type LessonStep } from "./Lesson";
import { fullClip, kubiAsset, repository, steps } from "./content";
import s from "./Kubi.module.css";

const navigation = [
  { id: "componentes", label: "Piezas", summary: "Reúne la electrónica e imprime la carcasa." },
  { id: "armado", label: "Armado", summary: "Diez pasos guiados con el modelo 3D." },
  { id: "configuracion", label: "Arduino", summary: "Prepara Arduino IDE para tu Pulsar." },
  { id: "ejemplos", label: "Pruebas", summary: "Comprueba la pantalla y el sensor." },
] as const;

const tools = ["Impresora 3D con PLA", "Cautín", "Destornillador Phillips de precisión", "Cable USB-C de datos"];
const pad = (n: number) => String(n).padStart(2, "0");
// Divide la instrucción en acciones cortas sin cortar medidas como «M1.2» o «3.7 V».
const actions = (text: string) => text.split(/(?<=\.)\s+(?=[A-ZÁÉÍÓÚÑ])/);

const stepLink = (number: number) => `#kubi/armado/${number}`;
const wiringViews = {
  general: { label: "Vista general", orbit: "145deg 65deg auto" },
  qwiic: { label: "Qwiic", orbit: "145deg 62deg 0.105m", target: "-0.035m -0.010m -0.019m" },
  battery: { label: "Batería", orbit: "100deg 62deg auto" },
} as const;
type WiringView = keyof typeof wiringViews;
const wiringViewOrder: WiringView[] = ["general", "qwiic", "battery"];

// Etapas que se recorren paso a paso fuera del armado, con su salida y su llegada.
const lessons: Record<string, { stage: string; steps: LessonStep[]; back: { href: string; label: string }; next: { href: string; label: string } }> = {
  componentes: { stage: "Piezas", steps: componentSteps,
    back: { href: "#kubi/armado", label: "← Inicio" }, next: { href: stepLink(1), label: "Empezar el armado →" } },
  configuracion: { stage: "Arduino", steps: setupSteps,
    back: { href: stepLink(10), label: "← Volver al cierre" }, next: { href: "#kubi/ejemplos", label: "Probar pantalla y sensor →" } },
  ejemplos: { stage: "Pruebas", steps: exampleSteps,
    back: { href: "#kubi/configuracion/2", label: "← Configurar Arduino" }, next: { href: "#kubi/firmware", label: "Cargar el programa de Kubi →" } },
};

function readLocation() {
  const [kit, section, number] = window.location.hash.slice(1).split("/");
  const page = kit === "kubi"
    ? (section === "conexiones" || section === "firmware" ? section : navigation.find(({ id }) => id === section)?.id)
    : undefined;
  const lesson = page ? lessons[page] : undefined;
  const sub = Number(number);
  return {
    page: page ?? "armado",
    step: page === "armado" ? steps.find((item) => String(item.number) === number) : undefined,
    sub: lesson && Number.isInteger(sub) && sub >= 1 && sub <= lesson.steps.length ? sub : 1,
  };
}

export function KubiApp() {
  const [{ page, step, sub }, setLocation] = useState(readLocation);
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
  }, [page, step, sub]);
  const activeStage = page === "firmware" ? "ejemplos" : page === "armado" && !step ? undefined : page;
  const activeIndex = navigation.findIndex(({ id }) => id === activeStage);
  const lesson = lessons[page];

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
              aria-current={activeStage === id ? "location" : undefined}
              data-done={index < activeIndex || undefined}>
              <span className={s.stageNumber}>{index < activeIndex ? "✓" : index + 1}</span>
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
      {page === "armado" ? <Assembly step={step} />
        : lesson ? <Lesson key={page} base={`#kubi/${page}`} current={sub} {...lesson} />
        : (
        <main className={s.docs}>
          <article className={s.article}>
            <p className={s.eyebrow}>{page === "conexiones" ? "Recursos · Cableado" : "Extra · Programa final"}</p>
            {page === "conexiones" ? <Connections /> : <Firmware />}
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
        {step ? (
          <>
            <div className={s.stepHeading}>
              <span className={s.stepBadge} aria-hidden="true">{pad(step.number)}</span>
              <div>
                <label className={s.stepPicker}>
                  <span aria-hidden="true">Armado · Paso {step.number} de {steps.length}</span>
                  <span className="visually-hidden">Ir a un paso del ensamble</span>
                  <select value={step.number} onChange={(event) => { window.location.hash = stepLink(Number(event.target.value)); }}>
                    {steps.map(({ number, title }) => <option key={number} value={number}>{number}. {title}</option>)}
                  </select>
                </label>
                <h1 className={s.lessonTitle} id="assembly-title" tabIndex={-1}>{step.title}</h1>
              </div>
            </div>
            <ol className={s.progress} aria-label="Progreso del ensamble">
              {steps.map(({ number, title }) => (
                <li key={number} data-state={number < step.number ? "done" : number === step.number ? "current" : undefined}>
                  <a href={stepLink(number)} aria-label={`Paso ${number}: ${title}`}
                    aria-current={number === step.number ? "step" : undefined} />
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            <p className={s.eyebrow}>Guía para principiantes</p>
            <h1 className={s.lessonTitle} id="assembly-title" tabIndex={-1}>Primeros pasos con Kubi Basic</h1>
          </>
        )}
      </header>
      <section ref={bench} className={s.bench} aria-label="Modelo de ensamble">
        <Viewer3D clip={clip} orbit={orbit} target={target}
          playbackLabel={step ? "Reproducir paso" : "Ver armado completo"} onPlay={play} />
      </section>
      <section className={s.lessonBody} ref={lessonBody} aria-label={step ? "Instrucciones del paso" : "Cómo empezar"}>
        {step ? (
          <>
            <h2 className={s.sectionLabel}>Qué hacer</h2>
            <ol className={s.actionList}>
              {actions(step.text).map((action) => <li key={action}>{action}</li>)}
            </ol>
            <div className={s.stepParts}>
              <h2 className={s.sectionLabel}>Piezas de este paso</h2>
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
            <h2 className={s.sectionLabel}>Imágenes de montaje</h2>
            <div className={s.gallery}>
              {step.images.map((image, i) => (
                <ExpandableImage key={image} src={image} title={`Paso ${step.number} · Imagen ${i + 1}`} />
              ))}
            </div>
          </>
        ) : (
          <>
            <p className={s.lessonIntro}>Kubi es una mascota de escritorio con pantalla y sensor de movimiento. Esta guía te lleva de las piezas sueltas a verlo reaccionar, en cuatro etapas.</p>
            <ol className={s.route}>
              {navigation.map(({ id, label, summary }, index) => (
                <li key={id}>
                  <a href={id === "armado" ? stepLink(1) : `#kubi/${id}`}>
                    <span className={s.routeNumber}>{pad(index + 1)}</span>
                    <span><strong>{label}</strong><small>{summary}</small></span>
                  </a>
                </li>
              ))}
            </ol>
            <div className={s.stepParts}>
              <h2 className={s.sectionLabel}>Herramientas que necesitas</h2>
              <ul>{tools.map((tool) => <li key={tool}>{tool}</li>)}</ul>
            </div>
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
