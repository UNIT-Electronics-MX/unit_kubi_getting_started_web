import { useEffect, useRef, useState } from "react";
import type { Transport } from "esptool-js";
import { bundledImage, firmwares, FlashError, localImage } from "./firmware";
import { BAUD, SerialMonitor, type Port } from "./serial";
import { ManualDialog } from "@/ui/ManualDialog";
import ui from "@/ui/Shell.module.css";
import s from "./Flasher.module.css";

const MAX_OUTPUT = 40000;
// Órdenes que kubiAdvanceAcc acepta por el puerto serie.
const expressions = [["happy", "Feliz"], ["surprised", "Sorpresa"], ["wink", "Guiño"], ["angry", "Enojo"], ["sleepy", "Sueño"]] as const;

type Health = { program?: boolean; i2c?: boolean; oled?: boolean; sensor?: boolean };
/** Lee el arranque de kubiAdvanceAcc y sus líneas «DIAG», que también imprime al recibir la orden `diag`. */
function readHealth(output: string): Health {
  const last = (name: string) => [...output.matchAll(new RegExp(`DIAG ${name} (\\w+)\\r?\\n`, "g"))].at(-1)?.[1];
  const lines = last("I2C"), oled = last("OLED"), sensor = last("IMU");
  const program = output.includes("Error initializing OLED") ? false
    : /DIAG IMU|kubiAdvanceAcc - /.test(output) ? true : undefined;
  if (!lines || !oled || !sensor) return { program };
  // Si no responde ninguno de los dos, lo que falla es lo que comparten: el bus.
  const i2c = lines === "OK" && !(oled === "MISSING" && sensor === "MISSING");
  return { program, i2c, oled: i2c ? oled === "OK" : undefined, sensor: i2c ? sensor === "OK" : undefined };
}

function diagnosis({ i2c, oled, sensor }: Health) {
  if (i2c === false) return { title: "Falla la comunicación I²C", fix: "Revisa el cable QWIIC entre la Pulsar y el expansor. Si está bien, quita el USB y la batería unos segundos." };
  if (oled === false && sensor === false) return { title: "Fallan la pantalla y el sensor", fix: "Revisa las 4 soldaduras de la OLED y el cable QWIIC del BMI270." };
  if (oled === false) return { title: "Falla la pantalla OLED", fix: "El sensor sí responde. Revisa las 4 soldaduras entre la OLED y el expansor." };
  if (sensor === false) return { title: "Falla el sensor BMI270", fix: "La pantalla sí responde. Revisa el cable QWIIC entre el expansor y el sensor." };
  return undefined;
}

type SerialNavigator = { serial?: { requestPort(): Promise<Port>; getPorts(): Promise<Port[]> } };
// kubiAdvanceAcc tarda unos 5 s en anunciar que arrancó.
const BOOT_TIMEOUT = 10000;
type Phase = "ready" | "connecting" | "writing" | "done" | "error";
const phaseText: Record<Phase, string> = {
  ready: "",
  connecting: "Conectando con la Pulsar…",
  writing: "Cargando el programa. No desconectes el cable.",
  done: "",
  error: "",
};
const cancelled = (error: unknown) => error instanceof DOMException && error.name === "NotFoundError";

