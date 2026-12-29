import { kubiAsset } from "./content";

/** Un compilado por chip, con el nombre que devuelve esptool. Todos se graban en 0x0. */
export const firmwares = [
  { chip: "ESP32-H2", id: 16, target: "esp32h2", file: "kubi-esp32h2.bin" },
  { chip: "ESP32-C6", id: 13, target: "esp32c6", file: "kubi-esp32c6.bin" },
].map((item) => ({ ...item, url: kubiAsset(`firmware/${item.file}`) }));

/** Errores con un mensaje ya redactado para quien usa la guía. */
export class FlashError extends Error {}

export type FlashImage = { name: string; data: Uint8Array; address: number };

export async function bundledImage(chip: string): Promise<FlashImage> {
  const firmware = firmwares.find((item) => item.chip === chip)!;
  const response = await fetch(firmware.url).catch(() => undefined);
  const data = response?.ok ? new Uint8Array(await response.arrayBuffer()) : undefined;
  // 0xE9 es el primer byte de toda imagen de ESP32. Descarta una página de error servida en su lugar.
  if (data?.[0] !== 0xe9) throw new FlashError("No se pudo descargar el programa. Revisa tu conexión y vuelve a intentarlo.");
  return { name: firmware.file, data, address: 0 };
}

/** Reconoce los dos .bin útiles que exporta Arduino IDE y deduce su dirección. */
export async function localImage(file: File, chip: string): Promise<FlashImage> {
  const data = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(data.buffer);
  const merged = data.length > 0x10000 && view.getUint16(0x8000, true) === 0x50aa;
  const app = data.length > 36 && view.getUint32(32, true) === 0xabcd5432;
  if (data[0] !== 0xe9 || !(merged || app)) {
    throw new FlashError("Ese archivo no es un programa completo. Elige el .ino.bin o el .ino.merged.bin que exporta Arduino IDE.");
  }
  const target = firmwares.find((item) => item.chip === chip)!;
  if (view.getUint16(12, true) !== target.id) {
    throw new FlashError(`Ese archivo se compiló para otro chip. La placa conectada es ${chip}. No se escribió nada.`);
  }
  return { name: file.name, data, address: merged ? 0 : 0x10000 };
}
