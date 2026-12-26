import { useEffect, useRef } from "react";
import s from "./Inventory.module.css";

export type InventoryItem = { id: string; label: string; quantity: number; group: string; href: string };

/** Columna de piezas con casillas. Va dentro de `layout` con `data-inventory`; se oculta en pantallas angostas. */
export function Inventory({ items, active, has, onToggle }: {
  /** Ordenadas por grupo: se escribe un título cada vez que cambia `group`. */
  items: InventoryItem[];
  /** Piezas del paso actual. */
  active: string[];
  has: (id: string) => boolean;
  onToggle: (id: string) => void;
}) {
  const ready = items.filter(({ id }) => has(id)).length;
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }, [active[0]]);
  return (
    <aside className={s.list} aria-label="Inventario">
      <div className={s.listHead}>
        <strong>Inventario · {ready}/{items.length}</strong>
        <span className={s.meter}><span style={{ width: `${ready / items.length * 100}%` }} /></span>
      </div>
      <div ref={list} className={s.items}>
        {items.map(({ id, label, quantity, group, href }, index) => (
          <div key={id}>
            {group !== items[index - 1]?.group && <h2>{group}</h2>}
            <div className={s.row} data-active={active.includes(id) || undefined}>
              <input type="checkbox" checked={has(id)} aria-label={`Tengo · ${label}`} onChange={() => onToggle(id)} />
              <a href={href} aria-current={active.includes(id) ? "true" : undefined}>{label}<span>×{quantity}</span></a>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