/** Carga con esptool-js y Monitor Serie sobre el mismo puerto. */
export function Flasher() {
  const [phase, setPhase] = useState<Phase>("ready");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [output, setOutput] = useState("");
  const [file, setFile] = useState<File>();
  const [own, setOwn] = useState(false);
  const [connected, setConnected] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [help, setHelp] = useState(false);
  const [opening, setOpening] = useState(false);
  const [command, setCommand] = useState("");
  const [health, setHealth] = useState<Health>({});
  const boot = useRef("");
  const [stalled, setStalled] = useState(false);
  const busy = useRef(false);
  const mounted = useRef(true);
  const port = useRef<Port>(undefined);
  const monitor = useRef<SerialMonitor>(undefined);
  const screen = useRef<HTMLPreElement>(null);
  const serial = window.isSecureContext ? (navigator as SerialNavigator).serial : undefined;
  const working = phase === "connecting" || phase === "writing";

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      void monitor.current?.close();
      monitor.current = undefined;
    };
  }, []);

  useEffect(() => {
    if (!working) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [working]);

  // Sigue la salida, salvo que se haya subido a leer algo anterior.
  const follow = useRef(true);
  useEffect(() => {
    if (follow.current) screen.current?.scrollTo(0, screen.current.scrollHeight);
  }, [output, advanced]);

  const append = (text: string) => setOutput((previous) => (previous + text.replace(/\r/g, "")).slice(-MAX_OUTPUT));

  function clearHealth() {
    boot.current = "";
    setHealth({});
    setStalled(false);
  }

  function receive(text: string) {
    append(text);
    boot.current = (boot.current + text).slice(-4000);
    const next = readHealth(boot.current);
    if (boot.current.includes("waiting for download")) setStalled(true);
    if (next.program !== undefined) setStalled(false);
    setHealth((previous) => next.i2c === undefined ? { ...previous, program: next.program ?? previous.program } : next);
  }

  async function openMonitor(attempts?: number) {
    clearHealth();
    const opened = await SerialMonitor.open(port.current!, receive, () => {
      monitor.current = undefined;
      setConnected(false);
      append("\n— Puerto desconectado —\n");
      clearHealth();
      setPhase("ready");
      setMessage("Se desconectó la Pulsar. Si no vuelve sola, conecta el cable otra vez.");
      void reconnect();
    }, attempts);
    // Se pudo salir del paso mientras el puerto se abría.
    if (!mounted.current) return opened.close();
    monitor.current = opened;
    setConnected(true);
  }

  /** Reinicia la placa y vuelve a comprobar su arranque desde cero. */
  async function restart() {
    clearHealth();
    await run((open) => open.reset());
  }

  /** Al pulsar RESET, el USB del ESP32 desaparece un momento: recupera el puerto sin pedirlo de nuevo. */
  async function reconnect() {
    const lost = port.current!.getInfo();
    for (let attempt = 0; attempt < 20; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      if (!mounted.current || busy.current || monitor.current) return;
      busy.current = true;
      try {
        const found = (await serial!.getPorts()).find((item) => {
          const { usbVendorId, usbProductId } = item.getInfo();
          return usbVendorId === lost.usbVendorId && usbProductId === lost.usbProductId;
        });
        if (!found) continue;
        port.current = found;
        await openMonitor();
        setMessage("");
        return;
      } catch {
        // El puerto todavía no está listo.
      } finally {
        busy.current = false;
      }
    }
  }

  async function closeMonitor() {
    await monitor.current?.close();
    monitor.current = undefined;
    setConnected(false);
  }

  async function toggleMonitor() {
    if (busy.current || !serial) return;
    busy.current = true;
    setOpening(true);
    setMessage("");
    setPhase("ready");
    try {
      if (monitor.current) await closeMonitor();
      else {
        port.current = await serial.requestPort();
        await openMonitor();
      }
    } catch (error) {
      if (cancelled(error)) setMessage("No elegiste ningún puerto.");
      else {
        setMessage("No se pudo abrir el puerto. Cierra el Monitor Serie de Arduino IDE u otro programa que lo use.");
        setPhase("error");
      }
    } finally {
      busy.current = false;
      setOpening(false);
    }
  }

  async function flash() {
    if (busy.current || !serial) return;
    busy.current = true;
    setMessage("");
    setHelp(false);
    setProgress(0);
    let transport: Transport | undefined;
    let written = false;
    try {
      // El navegador solo abre el selector de puerto como respuesta directa al clic.
      if (!monitor.current) port.current = await serial.requestPort();
      setPhase("connecting");
      await closeMonitor();
      setOutput("");
      const { ESPLoader, Transport: SerialTransport } = await import("esptool-js");
      transport = new SerialTransport(port.current!);
      const loader = new ESPLoader({
        transport,
        baudrate: BAUD,
        terminal: { clean: () => setOutput(""), write: append, writeLine: (line) => append(`${line}\n`) },
      });
      await loader.main();
      const chip = loader.chip.CHIP_NAME;
      if (!firmwares.some((item) => item.chip === chip)) {
        throw new FlashError(`La placa conectada es ${chip}. Kubi solo funciona con ${firmwares.map((item) => item.chip).join(" o ")}. No se escribió nada.`);
      }
      const image = own ? await localImage(file!, chip) : await bundledImage(chip);
      append(`Programa: ${image.name} en 0x${image.address.toString(16)}\n`);
      setPhase("writing");
      await loader.writeFlash({
        fileArray: [image],
        flashMode: "keep", flashFreq: "keep", flashSize: "keep",
        eraseAll: false, compress: true,
        reportProgress: (_, done, total) => setProgress(Math.round((100 * done) / total)),
      });
      written = true;
      setProgress(100);
      // Sin loader.after(): el único reinicio se hace abajo, con el monitor abierto. Un segundo reinicio
      // cortaría la configuración del BMI270 (cerca de 1 s) y podría trabar el bus I²C que comparte con la OLED.
    } catch (error) {
      if (cancelled(error)) {
        setMessage("No elegiste ningún puerto.");
        setPhase("ready");
      } else {
        const detail = error instanceof Error ? error.message : String(error);
        append(`${detail}\n`);
        setMessage(error instanceof FlashError ? detail
          : "No se pudo cargar. Prueba esto:");
        setHelp(!(error instanceof FlashError));
        setPhase("error");
      }
    } finally {
      await transport?.disconnect().catch(() => undefined);
    }
    if (written) {
      append("\n— Monitor Serie —\n");
      const reopened = mounted.current && await openMonitor(10).then(() => true, () => false);
      if (reopened) await restart();
      setMessage(reopened
        ? "Programa cargado."
        : "Programa cargado. Pulsa RESET en la Pulsar para iniciarlo.");
      setPhase("done");
    }
    busy.current = false;
  }

  async function run(action: (open: SerialMonitor) => Promise<void>) {
    if (!monitor.current) return;
    await action(monitor.current).catch(() => append("\n— La placa no respondió —\n"));
  }
  const send = (line: string) => run(async (open) => {
    append(`> ${line}\n`);
    await open.send(line);
  });

  const loaded = phase === "done";
  const running = connected && !working;
  const checks = [["Programa", health.program], ["I²C", health.i2c], ["Pantalla", health.oled], ["Sensor", health.sensor]] as const;
  const ready = checks.every(([, ok]) => ok);
  const problem = diagnosis(health);
  const showChecks = running && !(loaded && own);
  const booting = showChecks && health.program === undefined;
  useEffect(() => {
    if (!booting || stalled) return;
    const timer = setTimeout(() => setStalled(true), BOOT_TIMEOUT);
    return () => clearTimeout(timer);
  }, [booting, stalled]);
  // Si se perdieron las primeras líneas, pide el diagnóstico. Una versión anterior del programa no lo conoce.
  const askDiagnosis = showChecks && health.program === true && health.i2c === undefined;
  const [outdated, setOutdated] = useState(false);
  useEffect(() => {
    setOutdated(false);
    if (!askDiagnosis) return;
    const ask = setTimeout(() => void send("diag"), 1000);
    const giveUp = setTimeout(() => setOutdated(true), 5000);
    return () => { clearTimeout(ask); clearTimeout(giveUp); };
  }, [askDiagnosis]);

  return (
    <div className={s.guide}>
      <ol className={s.steps}>
        <li data-state={working || loaded || running ? "done" : "current"}>
          <h2>Conecta a Kubi</h2>
          <p>Une la Pulsar y tu computadora con un cable USB-C de datos.</p>
        </li>
        <li data-state={loaded || running ? "done" : "current"} aria-label="Cargador de Kubi">
          <h2>Carga el programa</h2>
          {serial ? <>
            {!working && !loaded && !running && !help && <p>Se abrirá una ventana: elige el puerto de Kubi, que suele llamarse <strong>USB JTAG/serial</strong> o <strong>USB Serial</strong>, y pulsa Conectar.</p>}
            {working ? (
              <div className={s.progress}><progress max={100} value={phase === "writing" ? progress : undefined} aria-label="Progreso de la carga" />{phase === "writing" && <span>{progress} %</span>}</div>
            ) : (
              <button type="button" className={loaded || running ? ui.btnGhost : `${ui.btnPrimary} ${s.main}`} disabled={opening || (own && !file)} onClick={() => void flash()}>
                {loaded || running ? "Cargar otra vez" : phase === "error" ? "Volver a intentar" : own ? "Cargar mi .bin" : "Cargar Kubi"}
              </button>
            )}
            <p className={s.status} data-phase={phase} role="status">{message || phaseText[phase]}</p>
            {help && <ul className={s.help}>
              <li>Cierra Arduino IDE si está abierto.</li>
              <li>Usa otro cable: algunos no pasan datos.</li>
              <li>En la Pulsar, mantén BOOT, pulsa y suelta RESET, y después suelta BOOT.</li>
            </ul>}
          </> : <p className={s.status} data-phase="error">Este navegador no puede conectarse por USB. Abre esta página en Chrome o Edge en una computadora, o usa <a href="#kubi/configuracion/4">esptool en la terminal</a>.</p>}
        </li>
        <li data-state={showChecks ? (ready ? "done" : "current") : "pending"}>
          <h2>{showChecks && ready ? "¡Kubi está listo!" : "Comprueba que funciona"}</h2>
          {booting ? (stalled ? <>
            <p className={s.reset}><strong>Pulsa el botón RESET de la Pulsar.</strong> Kubi debe arrancar en unos segundos.</p>
            <button type="button" className={ui.btnGhost} onClick={() => void restart()}>Reiniciar desde aquí</button>
          </> : <p role="status">Reiniciando a Kubi… tarda unos segundos.</p>) : showChecks ? <>
            <ul className={s.checks} aria-live="polite">{checks.map(([label, ok]) => (
              <li key={label} data-ok={ok}>{label}{ok === undefined ? (problem || outdated ? ": sin comprobar" : "…") : ok ? "" : ": falla"}</li>
            ))}</ul>
            {outdated && <p>Este Kubi tiene una versión anterior del programa. Pulsa <strong>Cargar otra vez</strong> para poder comprobarlo.</p>}
            {problem && <>
              <p className={s.reset} role="alert"><strong>{problem.title}.</strong> {problem.fix}</p>
              <div className={s.expressions}>
                <button type="button" className={ui.btnGhost} onClick={() => void restart()}>Volver a comprobar</button>
                <a className={ui.btnGhost} href="#kubi/conexiones">Ver cableado</a>
              </div>
            </>}
            {ready && <>
              <p>Elige una expresión. La cara de Kubi debe cambiar en su pantalla:</p>
              <div className={s.expressions}>{expressions.map(([value, label]) => (
                <button key={value} type="button" className={ui.btnGhost} onClick={() => void send(value)}>{label}</button>
              ))}</div>
              <p className={s.hint}>¿Responde, pero no se ve nada? Pulsa RESET en la Pulsar.</p>
            </>}
          </> : <p>{loaded && own ? "Tu programa ya está en la placa. Su salida aparece en el Monitor Serie." : "Aquí verás si responden la pantalla y el sensor, y podrás cambiar la cara de Kubi."}</p>}
        </li>
      </ol>

      <button type="button" className={s.advanced} onClick={() => setAdvanced(true)}>Opciones avanzadas: Monitor Serie y archivo .bin propio{own ? ` · ${file?.name ?? "sin archivo"}` : ""}</button>
      {advanced && <ManualDialog title="Opciones avanzadas" onClose={() => setAdvanced(false)}>
        <fieldset className={s.source} disabled={working}>
          <legend>Programa que se carga</legend>
          <label><input type="radio" name="programa" checked={!own} onChange={() => setOwn(false)} /> Kubi (kubiAdvanceAcc)</label>
          <label><input type="radio" name="programa" checked={own} onChange={() => setOwn(true)} /> Mi propio .bin, exportado de Arduino IDE</label>
          {own && <input type="file" accept=".bin" aria-label="Archivo .bin" onChange={(event) => setFile(event.target.files?.[0])} />}
          {own && file && <span>Archivo elegido: {file.name}</span>}
        </fieldset>
        <section className={s.monitor} aria-label="Monitor Serie">
          <header>
            <strong data-on={connected || undefined}>Monitor Serie</strong><span>{BAUD} baudios</span>
            <button type="button" disabled={!serial || working || opening} onClick={() => void toggleMonitor()}>{connected ? "Desconectar" : "Conectar"}</button>
            <button type="button" disabled={!connected} onClick={() => void restart()}>Reiniciar placa</button>
            <button type="button" disabled={!output || working} onClick={() => setOutput("")}>Limpiar</button>
          </header>
          <pre ref={screen} tabIndex={0} aria-label="Salida de la placa" onScroll={({ currentTarget: box }) => {
            follow.current = box.scrollHeight - box.scrollTop - box.clientHeight < 24;
          }}>{output || "Aquí verás el avance de esptool y lo que imprime la placa."}</pre>
          <form onSubmit={(event) => {
            event.preventDefault();
            if (!command.trim()) return;
            void send(command.trim());
            setCommand("");
          }}>
            <input type="text" value={command} disabled={!connected} aria-label="Orden para la placa" placeholder="Escribe una orden, por ejemplo imu" autoComplete="off"
              onChange={(event) => setCommand(event.target.value)} />
            <button type="submit" disabled={!connected}>Enviar</button>
          </form>
        </section>
      </ManualDialog>}
    </div>
  );
}
