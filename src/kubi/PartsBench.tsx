import { useEffect, useState } from "react";
import { kubiAsset, parts, type Part } from "./content";
import { Inventory as InventoryList } from "@/ui/Inventory";
import { ExpandableImage } from "@/ui/ExpandableImage";
import s from "./PartsBench.module.css";
import ui from "@/ui/Shell.module.css";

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

const inventoryItems = parts.map((part) => ({
  id: part.id, label: part.label, quantity: part.quantity, href: partLink(part),
  group: part.file ? "Carcasa y soportes" : "Electrónica y tornillos",
}));
const partById = (id: string) => parts.find((part) => part.id === id)!;

export function PartsBench({ inventory, active }: { inventory: Inventory; active: Part[] }) {
  return (
    <InventoryList items={inventoryItems} active={active.map(({ id }) => id)}
      has={(id) => inventory.has(partById(id))} onToggle={(id) => inventory.toggle(partById(id))} />
  );
}

const tools = "Cautín, destornillador Phillips de precisión y cable USB-C de datos.";

export function KitOverview() {
  return (
    <>
      <h2 className={ui.sectionLabel}>Antes de empezar</h2>
      <p className={ui.lessonIntro}>El kit incluye la <strong>UNIT Pulsar ESP32-H2</strong>. La carcasa y los soportes ya vienen impresos. No necesitas impresora 3D.</p>
      <h2 className={ui.sectionLabel}>Herramientas</h2>
      <p className={ui.lessonIntro}>{tools}</p>
      <h2 className={ui.sectionLabel}>Cómo usar el taller</h2>
      <ol className={ui.actionList}>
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
        <div className={ui.gallery} data-wide>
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
