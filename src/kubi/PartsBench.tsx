import { useEffect, useState } from "react";
import s from "./PartsBench.module.css";

export type BenchPart = {
  name: string;
  quantity: string;
  role: string;
  image?: string;
  specs?: [label: string, value: string][];
  steps?: number[];
  download?: { href: string; file: string };
};

const pad = (n: number) => String(n).padStart(2, "0");

function useChecklist(key: string) {
  const [owned, setOwned] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(key) ?? "[]"); } catch { return []; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(owned)); } catch { /* almacenamiento no disponible */ }
  }, [key, owned]);
  const toggle = (name: string) => setOwned((list) => list.includes(name) ? list.filter((n) => n !== name) : [...list, name]);
  return [owned, toggle] as const;
}

/** Banco de trabajo: la pieza seleccionada con su ficha y la lista para inspeccionar y marcar las demás. */
export function PartsBench({ id, label, parts }: { id: string; label: string; parts: BenchPart[] }) {
  const [selected, setSelected] = useState(0);
  const [owned, toggle] = useChecklist(`kubi-piezas-${id}`);
  const part = parts[selected]!;
  const has = owned.includes(part.name);
  const ready = parts.filter(({ name }) => owned.includes(name)).length;
  const move = (step: number) => setSelected((selected + step + parts.length) % parts.length);

  return (
    <section className={s.bench} aria-label={label}>
      <div className={s.stage}>
        <div className={s.photo}>
          <span className={s.counter}>{pad(selected + 1)} / {pad(parts.length)}</span>
          {part.image
            ? <img key={part.image} src={part.image} alt={part.name} />
            : <span className={s.placeholder}>Sin imagen</span>}
          <div className={s.arrows}>
            <button type="button" aria-label="Pieza anterior" onClick={() => move(-1)}><span data-directional>←</span></button>
            <button type="button" aria-label="Pieza siguiente" onClick={() => move(1)}><span data-directional>→</span></button>
          </div>
        </div>

        <div className={s.detail} aria-live="polite">
          <span className={s.label}>Banco de trabajo</span>
          <h3>{part.name}</h3>
          <p className={s.role}>{part.role}</p>

          <dl className={s.specs}>
            <div><dt>Cantidad</dt><dd>× {part.quantity}</dd></div>
            {part.specs?.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}
          </dl>

          {part.steps && (
            <div className={s.usedIn}>
              <span>Se usa en</span>
              {part.steps.map((n) => <a key={n} href={`#kubi/armado/${n}`}>Paso {n}</a>)}
            </div>
          )}

          <div className={s.detailActions}>
            <button type="button" className={s.check} aria-pressed={has} onClick={() => toggle(part.name)}>
              <span className={s.box} aria-hidden="true">{has ? "✓" : ""}</span>
              {has ? "Ya la tengo" : "Marcar como lista"}
            </button>
            {part.download && (
              <a className={s.download} href={part.download.href} download>↓ {part.download.file}</a>
            )}
          </div>
        </div>
      </div>

      <div className={s.list}>
        <div className={s.listHead}>
          <span>{ready} de {parts.length} listas</span>
          <span className={s.meter} aria-hidden="true"><span style={{ inlineSize: `${(ready / parts.length) * 100}%` }} /></span>
        </div>
        <ul>
          {parts.map((item, index) => (
            <li key={item.name} data-owned={owned.includes(item.name) || undefined}>
              <button type="button" aria-pressed={index === selected} onClick={() => setSelected(index)}>
                <span className={s.thumb}>{item.image && <img loading="lazy" src={item.image} alt="" />}</span>
                <span className={s.name}>{item.name}</span>
                <span className={s.count}>
                  {owned.includes(item.name) ? <span className={s.done} aria-label="lista">✓</span> : `×${item.quantity}`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
