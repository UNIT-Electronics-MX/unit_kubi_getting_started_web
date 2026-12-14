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
      return Array.isArray(saved) ? saved : [];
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
            {part.file && !parts[index - 1]?.file && <h2>Impresión 3D</h2>}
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
        {part.file && <a className={s.download} href={kubiAsset(`impresion/${part.file}`)} download>↓ {part.file}</a>}
      </div>
      <div className={s.usedIn}>
        <span>Se usa en</span>
        {part.steps.map((n) => <a key={n} href={`#kubi/armado/${n}`}>Paso {n}</a>)}
      </div>
      {part.file && <>
        <p className={s.role}>Usa soportes donde sea necesario. Limpia los bordes y comprueba el ajuste antes de unir las piezas.</p>
        <div className={layout.gallery} data-wide>
          <ExpandableImage src={kubiAsset("Orientation.png")} title="Orientación de impresión" />
          <ExpandableImage src={kubiAsset("kubi-exploded.png")} title="Vista explotada de Kubi Basic" />
          <ExpandableImage src={kubiAsset("kubi-dimensions.png")} title="Diagrama dimensional de Kubi" />
        </div>
      </>}
      <details>
        <summary>Herramientas necesarias</summary>
        <p>Impresora 3D con PLA, cautín, destornillador Phillips de precisión y cable USB-C de datos.</p>
      </details>
    </div>
  );
}
