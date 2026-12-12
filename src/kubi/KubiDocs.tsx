import { useState } from "react";
import { ExpandableImage } from "@/ui/ExpandableImage";
import { controller, electronics, fullClip, kubiAsset, library, printedParts, repository } from "./content";
import { Viewer3D, type ViewerClip } from "./Viewer3D";
import { PartsBench, type BenchPart } from "./PartsBench";
import type { LessonStep } from "./Lesson";
import s from "./Kubi.module.css";

// Para qué sirve cada pieza, en palabras de principiante.
const roles: Record<string, string> = {
  pulsar: "El cerebro de Kubi: ejecuta el programa, lee el sensor, dibuja en la pantalla y carga la batería por USB-C.",
  battery: "Alimenta a Kubi sin cable. Se conecta a la Pulsar con el conector PH 2.0.",
  oled: "La cara de Kubi: aquí aparecen las expresiones, los mensajes y la hora.",
  qwiic: "Reparte el bus I²C: la pantalla va soldada a él y por sus conectores QWIIC llegan la Pulsar y el sensor.",
  bmi270: "Detecta movimiento e inclinación para que Kubi reaccione cuando lo mueves.",
  "Cables QWIIC": "Unen la Pulsar, el expansor y el sensor sin soldar: solo se enchufan.",
  "Conector PH 2.0 mm de dos pines": "Se suelda a la Pulsar para enchufar la batería. Respeta la polaridad: + a VBAT y − a GND.",
  "screw-m12x4": "Tornillos pequeños que sujetan la pantalla OLED al DisplayHolder.",
  "screw-m2x5": "Fijan el BMI270 a su soporte y la Pulsar al BatteryHolder.",
  Front: "La carcasa principal, con la abertura por donde se ve la pantalla.",
  Back: "Tapa trasera que cierra a Kubi al final del armado.",
  BatteryHolder: "La base interna: aloja la batería y sobre ella se montan la Pulsar y los demás soportes.",
  DisplayHolder: "Sostiene la pantalla OLED en su lugar detrás de la carcasa frontal.",
  SensorHolder: "Sostiene el BMI270 y se une al BatteryHolder.",
  MergePiece: "Se insertan en los costados de la carcasa frontal para fijar la estructura.",
};

// Datos clave y pasos del armado donde aparece cada pieza (según las instrucciones de content.ts).
const facts: Record<string, Pick<BenchPart, "specs" | "steps">> = {
  pulsar: { specs: [["Chip", "ESP32-H2 o C6"], ["Puerto", "USB-C"]], steps: [2, 7] },
  battery: { specs: [["Voltaje", "3.7 V"], ["Capacidad", "400 mAh"], ["Conector", "PH 2.0"]], steps: [6, 7] },
  oled: { specs: [["Resolución", "128 × 64"], ["Tamaño", "0.96″"], ["I²C", "0x3C"]], steps: [2, 3] },
  qwiic: { specs: [["Bus", "I²C"], ["Conector", "QWIIC"]], steps: [2, 7] },
  bmi270: { specs: [["Mide", "Aceleración y giro"], ["I²C", "0x69"]], steps: [4, 7] },
  "Cables QWIIC": { specs: [["Conexión", "Sin soldar"]], steps: [7] },
  "Conector PH 2.0 mm de dos pines": { specs: [["Pines", "2"], ["Paso", "2.0 mm"]], steps: [2] },
  "screw-m12x4": { specs: [["Medida", "M1.2 × 4 mm"]], steps: [3] },
  "screw-m2x5": { specs: [["Medida", "M2 × 5 mm"]], steps: [4, 7] },
  Front: { steps: [8, 9] },
  Back: { steps: [10] },
  BatteryHolder: { steps: [1, 5, 6, 7] },
  DisplayHolder: { steps: [1, 3] },
  SensorHolder: { steps: [4, 5] },
  MergePiece: { steps: [9] },
};
const printSpecs: [string, string][] = [["Material", "PLA"], ["Relleno", "10 %"]];

const electronicParts: BenchPart[] = electronics.map(([quantity, name, image]) => ({
  name, quantity, role: roles[image ?? name] ?? "", ...facts[image ?? name],
  image: image ? kubiAsset(`bom/${image}.png`) : undefined,
}));

const printParts: BenchPart[] = printedParts.map(([quantity, name, file]) => ({
  name, quantity, role: roles[file] ?? "", specs: printSpecs, ...facts[file],
  image: kubiAsset(`bom/${file.toLowerCase()}.png`),
  download: { href: kubiAsset(`impresion/${file}.stl`), file: `${file}.stl` },
}));

