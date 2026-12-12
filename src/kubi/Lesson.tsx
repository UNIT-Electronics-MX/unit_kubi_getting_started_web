import type { ReactNode } from "react";
import s from "./Kubi.module.css";

export type LessonStep = { title: string; intro?: ReactNode; body: ReactNode };
type Link = { href: string; label: string };

const pad = (n: number) => String(n).padStart(2, "0");

/** Una etapa de la guía recorrida paso a paso, con el mismo formato que el armado. */
export function Lesson({ stage, base, steps, current, back, next }: {
  stage: string;
  base: string;
  steps: LessonStep[];
  current: number;
  back: Link;
  next: Link;
}) {
  const step = steps[current - 1]!;
  const link = (n: number) => `${base}/${n}`;
  const previous = current > 1 ? { href: link(current - 1), label: "← Atrás" } : back;
  const following = current < steps.length
    ? { href: link(current + 1), label: `Siguiente: ${steps[current]!.title} →` }
    : next;

  return (
    <main className={s.docs}>
      <article className={`${s.article} ${s.lesson}`} aria-labelledby="lesson-title">
        <header className={s.lessonCardHead}>
          <div className={s.stepHeading}>
            <span className={s.stepBadge} aria-hidden="true">{pad(current)}</span>
            <div>
              <label className={s.stepPicker}>
                <span aria-hidden="true">{stage} · Paso {current} de {steps.length}</span>
                <span className="visually-hidden">Ir a un paso de {stage}</span>
                <select value={current} onChange={(event) => { window.location.hash = link(Number(event.target.value)); }}>
                  {steps.map(({ title }, index) => <option key={title} value={index + 1}>{index + 1}. {title}</option>)}
                </select>
              </label>
              <h1 className={s.lessonTitle} id="lesson-title" tabIndex={-1}>{step.title}</h1>
            </div>
          </div>
          <ol className={s.progress} aria-label={`Progreso de ${stage}`}>
            {steps.map(({ title }, index) => {
              const n = index + 1;
              return (
                <li key={title} data-state={n < current ? "done" : n === current ? "current" : undefined}>
                  <a href={link(n)} aria-label={`Paso ${n}: ${title}`} aria-current={n === current ? "step" : undefined} />
                </li>
              );
            })}
          </ol>
        </header>
        <div className={s.lessonCardBody}>
          {step.intro && <p className={s.lessonIntro}>{step.intro}</p>}
          {step.body}
        </div>
        <nav className={s.lessonCardFoot} aria-label={`Navegación de ${stage}`}>
          <a className={s.btnGhost} href={previous.href}>{previous.label}</a>
          <a className={s.btnPrimary} href={following.href}>{following.label}</a>
        </nav>
      </article>
    </main>
  );
}
