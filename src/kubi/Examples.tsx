import scan from "./examples/kubi_i2c.ino?raw";
import oled from "./examples/kubi_oled.ino?raw";
import motion from "./examples/kubi_movimiento.ino?raw";
import type { LessonStep } from "@/ui/LessonCard";
import ui from "@/ui/Shell.module.css";
import s from "./Kubi.module.css";

const examples = [
  {
    title: "Detecta los módulos por I²C",
    file: "kubi_i2c.ino",
    code: scan,
    description: "Abre el Monitor Serie a 115200 baudios. Con el cableado completo verás la OLED en 0x3C y el BMI270 en 0x69.",
    libraries: "Wire (incluida con el soporte para ESP32)",
  },
  {
    title: "Muestra un mensaje en la OLED",
    file: "kubi_oled.ino",
    code: oled,
    description: "Al arrancar, la pantalla debe mostrar «Hola Kubi». Cambia ese texto en el sketch y vuelve a cargarlo.",
    libraries: "Adafruit GFX Library y Adafruit SSD1306",
  },
  {
    title: "Lee el movimiento del BMI270",
    file: "kubi_movimiento.ino",
    code: motion,
    description: "Abre el Monitor Serie a 115200 baudios e inclina a Kubi para ver cómo cambia la aceleración en X, Y y Z.",
    libraries: "SparkFun BMI270 Arduino Library",
  },
];

export const exampleSteps: LessonStep[] = [
  {
    title: "Prepara la carga",
    intro: "Carga los ejemplos en orden: primero comprueba que Arduino detecte los dos módulos, luego prueba la pantalla y el sensor por separado. Los sketches usan los pines de Kubi Basic para Pulsar ESP32-H2 y ESP32-C6.",
    body: (
      <ol className={ui.numbered}>
        <li>Selecciona tu placa y puerto en Arduino IDE. Consulta la <a href="#kubi/configuracion">configuración inicial</a> si es tu primera carga.</li>
        <li>Instala las bibliotecas del ejemplo. Descarga el archivo y guárdalo en una carpeta con el mismo nombre, sin la extensión <code>.ino</code>.</li>
        <li>Abre el sketch y cárgalo. La carga reemplaza el programa que esté en la placa.</li>
      </ol>
    ),
  },
  ...examples.map(({ title, file, description, libraries, code }, index) => ({
    title,
    intro: description,
    body: (
      <div className={s.exampleSplit}>
        <div className={s.exampleMeta}>
          <div className={s.exampleFact}><span>Archivo</span><code>{file}</code></div>
          <div className={s.exampleFact}><span>Bibliotecas</span>{libraries}</div>
          <a className={ui.btnPrimary} href={`data:text/plain;charset=utf-8,${encodeURIComponent(code)}`} download={file}>↓ Descargar {file}</a>
          {index === 0 && (
            <aside className={ui.tip} data-tone="warn">
              <strong>¿Falta un dispositivo?</strong>
              <p>Revisa los arneses en <a href="#kubi/conexiones">Cableado y pines</a>.</p>
            </aside>
          )}
        </div>
        <pre className={ui.code}><code>{code}</code></pre>
      </div>
    ),
  })),
];