/** Mesa de trabajo 3D: Kubi armado, para girarlo y ver el armado completo antes de empezar. */
function KitPreview() {
  const [clip, setClip] = useState<ViewerClip>(fullClip);
  return (
    <section className={s.kitPreview} aria-label="Mesa de trabajo 3D">
      <Viewer3D clip={clip} orbit="145deg 65deg auto" playbackLabel="Ver armado completo"
        onPlay={() => setClip({ ...fullClip, play: true })} />
    </section>
  );
}

const tools = ["Impresora 3D con PLA", "Cautín", "Destornillador Phillips de precisión", "Cable USB-C de datos"];

export const componentSteps: LessonStep[] = [
  {
    title: "Conoce a Kubi",
    intro: "Kubi Basic usa una Pulsar, una pantalla OLED y un BMI270 para mostrar expresiones y reaccionar al movimiento. Antes de armarlo, reúne las piezas y prepara la carcasa.",
    body: (
      <div className={s.introSplit}>
        <div>
          <ul className={s.introFacts}>
            <li><strong>{electronics.length}</strong> piezas de electrónica y tornillería</li>
            <li><strong>{printedParts.length}</strong> piezas para imprimir en PLA</li>
            <li><strong>10</strong> pasos de armado guiados</li>
          </ul>
          <div className={s.howTo}>
            <span>En esta etapa</span>
            <ol>
              <li>Gira el modelo 3D para ver cómo queda Kubi armado.</li>
              <li>Revisa la electrónica en el banco de trabajo y marca lo que ya tienes.</li>
              <li>Descarga los STL e imprime la carcasa.</li>
            </ol>
          </div>
          <div className={s.howTo}>
            <span>Herramientas que necesitas</span>
            <ul className={s.toolList}>{tools.map((tool) => <li key={tool}>{tool}</li>)}</ul>
          </div>
        </div>
        <KitPreview />
      </div>
    ),
  },
  {
    title: "Reúne la electrónica",
    intro: "Revisa cada pieza en el banco de trabajo: para qué sirve, sus datos clave y en qué paso se usa. Márcala cuando la tengas.",
    body: <PartsBench id="electronica" label="Electrónica y tornillería" parts={electronicParts} />,
  },
  {
    title: "Imprime la carcasa",
    intro: "Descarga los seis archivos STL. Sigue la orientación de la imagen y activa soportes en las zonas necesarias.",
    body: (
      <>
        <aside className={s.tip}>
          <strong>Ajustes de impresión</strong>
          <p>Imprime en PLA con 10 % de relleno y limpia los bordes. Prueba el ajuste de los soportes antes de unirlos. Si una pieza ofrece resistencia, lija ligeramente el borde.</p>
        </aside>
        <PartsBench id="impresion" label="Piezas para imprimir" parts={printParts} />
        <div className={s.gallery} data-wide>
          <ExpandableImage src={kubiAsset("Orientation.png")} title="Orientación de impresión" />
          <ExpandableImage src={kubiAsset("kubi-exploded.png")} title="Vista explotada de Kubi Basic" />
          <ExpandableImage src={kubiAsset("kubi-dimensions.png")} title="Diagrama dimensional de Kubi" />
        </div>
        <aside className={s.tip}>
          <strong>Antes de empezar el armado</strong>
          <p>Ten a la mano un cautín, un destornillador Phillips de precisión y un cable USB-C de datos. La carcasa ensamblada mide 70.9 × 56.5 × 70.0 mm.</p>
        </aside>
      </>
    ),
  },
];

export function Connections() {
  return (
    <>
      <h1 tabIndex={-1}>Conexiones de Kubi Basic</h1>
      <p>Completa las conexiones tras fijar la Pulsar y antes de cerrar la carcasa.</p>
      <aside className={s.tip} data-tone="warn">
        <strong>Revisa la polaridad</strong>
        <p>Alinea los conectores QWIIC y verifica la polaridad de la batería antes de enchufarla.</p>
      </aside>
      <div className={s.documentSplit}>
        <div className={s.tableWrap}>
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
        <figure className={s.illustration}>
          <ExpandableImage src={kubiAsset("kubi-electronics.png")} title="Vista posterior con la electrónica instalada" />
          <figcaption>Vista posterior de la electrónica instalada</figcaption>
        </figure>
      </div>
      <h2>Bus I²C del firmware de referencia</h2>
      <div className={s.tableWrap}>
        <table>
          <thead><tr><th>Placa</th><th>SDA</th><th>SCL</th></tr></thead>
          <tbody>
            <tr><td>Pulsar ESP32-H2</td><td>GPIO 12</td><td>GPIO 22</td></tr>
            <tr><td>Pulsar ESP32-C6</td><td>GPIO 6</td><td>GPIO 7</td></tr>
          </tbody>
        </table>
      </div>
      <p>OLED SSD1306 <code>0x3C</code> · BMI270 <code>0x69</code></p>
      <div className={s.actions}>
        <a className={s.btnGhost} href="#kubi/armado/7">← Ver el cableado en 3D</a>
        <a className={s.btnPrimary} href="#kubi/armado/8">Colocar la carcasa →</a>
      </div>
    </>
  );
}

