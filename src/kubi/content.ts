import assembly from "./assembly.json";

export const kubiAsset = (file: string) => `${import.meta.env.BASE_URL}kubi/${file}`;
export const repository = "https://github.com/UNIT-Electronics-MX/unit_kubi_pulsar_desk_pet";
export const library = "https://github.com/UNIT-Electronics-MX/unit_devlab_bl_library";
export const controller = "https://unit-electronics-mx.github.io/unit_devlab_bl_library/";

const instructions = [
  "Coloca el DisplayHolder sobre el BatteryHolder. Con el cautín, funde uniformemente los puntos de contacto de los dos soportes.",
  "Suelda la pantalla OLED directamente al expansor I²C con bus QWIIC. Suelda el conector PH 2.0 de dos pines a la Pulsar con la batería y el USB desconectados.",
  "Inserta la pantalla por detrás del DisplayHolder. Alinea los dos orificios y fija la pantalla con dos tornillos M1.2 × 4 mm. Aprieta solo hasta que quede firme.",
  "Orienta el BMI270 como aparece en las imágenes y fíjalo al SensorHolder con dos tornillos M2 × 5 mm.",
  "Acopla el SensorHolder al BatteryHolder y une los puntos de contacto de ambos soportes con el cautín.",
  "Desliza la batería LiPo de 3.7 V y 400 mAh dentro del BatteryHolder. Deja el conector accesible para el cableado.",
  "Fija la Pulsar al BatteryHolder con dos tornillos M2 × 5 mm. Conecta un cable QWIIC de la Pulsar al expansor de la pantalla y otro del expansor al BMI270. Verifica la polaridad y enchufa la LiPo al conector PH 2.0 de la Pulsar.",
  "Introduce el conjunto electrónico en la carcasa frontal. Alinea la pantalla con la abertura y acomoda los cables QWIIC y el de la batería dentro de la carcasa.",
  "Inserta las dos MergePiece en los costados de la carcasa frontal para fijar la estructura.",
  "Coloca la tapa trasera y comprueba que los cables queden libres.",
];

const titles = [
  "Une los soportes de pantalla y batería",
  "Suelda la pantalla y el conector PH 2.0",
  "Fija la pantalla al DisplayHolder",
  "Monta el BMI270 en su soporte",
  "Une los soportes de sensor y batería",
  "Inserta la batería",
  "Fija y conecta la Pulsar",
  "Inserta la electrónica en la carcasa",
  "Coloca las dos piezas laterales",
  "Cierra la carcasa",
];

export const steps = assembly.pasos.map(({ paso, piezas, inicio_s, fin_s }, index) => ({
  number: paso,
  title: titles[index]!,
  parts: paso === 2 ? [...piezas, "Conector PH 2.0", "UNIT Pulsar"] : paso === 7 ? [...piezas, "2 × cable QWIIC", "Batería LiPo con enchufe PH 2.0"] : piezas,
  text: instructions[index]!,
  clip: { start: inicio_s, end: fin_s },
  images: Array.from({ length: paso === 2 ? 4 : paso === 6 ? 1 : 2 }, (_, image) =>
    kubiAsset(`assembly/Step${paso}${paso === 6 ? "" : `-${image + 1}`}.png`)),
}));

export const fullClip = { start: steps[0]!.clip.start, end: assembly.duracion_s };

export const electronics: [quantity: string, name: string, image?: string][] = [
  ["1", "UNIT Pulsar ESP32-H2 o ESP32-C6", "pulsar"],
  ["1", "Batería LiPo de 3.7 V y 400 mAh", "battery"],
  ["1", "OLED SSD1306 de 0.96″, 128 × 64", "oled"],
  ["1", "Expansor I²C con bus QWIIC", "qwiic"],
  ["1", "Sensor inercial BMI270", "bmi270"],
  ["2", "Cables QWIIC"],
  ["1", "Conector PH 2.0 mm de dos pines"],
  ["2", "Tornillos M1.2 × 4 mm para la OLED", "screw-m12x4"],
  ["4", "Tornillos M2 × 5 mm para el sensor y la Pulsar", "screw-m2x5"],
];

export const printedParts = [
  ["1", "Carcasa frontal", "Front"],
  ["1", "Tapa trasera", "Back"],
  ["1", "Soporte de batería", "BatteryHolder"],
  ["1", "Soporte de pantalla", "DisplayHolder"],
  ["1", "Soporte de sensor", "SensorHolder"],
  ["2", "Pieza lateral", "MergePiece"],
] as const;
