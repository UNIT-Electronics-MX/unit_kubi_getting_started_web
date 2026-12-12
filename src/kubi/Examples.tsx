import scan from "./examples/kubi_i2c.ino?raw";
import oled from "./examples/kubi_oled.ino?raw";
import motion from "./examples/kubi_movimiento.ino?raw";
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

export function Examples() {
  return (
    <>
      <h1 tabIndex={-1}>Prueba los módulos de Kubi</h1>
      <p>Carga los ejemplos en orden. Primero comprueba que Arduino detecte los dos módulos, luego prueba la pantalla y el sensor por separado. Los sketches usan los pines de Kubi Basic para Pulsar ESP32-H2 y ESP32-C6.</p>
      <ol>
        <li>Selecciona tu placa y puerto en Arduino IDE. Consulta la <a href="#kubi/configuracion">configuración inicial</a> si es tu primera carga.</li>
        <li>Instala las bibliotecas del ejemplo. Descarga el archivo y guárdalo en una carpeta con el mismo nombre, sin la extensión <code>.ino</code>.</li>
        <li>Abre el sketch y cárgalo. La carga reemplaza el programa que esté en la placa.</li>
      </ol>
      {examples.map(({ title, file, description, libraries, code }, index) => (
        <section key={file} className={s.example}>
          <h2>{index + 1}. {title}</h2>
          <p>{description}</p>
          <p><strong>Bibliotecas</strong> · {libraries}</p>
          <a className={s.download} href={`data:text/plain;charset=utf-8,${encodeURIComponent(code)}`} download={file}>Descargar {file}</a>
          <details>
            <summary>Ver código</summary>
            <pre><code>{code}</code></pre>
          </details>
        </section>
      ))}
      <p>Si falta algún dispositivo en el escaneo, revisa los arneses en <a href="#kubi/conexiones">Cableado</a>.</p>
      <div className={s.actions}>
        <a className={s.btnGhost} href="#kubi/configuracion">← Configurar Arduino</a>
        <a className={s.btnPrimary} href="#kubi/firmware">Cargar el programa de Kubi →</a>
      </div>
    </>
  );
}
