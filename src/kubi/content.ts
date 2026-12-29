import assembly from "./assembly.json";

export const kubiAsset = (file: string) => `${import.meta.env.BASE_URL}kubi/${file}`;
export const repository = "https://github.com/UNIT-Electronics-MX/unit_kubi_pulsar_desk_pet";
export const library = "https://github.com/UNIT-Electronics-MX/unit_devlab_bl_library";
export const controller = "https://unit-electronics-mx.github.io/unit_devlab_bl_library/";

const instructions = [
  "Coloca el soporte de pantalla sobre el soporte de batería. Con el cautín, funde uniformemente los puntos de contacto de los dos soportes.",
  "A la izquierda, suelda la pantalla OLED al expansor I²C QWIIC. A la derecha, suelda el conector PH 2.0 de dos pines a la Pulsar con la batería y el USB desconectados.",
  "Inserta la pantalla por detrás del soporte de pantalla. Alinea los dos orificios y fija la pantalla con dos tornillos M1.2 × 4 mm. Aprieta solo hasta que quede firme.",
  "Con el sensor desconectado, se recomienda unir con una gota de estaño los dos contactos del puente SB2, marcado «I²C Pull ups», para activar las resistencias pull-up de SDA y SCL. Orienta el BMI270 como aparece en las imágenes y fíjalo al soporte del sensor con dos tornillos M2 × 5 mm.",
  "Acopla el soporte del sensor al soporte de batería y une los puntos de contacto de ambos soportes con el cautín.",
  "Desliza la batería LiPo de 3.7 V y 400 mAh dentro del soporte de batería. Deja el conector accesible para el cableado.",
  "Coloca la Pulsar en el soporte de batería y alinea los orificios, todavía sin tornillos. Conecta un cable QWIIC de la Pulsar al expansor de la pantalla y otro del expansor al BMI270. Verifica la polaridad y enchufa la LiPo al conector PH 2.0 de la Pulsar.",
  "Introduce el conjunto electrónico en la carcasa frontal. Alinea la pantalla con la abertura y acomoda los cables QWIIC y el de la batería dentro de la carcasa. Con la carcasa ya colocada sobre los soportes, fija la Pulsar con dos tornillos M2 × 5 mm.",
  "Desde la parte trasera abierta, desliza una pieza lateral en la ranura interior de cada costado de la carcasa frontal. Empújalas hacia el frente hasta que queden firmes; no entran por fuera de la carcasa. Una parte de cada pieza debe sobresalir por detrás para encajar en la tapa trasera.",
  "Coloca la tapa trasera y comprueba que los cables queden libres.",
];

const titles = [
  "Une los soportes de pantalla y batería",
  "Prepara la OLED y la Pulsar",
  "Fija la pantalla en su soporte",
  "Monta el BMI270 en su soporte",
  "Une los soportes de sensor y batería",
  "Inserta la batería",
  "Coloca y conecta la Pulsar",
  "Inserta la electrónica y fija la Pulsar",
  "Coloca las dos piezas laterales",
  "Cierra la carcasa",
];

export type Part = {
  id: string;
  name: string;
  label: string;
  quantity: number;
  perStep?: number;
  role: string;
  specs: [string, string][];
  steps: number[];
  image?: string;
  file?: string;
};

