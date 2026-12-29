import type { Transport } from "esptool-js";

export type Port = ConstructorParameters<typeof Transport>[0];
export const BAUD = 115200;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Lectura y escritura del Monitor Serie. esptool usa el mismo puerto cuando el monitor está cerrado. */
export class SerialMonitor {
  private reader?: ReadableStreamDefaultReader<Uint8Array>;
  private reading?: Promise<void>;
  private closing = false;

  private constructor(readonly port: Port, private onText: (text: string) => void, private onLost: () => void) {}

  /** Tras una carga, la placa puede tardar en volver a aparecer por USB: `attempts` cubre esa espera. */
  static async open(port: Port, onText: (text: string) => void, onLost: () => void, attempts = 1) {
    for (let attempt = 1; ; attempt++) {
      try {
        await port.open({ baudRate: BAUD });
        break;
      } catch (error) {
        if (attempt >= attempts) throw error;
        await wait(500);
      }
    }
    const monitor = new SerialMonitor(port, onText, onLost);
    monitor.reading = monitor.read();
    return monitor;
  }

  private async read() {
    const decoder = new TextDecoder();
    // Un error recuperable, como un byte dañado, entrega un flujo nuevo. Al desconectar, `readable` queda en null.
    while (!this.closing && this.port.readable) {
      const reader = this.port.readable.getReader();
      this.reader = reader;
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          this.onText(decoder.decode(value, { stream: true }));
        }
        break;
      } catch {
        // El ciclo decide si queda un flujo que leer.
      } finally {
        reader.releaseLock();
      }
    }
    if (!this.closing) {
      this.closing = true;
      await this.port.close().catch(() => undefined);
      this.onLost();
    }
  }

  async send(line: string) {
    const writer = this.port.writable?.getWriter();
    if (!writer) throw new Error("El puerto no acepta datos.");
    try {
      await writer.write(new TextEncoder().encode(`${line}\n`));
    } finally {
      writer.releaseLock();
    }
  }

  /** RTS controla EN y DTR controla BOOT: reinicia sin entrar en modo de carga. */
  async reset() {
    await this.port.setSignals({ dataTerminalReady: false, requestToSend: true });
    await wait(100);
    await this.port.setSignals({ dataTerminalReady: false, requestToSend: false });
  }

  async close() {
    if (this.closing) return;
    this.closing = true;
    await this.reader?.cancel().catch(() => undefined);
    await this.reading;
    await this.port.close().catch(() => undefined);
  }
}
