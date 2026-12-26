import type { ReactNode } from "react";
import { StepHeader } from "./StepHeader";
import s from "./Shell.module.css";

export type LessonStep = { title: string; intro?: ReactNode; body: ReactNode };
type Link = { href: string; label: string };

/** Etapa sin visor 3D, recorrida paso a paso en una sola tarjeta. */
export function LessonCard({ stage, base, steps, current, back, next }: {
  stage: string;
  /** Ruta de la etapa; cada paso vive en `${base}/${n}`. */
  base: string;
  steps: LessonStep[];
  current: number;
  /** Salida del primer paso y llegada del último. */
  back: Link;
  next: Link;
}) {
  const step = steps[current - 1]!;
  const link = (n: number) => `${base}/${n}`;
  const previous = current > 1 ? { href: link(current - 1), label: "← Atrás" } : back;
  const following = steps[current];

  return (
    <main className={s.docs}>
      <article className={`${s.article} ${s.lesson}`} aria-labelledby="lesson-title">
        <header className={s.lessonCardHead}>
          <StepHeader stage={stage} current={current}
            steps={steps.map(({ title }, index) => ({ title, href: link(index + 1), done: index + 1 < current }))} />
        </header>
        <div className={s.lessonCardBody}>
          {step.intro && <p className={s.lessonIntro}>{step.intro}</p>}
          {step.body}
        </div>
        <nav className={s.lessonCardFoot} aria-label={`Navegación de ${stage}`}>
          <a className={s.btnGhost} href={previous.href}>{previous.label}</a>
          {following
            ? <a className={s.btnPrimary} href={link(current + 1)} aria-label={`Siguiente: ${following.title}`}>
                <span>Siguiente<span className={s.nextTitle}>: {following.title}</span>&nbsp;→</span>
              </a>
            : <a className={s.btnPrimary} href={next.href}>{next.label}</a>}
        </nav>
      </article>
    </main>
  );
}