export const parts: Part[] = [
  {
    id: "pulsar", name: "UNIT Pulsar ESP32-H2", label: "Pulsar ESP32-H2", quantity: 1,
    role: "El cerebro de Kubi: ejecuta el programa, lee el sensor, dibuja en la pantalla y carga la batería por USB-C.",
    image: kubiAsset("bom/pulsar.png"), specs: [["Chip", "ESP32-H2"], ["Puerto", "USB-C"]], steps: [2, 7, 8],
  },
  {
    id: "battery", name: "Batería LiPo de 3.7 V y 400 mAh", label: "Batería LiPo", quantity: 1,
    role: "Alimenta a Kubi sin cable. Se conecta a la Pulsar con el conector PH 2.0.",
    image: kubiAsset("bom/battery.png"), specs: [["Voltaje", "3.7 V"], ["Capacidad", "400 mAh"], ["Conector", "PH 2.0"]], steps: [6, 7],
  },
  {
    id: "oled", name: "OLED SSD1306 de 0.96″, 128 × 64", label: "Pantalla OLED", quantity: 1,
    role: "La cara de Kubi: aquí aparecen las expresiones, los mensajes y la hora.",
    image: kubiAsset("bom/oled.png"), specs: [["Resolución", "128 × 64"], ["Tamaño", "0.96″"], ["I²C", "0x3C"]], steps: [2, 3],
  },
  {
    id: "qwiic", name: "Expansor I²C con bus QWIIC", label: "Expansor I²C", quantity: 1,
    role: "Reparte el bus I²C: la pantalla va soldada a él y por sus conectores QWIIC llegan la Pulsar y el sensor.",
    image: kubiAsset("bom/qwiic.png"), specs: [["Bus", "I²C"], ["Conector", "QWIIC"]], steps: [2, 3, 7],
  },
  {
    id: "bmi270", name: "Sensor inercial BMI270", label: "Sensor BMI270", quantity: 1,
    role: "Detecta movimiento e inclinación para que Kubi reaccione cuando lo mueves.",
    image: kubiAsset("bom/bmi270.png"), specs: [["Mide", "Aceleración y giro"], ["I²C", "0x69"]], steps: [4, 5, 7],
  },
  {
    id: "cables", name: "Cables QWIIC", label: "Cables QWIIC", quantity: 2,
    role: "Unen la Pulsar, el expansor y el sensor sin soldar: solo se enchufan.",
    specs: [["Conexión", "Sin soldar"]], steps: [7],
  },
  {
    id: "ph2", name: "Conector PH 2.0 mm de dos pines", label: "Conector PH 2.0", quantity: 1,
    role: "Se suelda a la Pulsar para enchufar la batería. Respeta la polaridad: + a VBAT y − a GND.",
    specs: [["Pines", "2"], ["Paso", "2.0 mm"]], steps: [2],
  },
  {
    id: "screw-m12x4", name: "Tornillos M1.2 × 4 mm para la OLED", label: "Tornillos M1.2 × 4 mm", quantity: 2,
    role: "Tornillos pequeños que sujetan la pantalla OLED al soporte de pantalla.",
    image: kubiAsset("bom/screw-m12x4.png"), specs: [["Medida", "M1.2 × 4 mm"]], steps: [3],
  },
  {
    id: "screw-m2x5", name: "Tornillos M2 × 5 mm para el sensor y la Pulsar", label: "Tornillos M2 × 5 mm", quantity: 4, perStep: 2,
    role: "Fijan el BMI270 a su soporte y, con la carcasa frontal ya colocada, la Pulsar al soporte de batería.",
    image: kubiAsset("bom/screw-m2x5.png"), specs: [["Medida", "M2 × 5 mm"]], steps: [4, 8],
  },
  {
    id: "Front", name: "Carcasa frontal", label: "Carcasa frontal", quantity: 1,
    role: "La carcasa principal, con la abertura por donde se ve la pantalla.",
    image: kubiAsset("bom/front.png"), file: "Front.stl", specs: [["En el kit", "Sí"]], steps: [8, 9],
  },
  {
    id: "Back", name: "Tapa trasera", label: "Tapa trasera", quantity: 1,
    role: "Tapa trasera que cierra a Kubi al final del armado.",
    image: kubiAsset("bom/back.png"), file: "Back.stl", specs: [["En el kit", "Sí"]], steps: [10],
  },
  {
    id: "BatteryHolder", name: "Soporte de batería", label: "Soporte de batería", quantity: 1,
    role: "La base interna: aloja la batería y sobre ella se montan la Pulsar y los demás soportes.",
    image: kubiAsset("bom/batteryholder.png"), file: "BatteryHolder.stl", specs: [["En el kit", "Sí"]], steps: [1, 5, 6, 7],
  },
  {
    id: "DisplayHolder", name: "Soporte de pantalla", label: "Soporte de pantalla", quantity: 1,
    role: "Sostiene la pantalla OLED en su lugar detrás de la carcasa frontal.",
    image: kubiAsset("bom/displayholder.png"), file: "DisplayHolder.stl", specs: [["En el kit", "Sí"]], steps: [1, 3],
  },
  {
    id: "SensorHolder", name: "Soporte de sensor", label: "Soporte de sensor", quantity: 1,
    role: "Sostiene el BMI270 y se une al soporte de batería.",
    image: kubiAsset("bom/sensorholder.png"), file: "SensorHolder.stl", specs: [["En el kit", "Sí"]], steps: [4, 5],
  },
  {
    id: "MergePiece", name: "Pieza lateral", label: "Pieza lateral", quantity: 2,
    role: "Se deslizan desde atrás en las ranuras interiores de la carcasa frontal y la unen con la tapa trasera.",
    image: kubiAsset("bom/mergepiece.png"), file: "MergePiece.stl", specs: [["En el kit", "Sí"]], steps: [9],
  },
];

export const steps = assembly.pasos.map(({ paso, inicio_s, fin_s }, index) => ({
  number: paso,
  title: titles[index]!,
  parts: parts.filter((part) => part.steps.includes(paso)),
  text: instructions[index]!,
  clip: { start: inicio_s, end: fin_s },
  images: Array.from({ length: paso === 2 ? 4 : paso === 6 ? 1 : 2 }, (_, image) =>
    kubiAsset(`assembly/Step${paso}${paso === 6 ? "" : `-${image + 1}`}.png`)),
}));

export const fullClip = { start: steps[0]!.clip.start, end: assembly.duracion_s };
