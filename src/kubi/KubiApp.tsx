import { KitOverview, PartsBench, PartDetail, partLink, useInventory } from "./PartsBench";
import { useEffect, useRef, useState } from "react";
import { Viewer3D } from "./Viewer3D";
import { ExpandableImage } from "@/ui/ExpandableImage";
import { Connections, Firmware, setupSteps } from "./KubiDocs";
import { exampleSteps } from "./Examples";
import { Lesson, type LessonStep } from "./Lesson";
import { fullClip, parts, kubiAsset, repository, steps } from "./content";
import s from "./Kubi.module.css";

const navigation = [
  { id: "componentes", label: "Piezas" },
  { id: "armado", label: "Armado" },
  { id: "configuracion", label: "Arduino" },
  { id: "ejemplos", label: "Pruebas" },
] as const;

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
  configuracion: { stage: "Arduino", steps: setupSteps,
    back: { href: stepLink(10), label: "← Volver al cierre" }, next: { href: "#kubi/ejemplos", label: "Probar pantalla y sensor →" } },
  ejemplos: { stage: "Pruebas", steps: exampleSteps,
    back: { href: "#kubi/configuracion/2", label: "← Configurar Arduino" }, next: { href: "#kubi/firmware", label: "Cargar el programa de Kubi →" } },
};

function readLocation() {
  const [kit, section, number, view] = window.location.hash.slice(1).split("/");
  const page = kit === "kubi"
    ? (section === "conexiones" || section === "firmware" ? section : navigation.find(({ id }) => id === section)?.id)
    : undefined;
  const lesson = page ? lessons[page] : undefined;
  const sub = Number(number);
  return {
    page: page ?? "componentes",
    overview: page === "componentes" && view === "completo",
    // El enlace anterior de impresión apuntaba a la tercera lección.
    part: page === "componentes" && number === "3"
      ? parts.find((item) => item.file)!
      : page === "componentes" ? parts.find((item) => item.id === number) : undefined,
    step: page === "armado" ? steps.find((item) => String(item.number) === number) ?? steps[0] : undefined,
    sub: lesson && Number.isInteger(sub) && sub >= 1 && sub <= lesson.steps.length ? sub : 1,
  };
}

