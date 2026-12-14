import { useEffect, useRef, useState } from "react";
import { kubiAsset, parts, type Part } from "./content";
import { ExpandableImage } from "@/ui/ExpandableImage";
import s from "./PartsBench.module.css";
import layout from "./Kubi.module.css";

export const partLink = (part: Part) => `#kubi/componentes/${part.id}`;

function useChecklist(group: string) {
  const key = `kubi-piezas-${group}`;
  const [owned, setOwned] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
      if (!Array.isArray(saved)) return [];
      // Conserva la marca de la Pulsar al actualizar el nombre del kit.
      return saved.map(name => name === "UNIT Pulsar ESP32-H2 o ESP32-C6" ? "UNIT Pulsar ESP32-H2" : name);
    } catch { return []; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(owned)); } catch { /* almacenamiento no disponible */ }
  }, [key, owned]);
  return {
    has: (name: string) => owned.includes(name),
    toggle: (name: string) => setOwned((list) => list.includes(name) ? list.filter((n) => n !== name) : [...list, name]),
  };
}

export function useInventory() {
  const electronics = useChecklist("electronica");
  const prints = useChecklist("impresion");
  const group = (part: Part) => part.file ? prints : electronics;
  return {
    has: (part: Part) => group(part).has(part.name),
    toggle: (part: Part) => group(part).toggle(part.name),
  };
}

type Inventory = ReturnType<typeof useInventory>;

export function PartsBench({ inventory, active }: { inventory: Inventory; active: Part[] }) {
  const ready = parts.filter(inventory.has).length;
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }, [active[0]]);
  return (
    <aside className={s.list} aria-label="Inventario">
      <div className={s.listHead}>
        <strong>Inventario · {ready}/{parts.length}</strong>
        <span className={s.meter}><span style={{ width: `${ready / parts.length * 100}%` }} /></span>
      </div>
      <div ref={list} className={s.items}>
        {parts.map((part, index) => (
          <div key={part.id}>
            {index === 0 && <h2>Electrónica y tornillos</h2>}
            {part.file && !parts[index - 1]?.file && <h2>Carcasa y soportes</h2>}
            <div className={s.row} data-active={active.includes(part) || undefined}>
              <input type="checkbox" checked={inventory.has(part)} aria-label={`Tengo · ${part.label}`}
                onChange={() => inventory.toggle(part)} />
              <a href={partLink(part)} aria-current={active.includes(part) ? "true" : undefined}>
                {part.label}<span>×{part.quantity}</span>
              </a>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}

const tools = "Cautín, destornillador Phillips de precisión y cable USB-C de datos.";

export function KitOverview() {
  return (
    <>
      <h2 className={layout.sectionLabel}>Antes de empezar</h2>
      <p className={layout.lessonIntro}>El kit incluye la <strong>UNIT Pulsar ESP32-H2</strong>. La carcasa y los soportes ya vienen impresos. No necesitas impresora 3D.</p>
      <h2 className={layout.sectionLabel}>Herramientas</h2>
      <p className={layout.lessonIntro}>{tools}</p>
      <h2 className={layout.sectionLabel}>Cómo usar el taller</h2>
      <ol className={layout.actionList}>
        <li>Selecciona una pieza para verla en 3D y márcala cuando la tengas a mano.</li>
        <li>Si ya tienes todo listo, empieza el armado y sigue los pasos en el visor.</li>
      </ol>
    </>
  );
}

export function PartDetail({ part, inventory }: { part: Part; inventory: Inventory }) {
  const has = inventory.has(part);
  return (
    <div className={s.detail}>
      {part.image && <div className={s.photo}><img src={part.image} alt={part.label} /></div>}
      <p className={s.role}>{part.role}</p>
      <dl className={s.specs}>
        <div><dt>Cantidad</dt><dd>× {part.quantity}</dd></div>
        {part.specs.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}
      </dl>
      <div className={s.detailActions}>
        <button type="button" className={s.check} aria-pressed={has} onClick={() => inventory.toggle(part)}>
          <span className={s.box} aria-hidden="true">{has ? "✓" : ""}</span>
          {has ? "Lista" : "Marcar como lista"}
        </button>
      </div>
      <div className={s.usedIn}>
        <span>Se usa en</span>
        {part.steps.map((n) => <a key={n} href={`#kubi/armado/${n}`}>Paso {n}</a>)}
      </div>
      {part.file && <details>
        <summary>Impresión 3D opcional · STL</summary>
        <p>El kit ya incluye esta pieza. Para imprimir un repuesto, usa PLA con 10 % de relleno y soportes donde sea necesario. Limpia los bordes y comprueba el ajuste.</p>
        <a className={s.download} href={kubiAsset(`impresion/${part.file}`)} download>↓ {part.file}</a>
        <div className={layout.gallery} data-wide>
          <ExpandableImage src={kubiAsset("Orientation.png")} title="Orientación de impresión" />
          <ExpandableImage src={kubiAsset("kubi-exploded.png")} title="Vista explotada de Kubi Basic" />
          <ExpandableImage src={kubiAsset("kubi-dimensions.png")} title="Diagrama dimensional de Kubi" />
        </div>
      </details>}
      <details>
        <summary>Herramientas necesarias</summary>
        <p>{tools}</p>
      </details>
    </div>
  );
}
