import { ExpandableImage } from "@/ui/ExpandableImage";
import { controller, kubiAsset, library, repository } from "./content";
import { Flasher } from "./Flasher";
import { firmwares } from "./firmware";
import kubiCode from "./examples/kubiAdvanceAcc.ino?raw";
import type { LessonStep } from "@/ui/LessonCard";
import ui from "@/ui/Shell.module.css";
import s from "./Kubi.module.css";

export function Connections() {
  return (
    <>
      <h1 tabIndex={-1}>Conexiones de Kubi Basic</h1>
      <p>Completa las conexiones tras colocar la Pulsar y antes de insertar la electrónica en la carcasa.</p>
      <aside className={ui.tip} data-tone="warn">
        <strong>Revisa la polaridad</strong>
        <p>Alinea los conectores QWIIC y verifica la polaridad de la batería antes de enchufarla.</p>
      </aside>
      <div className={ui.documentSplit}>
        <div className={ui.tableWrap}>
          <table>
            <thead><tr><th>Módulo</th><th>Conexión</th></tr></thead>
            <tbody>
              <tr><td>OLED SSD1306</td><td>Soldada directamente al expansor I²C QWIIC</td></tr>
              <tr><td>Expansor I²C</td><td>Bus I²C de la Pulsar por QWIIC</td></tr>
              <tr><td>BMI270</td><td>Segundo puerto del expansor, por QWIIC</td></tr>
              <tr><td>LiPo de 3.7 V</td><td>Conector PH 2.0 de dos pines en la Pulsar. Comprueba que + coincida con VBAT y − con GND.</td></tr>
              <tr><td>Pulsar</td><td>USB-C para cargar la batería o programar la placa</td></tr>
            </tbody>
          </table>
        </div>
        <figure className={ui.illustration}>
          <ExpandableImage src={kubiAsset("kubi-electronics.png")} title="Vista posterior con la electrónica instalada" />
          <figcaption>Vista posterior de la electrónica instalada</figcaption>
        </figure>
      </div>
      <h2>Bus I²C del firmware de referencia</h2>
      <div className={ui.tableWrap}>
        <table>
          <thead><tr><th>Placa</th><th>SDA</th><th>SCL</th></tr></thead>
          <tbody>
            <tr><td>Pulsar ESP32-H2</td><td>GPIO 12</td><td>GPIO 22</td></tr>
            <tr><td>Pulsar ESP32-C6</td><td>GPIO 6</td><td>GPIO 7</td></tr>
          </tbody>
        </table>
      </div>
      <p>OLED SSD1306 <code>0x3C</code> · BMI270 <code>0x69</code></p>
      <div className={ui.actions}>
        <a className={ui.btnGhost} href="#kubi/armado/7">← Ver el cableado en 3D</a>
        <a className={ui.btnPrimary} href="#kubi/armado/8">Colocar la carcasa →</a>
      </div>
    </>
  );
}

const boardsUrl = "https://raw.githubusercontent.com/UNIT-Electronics/Uelectronics-ESP32-Arduino-Package/main/package_Uelectronics_esp32_index.json";

/** Las dos formas de completar la etapa Cargar. */
function LoadMethod({ current }: { current: "firmware" | "configuracion" }) {
  return (
    <nav className={s.methods} aria-label="Forma de cargar el programa">
      <a href="#kubi/firmware" aria-current={current === "firmware" ? "true" : undefined}>
        <strong>Desde el navegador</strong><span>Recomendado. Sin instalar nada, con Chrome o Edge.</span>
      </a>
      <a href="#kubi/configuracion" aria-current={current === "configuracion" ? "true" : undefined}>
        <strong>Con Arduino IDE</strong><span>En tu computadora, para ver o modificar el código.</span>
      </a>
    </nav>
  );
}