export const setupSteps: LessonStep[] = [
  {
    title: "Instala el soporte ESP32",
    intro: "Con Kubi armado, prepara Arduino IDE para cargar las pruebas de la pantalla y del sensor.",
    body: (
      <>
        <ol className={s.numbered}>
          <li>En Arduino IDE, abre el Gestor de placas e instala el soporte <strong>esp32 de Espressif Systems</strong>.</li>
          <li>Conecta la Pulsar con un cable USB-C de datos.</li>
        </ol>
        <aside className={s.tip} data-tone="warn">
          <strong>Usa un cable de datos</strong>
          <p>Algunos cables USB-C solo cargan. Si la Pulsar no aparece como puerto en Arduino IDE, prueba con otro cable.</p>
        </aside>
      </>
    ),
  },
  {
    title: "Elige tu placa y activa USB CDC",
    intro: "Indica a Arduino qué Pulsar tienes y habilita el Monitor Serie por USB.",
    body: (
      <div className={s.documentSplit}>
        <ol className={s.numbered}>
          <li>Selecciona <strong>ESP32H2 Dev Module</strong> si tu Pulsar es H2 o <strong>ESP32C6 Dev Module</strong> si es C6. Elige el puerto que apareció al conectarla.</li>
          <li>En Herramientas activa <strong>USB CDC On Boot</strong> para leer la salida en el Monitor Serie por USB.</li>
        </ol>
        <figure className={s.illustration}>
          <ExpandableImage src={kubiAsset("firmware/cdc.png")} title="Opción USB CDC On Boot en Arduino IDE" />
          <figcaption>USB CDC On Boot en el menú Herramientas</figcaption>
        </figure>
      </div>
    ),
  },
];

export function Firmware() {
  return (
    <>
      <h1 tabIndex={-1}>Activa Kubi</h1>
      <p>Cuando la pantalla y el BMI270 respondan, carga el programa que quieras usar a diario.</p>
      <h2>Web Bluetooth con Pulsar ESP32-H2</h2>
      <ol className={s.numbered}>
        <li>En el Gestor de bibliotecas de Arduino IDE instala <code>Devlab_BL</code>.</li>
        <li>Abre un ejemplo para Kubi H2 de la biblioteca, cárgalo y verifica en el Monitor Serie que haya iniciado.</li>
        <li>En Google Chrome, abre el <a href={controller}>controlador Web Bluetooth</a> y selecciona el dispositivo Kubi.</li>
      </ol>
      <h2>Código de referencia</h2>
      <p>El repositorio contiene programas independientes para <a href={`${repository}/tree/main/software/kubi`}>ESP32-H2</a> y <a href={`${repository}/tree/main/software/kubi_c6`}>ESP32-C6</a>. Los ejemplos con Web Bluetooth para H2 se encuentran en <a href={library}>Devlab_BL</a>.</p>
      <h2>Control desde el navegador</h2>
      <p>Con un ejemplo H2 compatible en ejecución, abre el <a href={controller}>controlador Web Bluetooth</a> en Google Chrome y selecciona el dispositivo Kubi. Las funciones disponibles dependen del firmware que hayas cargado.</p>
      <ul>
        <li>Activa expresiones o prueba el modo automático inclinando Kubi para disparar reacciones con el BMI270.</li>
        <li>Envía un mensaje o la temperatura actual a la OLED.</li>
        <li>Prueba el temporizador Pomodoro y sincroniza la hora desde el controlador. El reloj también puede usar un RTC si el firmware y el montaje lo incluyen.</li>
      </ul>
      <div className={s.gallery} data-wide>
        <ExpandableImage src={kubiAsset("firmware/devlab_lib.png")} title="Gestor de bibliotecas de Arduino IDE" />
        <ExpandableImage src={kubiAsset("firmware/web_bluetooth.png")} title="Interfaz del controlador Web Bluetooth" />
        <ExpandableImage src={kubiAsset("firmware/web_bluetooth_linker.png")} title="Selección de Kubi por Bluetooth" />
      </div>
      <p>Consulta también la <a href={kubiAsset("referencia.pdf")}>referencia técnica de Kubi (PDF)</a>.</p>
      <a href="#kubi/ejemplos">← Volver a las pruebas</a>
    </>
  );
}