export function KubiApp() {
  const [{ page, step, sub, part, overview }, setLocation] = useState(readLocation);
  const [lastStep, setLastStep] = useState(step?.number ?? 1);
  const root = useRef<HTMLDivElement>(null);
  const resources = useRef<HTMLDetailsElement>(null);
  const navigated = useRef(false);
  useEffect(() => {
    const sync = () => {
      navigated.current = true;
      const location = readLocation();
      if (location.step) setLastStep(location.step.number);
      setLocation(location);
      resources.current?.removeAttribute("open");
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    if (!navigated.current) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    root.current?.querySelector("h1")?.focus({ preventScroll: true });
  }, [page, step, sub, part]);
  const activeStage = page === "firmware" ? "ejemplos" : page;
  const workshop = page === "armado" || page === "componentes";
  const lesson = lessons[page];

  return (
    <div ref={root} className={s.app} data-assembly={workshop || undefined}>
      <header className={s.topbar}>
        <a className={s.brand} href="#kubi/componentes" aria-label="Kubi Desk Pet · Inicio">
          <img src={kubiAsset("unit-logo.png")} alt="" width="36" height="36" />
          <span className={s.brandName}>Kubi <b>Desk Pet</b></span>
        </a>
        <nav className={s.overviewNav} aria-label="Recorrido de Kubi">
          {navigation.map(({ id, label }, index) => (
            <a key={id} href={id === "armado" ? stepLink(lastStep) : `#kubi/${id}`}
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
      {workshop ? <Assembly step={step} part={part} overview={overview} />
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

const detailClip = { start: 0, end: 5.18 };
const stepDetails: Record<number, { file: string; alt: string; orbit: string }> = {
  2: { file: "piezas/soldadura.glb", alt: "OLED con expansor y Pulsar con conector PH 2.0", orbit: "159deg 65deg auto" },
  4: { file: "piezas/montaje-bmi270.glb", alt: "Montaje del sensor BMI270 en su soporte con dos tornillos", orbit: "145deg 72deg auto" },
};

function Assembly({ step, part, overview }: { overview: boolean; step: (typeof steps)[number] | undefined; part: (typeof parts)[number] | undefined }) {
  const inventory = useInventory();
  const home = !step && !part;
  const isolated = !!part && !overview;
  const detail = step && stepDetails[step.number];
  const file = isolated ? `piezas/${part.id}.glb` : detail?.file ?? "kubi-ensamble-cableado.glb";
  const index = part ? parts.indexOf(part) : -1;
  const previous = parts[index - 1];
  const next = parts[index + 1];
  const [wiringView, setWiringView] = useState<WiringView>("general");
  const lessonBody = useRef<HTMLDivElement>(null);
  const bench = useRef<HTMLElement>(null);
  useEffect(() => {
    lessonBody.current?.scrollTo(0, 0);
    setWiringView("general");
  }, [step, part]);
  let orbit = detail?.orbit;
  if (isolated && part.id === "cables") orbit = "20deg 28deg auto";
  if (isolated && ["pulsar", "qwiic", "bmi270"].includes(part.id)) orbit = "155deg 72deg auto";
  if (step && step.number >= 7 && step.number <= 9) {
    orbit = wiringViews[step.number === 7 ? wiringView : "general"].orbit;
  }
  const target = step?.number === 7 && wiringView === "qwiic" ? wiringViews.qwiic.target : undefined;

  return (
    <main className={s.layout} aria-labelledby="assembly-title">
      <PartsBench inventory={inventory} active={step?.parts ?? (part ? [part] : [])} />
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
        ) : part ? (
          <>
            <label className={s.stepPicker}>
              <span>{part.file ? "Carcasa y soportes" : "Electrónica"} · Pieza {index + 1} de {parts.length}</span>
              <select aria-label="Seleccionar pieza" value={part.id}
                onChange={(event) => { window.location.hash = partLink(parts[event.target.selectedIndex]!); }}>
                {parts.map((item) => <option key={item.id} value={item.id}>{inventory.has(item) ? "✓ " : ""}{item.label}</option>)}
              </select>
            </label>
            <h1 className={s.lessonTitle} id="assembly-title" tabIndex={-1}>{part.name}</h1>
          </>
        ) : (
          <>
            <p className={s.eyebrow}>Kit · ESP32-H2</p>
            <h1 className={s.lessonTitle} id="assembly-title" tabIndex={-1}>Kubi Desk Pet</h1>
          </>
        )}
      </header>
      <section ref={bench} className={s.bench} aria-label="Modelo de ensamble">
        <Viewer3D key={home ? "inicio" : file} file={file} isolated={isolated}
          alt={isolated ? part.name : detail?.alt ?? "Kubi Basic en 3D"}
          onSwitch={part ? () => { window.location.hash = partLink(part) + (overview ? "" : "/completo"); } : undefined}
          clip={detail ? detailClip : step?.clip ?? fullClip} orbit={orbit} target={target}
          playbackLabel={step ? "Reproducir paso" : "Ver armado completo"} />
      </section>
      <section className={s.lessonBody} ref={lessonBody} aria-label={step ? "Instrucciones del paso" : part ? "Ficha de la pieza" : "Contenido del kit"}>
        {step ? (
          <>
            <h2 className={s.sectionLabel}>Qué hacer</h2>
            <ol className={s.actionList}>
              {actions(step.text).map((action, index) => (
                <li key={action}>
                  {action}
                  {step.number === 4 && index === 0 && (
                    <>
                      <figure className={s.solderingDetail}>
                        <img src={kubiAsset("assembly/Step4-2.png")} width="379" height="322"
                          alt="Los dos contactos del puente SB2 del BMI270, marcados con un círculo rojo." />
                        <span className={s.solderingMark} aria-hidden="true" />
                      </figure>
                      <a href="https://unit-electronics-mx.github.io/unit_devlab_i2c_bmi270_6_axis_imu_sensor/hardware/unit_datasheet_v_0_0_1_ue0068_bmi270.pdf#page=6">
                        Ver la ubicación del puente SB2 en el manual del BMI270 (PDF)
                      </a>
                    </>
                  )}
                </li>
              ))}
            </ol>
            <div className={s.stepParts}>
              <h2 className={s.sectionLabel}>Piezas de este paso</h2>
              <ul>{step.parts.map((part) => <li key={part.id}><a href={partLink(part)}>
                {part.perStep ?? part.quantity} × {part.label}
              </a></li>)}</ul>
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
        ) : part ? (
          <PartDetail key={part.id} part={part} inventory={inventory} />
        ) : <KitOverview />}
      </section>
      {step ? (
          <nav className={s.lessonFoot} aria-label="Navegación del ensamble">
            <a className={s.btnGhost} href={step.number === 1 ? "#kubi/componentes" : stepLink(step.number - 1)}>
              {step.number === 1 ? "← Piezas" : "← Atrás"}
            </a>
            <a className={s.btnPrimary} href={step.number === steps.length ? "#kubi/configuracion" : stepLink(step.number + 1)}>
              {step.number === steps.length ? "Configurar Arduino →" : step.number === 7 ? "Colocar la carcasa →" : "Siguiente →"}
            </a>
          </nav>
      ) : part ? (
        <nav className={s.lessonFoot} aria-label="Navegación de piezas">
          {previous ? <a className={s.btnGhost} href={partLink(previous)}>← Atrás</a>
            : <a className={s.btnGhost} href="#kubi/componentes">← Inicio</a>}
          <a className={s.btnPrimary} href={next ? partLink(next) : stepLink(1)}>
            {!next ? "Empezar armado" : next.file && !part.file ? "Carcasa y soportes" : "Siguiente pieza"} →
          </a>
        </nav>
      ) : (
        <nav className={s.lessonFoot} aria-label="Empezar con Kubi">
          <a className={s.btnGhost} href={partLink(parts[0]!)}>Ver piezas</a>
          <a className={s.btnPrimary} href={stepLink(1)}>Empezar armado →</a>
        </nav>
      )}
    </main>
  );
}