export const setupSteps: LessonStep[] = [
  {
    title: "Instala el paquete UNIT Electronics ESP32",
    body: (
      <>
        <LoadMethod current="configuracion" />
        <ol className={ui.numbered}>
          <li>En Arduino IDE, abre Archivo → Preferencias y pega esta dirección en <strong>URL adicionales de Gestor de placas</strong>.</li>
          <li>Abre el Gestor de placas, busca <strong>UNIT Electronics ESP32</strong> e instálalo.</li>
          <li>Conecta la Pulsar con un cable USB-C de datos.</li>
        </ol>
        <pre className={ui.code}><code>{boardsUrl}</code></pre>
      </>
    ),
  },
  {
    title: "Elige tu placa y activa USB CDC",
    intro: "Indica a Arduino qué Pulsar tienes y habilita el Monitor Serie por USB.",
    body: (
      <div className={s.split}>
        <div>
        <ol className={ui.numbered}>
          <li>En Herramientas → Placa → UNIT Electronics ESP32, elige <strong>ESP32H2 Dev Module</strong> para la Pulsar del kit. Solo si usas una Pulsar ESP32-C6, elige <strong>ESP32C6 Dev Module</strong>.</li>
          <li>En Herramientas → Puerto, elige el que apareció al conectarla.</li>
          <li>En Herramientas, activa <strong>USB CDC On Boot</strong>.</li>
        </ol>
        </div>
        <div>
        <div className={ui.gallery}>
          <ExpandableImage src={kubiAsset("firmware/placa.png")} title="Selección de ESP32H2 Dev Module" />
          <ExpandableImage src={kubiAsset("firmware/cdc.png")} title="Opción USB CDC On Boot en Arduino IDE" />
        </div>
        </div>
      </div>
    ),
  },
  {
    title: "Abre el código de Kubi",
    intro: "El programa completo viene como ejemplo de la biblioteca DevLab_BL. Puedes usarlo tal cual o modificarlo.",
    body: (
      <div className={s.split}>
        <div>
        <ol className={ui.numbered}>
          <li>En el Gestor de bibliotecas, instala <strong>DevLab_BL</strong> y acepta instalar también sus dependencias.</li>
          <li>Abre Archivo → Ejemplos → DevLab_BL → <strong>kubiAdvanceAcc</strong>.</li>
          <li>Cárgalo con el botón Subir. También puedes usar Programa → Exportar binario compilado y <a href="#kubi/firmware">cargar tu .bin desde el navegador</a>.</li>
        </ol>
        <div className={ui.gallery}>
          <ExpandableImage src={kubiAsset("firmware/devlab_lib.png")} title="DevLab_BL en el Gestor de bibliotecas" />
          <ExpandableImage src={kubiAsset("firmware/ejemplo.png")} title="Ejemplo kubiAdvanceAcc de DevLab_BL" />
        </div>
        </div>
        <div>
        <h2 className={ui.sectionLabel}>Código · kubiAdvanceAcc.ino</h2>
        <pre className={ui.code}><code>{kubiCode}</code></pre>
        <div className={ui.actions}>
          <a className={ui.btnGhost} href={`${repository}/tree/main/software`}>Más programas en el repositorio</a>
          <a className={ui.btnPrimary} href={`data:text/plain;charset=utf-8,${encodeURIComponent(kubiCode)}`} download="kubiAdvanceAcc.ino">↓ Descargar kubiAdvanceAcc.ino</a>
        </div>
        </div>
      </div>
    ),
  },
  {
    title: "Alternativa: esptool en la terminal",
    intro: "Usa esta opción solo si no puedes cargar desde el navegador ni desde Arduino IDE. Si ya cargaste Kubi, continúa.",
    body: (
      <div className={s.split}>
        <div>
        <ol className={ui.numbered}>
          <li>Descarga el programa compilado para tu placa y abre una terminal en esa carpeta.</li>
          <li>Con Python instalado, instala esptool 5 o posterior.</li>
          <li>Conecta la Pulsar y ejecuta la carga. esptool busca el puerto; si tienes varias placas, añade <code>--port</code> con el tuyo, por ejemplo <code>COM5</code> o <code>/dev/ttyACM0</code>, antes de <code>write-flash</code>.</li>
          <li>Al terminar, pulsa RESET en la Pulsar si Kubi no arranca solo.</li>
        </ol>
        </div>
        <div>
        <pre className={ui.code}><code>{`python -m pip install "esptool>=5"

${firmwares.map(({ chip, target, file }) => `# Pulsar ${chip}\npython -m esptool --chip ${target} write-flash 0x0 ${file}`).join("\n\n")}`}</code></pre>
        <div className={ui.actions}>
          {firmwares.map(({ chip, file, url }) => (
            <a key={file} className={chip === "ESP32-H2" ? ui.btnPrimary : ui.btnGhost} href={url} download={file}>↓ Descargar para {chip}</a>
          ))}
        </div>
        </div>
      </div>
    ),
  },
];

export const firmwareSteps: LessonStep[] = [
  {
    title: "Dale vida a Kubi",
    body: <><LoadMethod current="firmware" /><Flasher /></>,
  },
  {
    title: "Controla a Kubi por Bluetooth",
    intro: "Con el programa cargado, maneja a Kubi sin cable desde el navegador.",
    body: (
      <div className={s.split}>
        <div>
        <p style={{ marginBlock: "0 18px" }}><a className={ui.btnPrimary} href={controller} target="_blank" rel="noopener noreferrer">Abrir el controlador de Kubi</a></p>
        <ol className={ui.numbered}>
          <li>Abre el controlador en Google Chrome, con Kubi encendido.</li>
          <li>Conéctate y elige el dispositivo cuyo nombre empieza por <strong>KUBI_</strong>, el mismo que aparece en la pantalla.</li>
          <li>Activa expresiones o prueba el modo automático: inclina a Kubi para que reaccione con el BMI270.</li>
          <li>Envía un mensaje, sincroniza la hora o inicia el temporizador Pomodoro.</li>
        </ol>
        </div>
        <div>
        <div className={ui.gallery}>
          <ExpandableImage src={kubiAsset("firmware/web_bluetooth.png")} title="Interfaz del controlador Web Bluetooth" />
          <ExpandableImage src={kubiAsset("firmware/web_bluetooth_linker.png")} title="Selección de Kubi por Bluetooth" />
        </div>
        <aside className={ui.tip}>
          <strong>¿Quieres modificar el programa?</strong>
          <p>Kubi ya funciona. Para cambiar su código, sigue la guía de <a href="#kubi/configuracion">Arduino IDE</a>.</p>
        </aside>
        <p>Consulta también la <a href={library}>biblioteca DevLab_BL</a> y la <a href={kubiAsset("referencia.pdf")}>referencia técnica de Kubi (PDF)</a>.</p>
        </div>
      </div>
    ),
  },
];
