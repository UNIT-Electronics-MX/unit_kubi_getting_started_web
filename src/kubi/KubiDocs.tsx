import { ExpandableImage } from "@/ui/ExpandableImage";
import { controller, electronics, kubiAsset, library, printedParts, repository } from "./content";
import s from "./Kubi.module.css";

export function Components() {
  return (
    <>
      <h1 tabIndex={-1}>Componentes e impresión</h1>
      <p>Kubi Basic usa una Pulsar, una pantalla OLED y un BMI270 para mostrar expresiones y reaccionar al movimiento. Reúne las piezas y prepara la carcasa antes de empezar.</p>
      <h2>Electrónica y tornillería</h2>
      <ul className={s.parts}>
        {electronics.map(([quantity, name, image]) => (
          <li key={name}>
            {image && <img loading="lazy" alt="" src={kubiAsset(`bom/${image}.png`)} />}
            <span>{name} <small>× {quantity}</small></span>
          </li>
        ))}
      </ul>
      <h2>Piezas para imprimir</h2>
      <p>Imprime en PLA con 10 % de relleno. Sigue la orientación de la imagen, activa soportes en las zonas necesarias y limpia los bordes. Prueba el ajuste de los soportes antes de unirlos. Si una pieza ofrece resistencia, lija ligeramente el borde.</p>
      <ul className={s.parts}>
        {printedParts.map(([quantity, name, file]) => (
          <li key={file}>
            <img loading="lazy" alt="" src={kubiAsset(`bom/${file.toLowerCase()}.png`)} />
            <span>{name} <small>× {quantity}</small></span>
            <a href={kubiAsset(`impresion/${file}.stl`)} download>Descargar {file}.stl</a>
          </li>
        ))}
      </ul>
      <div className={s.gallery} data-wide>
        <ExpandableImage src={kubiAsset("Orientation.png")} title="Orientación de impresión" />
        <ExpandableImage src={kubiAsset("kubi-exploded.png")} title="Vista explotada de Kubi Basic" />
        <ExpandableImage src={kubiAsset("kubi-dimensions.png")} title="Diagrama dimensional de Kubi" />
      </div>
      <p>Ten a la mano un cautín, un destornillador Phillips de precisión y un cable USB-C de datos. La carcasa ensamblada mide 70.9 × 56.5 × 70.0 mm.</p>
      <a className={s.btnPrimary} href="#kubi/armado/1">Empezar el armado →</a>
    </>
  );
}

export function Connections() {
  return (
    <>
      <h1 tabIndex={-1}>Conexiones de Kubi Basic</h1>
      <p>Completa las conexiones tras fijar la Pulsar y antes de cerrar la carcasa. Alinea los conectores QWIIC y verifica la polaridad de la batería antes de enchufarla.</p>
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

export function Setup() {
  return (
    <>
      <h1 tabIndex={-1}>Configura Arduino para tu Pulsar</h1>
      <p>Con Kubi armado, prepara la conexión USB para cargar las pruebas de la pantalla y del sensor.</p>
      <div className={s.documentSplit}>
        <ol>
          <li>En Arduino IDE, abre el Gestor de placas e instala el soporte <strong>esp32 de Espressif Systems</strong>.</li>
          <li>Conecta la Pulsar con un cable USB-C de datos.</li>
          <li>Selecciona <strong>ESP32H2 Dev Module</strong> si tu Pulsar es H2 o <strong>ESP32C6 Dev Module</strong> si es C6. Elige el puerto que apareció al conectarla.</li>
          <li>En Herramientas activa <strong>USB CDC On Boot</strong> para leer la salida en el Monitor Serie por USB.</li>
        </ol>
        <figure className={s.illustration}>
          <ExpandableImage src={kubiAsset("firmware/cdc.png")} title="Opción USB CDC On Boot en Arduino IDE" />
          <figcaption>USB CDC On Boot en el menú Herramientas</figcaption>
        </figure>
      </div>
      <div className={s.actions}>
        <a className={s.btnGhost} href="#kubi/armado/10">← Volver al cierre</a>
        <a className={s.btnPrimary} href="#kubi/ejemplos">Probar pantalla y sensor →</a>
      </div>
    </>
  );
}

export function Firmware() {
  return (
    <>
      <h1 tabIndex={-1}>Activa Kubi</h1>
      <p>Cuando la pantalla y el BMI270 respondan, carga el programa que quieras usar a diario.</p>
      <h2>Web Bluetooth con Pulsar ESP32-H2</h2>
      <ol>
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
