import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, MoveThumb } from '../components/kit';
import { rows } from '../components/Preview';
import { fmt } from '../components/ui';
import { levelOk } from '../engine/fitness';
import { HIIT, PILATES } from '../engine/library/fitness';
import { disciplineOf, isPracticeType, PRACTICE_THUMB } from '../engine/practice';
import type { Session } from '../engine/types';
import { yogaPool, type YogaConfig } from '../engine/yoga';
import { fill, useLang, useT } from '../i18n';
import { pickRow } from '../i18n/labels';
import { PRACTICE_LABEL } from '../i18n/practice';
import { variantLabel } from '../i18n/variant';
import { useStore, type AppState } from '../store/store';
import { secondSelector } from './Practice';
import { yogaPoolOf } from './PracticeSheets';
import { currentType } from './practiceSession';

const INSTR = { full: 'instrFull', default: 'instrStd', defaultSilence: 'instrLess', least: 'instrLeast' } as const;

/** How many moves the generator could choose from, for the "we picked n out of m" page. */
function poolOf(s: AppState, session: Session) {
  const { dislikes } = s;
  if (session.discipline === 'yoga') {
    return isPracticeType(session.variant) ? yogaPoolOf(s, session.variant).length : yogaPool({ style: s.yoga.style, level: s.yoga.level, dislikes }).length;
  }
  if (session.discipline === 'hiit') return HIIT.filter((m) => levelOk(m, s.hiit) && !dislikes.includes(m.id)).length;
  if (session.discipline === 'pilates') return PILATES.filter((m) => levelOk(m, s.pilates) && !dislikes.includes(m.id)).length;
  return 0;
}

/**
 * "Your practice": a two-page summary shown between the Start tap and the player.
 * Page 1 lists the settings the session was built with, page 2 shows how the moves were picked and the sequence.
 */
export function PracticeIntro({ session, onBack, onStart }: { session: Session; onBack: () => void; onStart: () => void }) {
  const t = useT();
  const lang = useLang();
  const state = useStore((s) => s);
  const [page, setPage] = useState(0);
  const pager = useRef<HTMLDivElement>(null);

  const fromHome = isPracticeType(session.variant) && session.variant === currentType(state);
  const moves = new Set(session.segments.map((s) => s.moveId).filter(Boolean)).size;
  const minutes = Math.round(session.totalSeconds / 60);
  const pool = useMemo(() => poolOf(state, session), [state, session]);
  const list = useMemo(() => rows(session.segments), [session]);
  const cat = isPracticeType(session.variant) ? disciplineOf(session.variant) : session.discipline;
  const title = isPracticeType(session.variant) ? pickRow(PRACTICE_LABEL[session.variant].name, lang) : variantLabel(session.discipline, session.variant, lang);

  // the settings rows, as on the practice settings sheet
  const info: [string, string][] = [[t('practiceType'), title], [t('duration'), fill(t('nMinutes'), { n: minutes })]];
  if (fromHome) {
    const second = secondSelector(state, t, lang);
    info.push([second.label, second.value]);
  }
  info.push([t('music'), t(`g_${state.audio.genre}`)]);
  if (cat === 'yoga' && session.discipline === 'yoga') {
    // level and pace as generated: some practices clamp them (e.g. postnatal, chair, somatic)
    const yc = (session.config ?? {}) as Partial<Pick<YogaConfig, 'level' | 'pace'>>;
    info.push([t('explanation'), t(INSTR[state.yoga.instruction])], [t('level'), t(`level${yc.level ?? state.yoga.level}`)], [t('pace'), t(`pace${yc.pace ?? state.yoga.pace}`)]);
  } else if (session.discipline === 'pilates') {
    info.push([t('explanation'), t(INSTR[state.pilates.instruction])], [t('level'), t(`level${state.pilates.level}`)]);
  } else if (session.discipline === 'hiit') {
    info.push([t('explanation'), t(INSTR[state.hiit.instruction])]);
    const r = state.hiit.regions;
    if (r) info.push([t('upperBody'), fill(t('levelN'), { n: r.upper + 1 })], [t('lowerBody'), fill(t('levelN'), { n: r.lower + 1 })], [t('coreBody'), fill(t('levelN'), { n: r.core + 1 })]);
    else info.push([t('level'), t(`level${state.hiit.level}`)]);
    info.push([t('intervals'), `${state.hiit.workSec} ${t('seconds')}`], [t('rest'), `${state.hiit.restSec} ${t('seconds')}`]);
  }
  if (!session.audioOnly && session.discipline !== 'meditation') info.push([t('figureModel'), t(state.figure === 'male' ? 'male' : 'female')]);

  const go = (p: number) => pager.current?.scrollTo({ left: p * pager.current.clientWidth, behavior: 'smooth' });

  return (
    <div className="intro">
      <header className="intro-head">
        <button className="icon-btn" onClick={onBack} aria-label={t('close')}><Icon name="left" /></button>
        <div className="intro-mark" aria-hidden>
          {isPracticeType(session.variant) ? <MoveThumb moveId={PRACTICE_THUMB[session.variant]} className="intro-thumb" /> : <img src="./icon.svg" alt="" width={56} height={56} />}
        </div>
        <h1>{t('yourPractice')}</h1>
        <p>{moves > 0 && `${fill(t(session.discipline === 'yoga' ? 'nPoses' : 'nExercises'), { n: moves })} · `}{fill(t('nMinutes'), { n: minutes })}</p>
      </header>

      <div className="intro-pager" ref={pager} onScroll={(e) => setPage(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        <section className="intro-page">
          <dl className="intro-table">
            {info.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </section>
        <section className="intro-page">
          {pool > 0 && (
            <>
              <div className="eyebrow center">{t('doneForYou')}</div>
              <p className="intro-picked">{fill(t('pickedFrom'), { n: moves, m: Math.max(pool, moves) })}</p>
              <Particles total={Math.max(pool, moves)} picked={moves} />
            </>
          )}
          <ol className="seq intro-seq">
            {list.map((r, i) => (
              <li key={i} className={`k-${r.kind} ${r.flow ? 'flow' : ''}`}>
                <span>{r.flow ? '〰 ' : ''}{r.title}</span>
                <span className="dur">{fmt(r.duration)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <footer className="intro-foot">
        <button className="cta" onClick={onStart}>{t('startPractice')}</button>
        <div className="dots" role="tablist">
          {[0, 1].map((i) => (
            <button key={i} role="tab" aria-selected={page === i} aria-label={`${i + 1}/2`} className={page === i ? 'on' : ''} onClick={() => go(i)} />
          ))}
        </div>
      </footer>
    </div>
  );
}

/** A cloud of dots: the whole library drifts, then everything not picked fades out and the picked ones light up. */
function Particles({ total, picked }: { total: number; picked: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    // each library move becomes a handful of dots so small catalogs still read as a cloud
    const per = Math.max(1, Math.round(900 / Math.max(1, total)));
    const pts = Array.from({ length: total * per }, (_, i) => {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random());
      return { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: (Math.random() - 0.5) * 0.002, vy: (Math.random() - 0.5) * 0.002, keep: Math.floor(i / per) < picked && i % per === 0, s: 0.8 + Math.random() * 1.4 };
    });
    const accent = getComputedStyle(c).getPropertyValue('--accent').trim() || '#4aa3ff';
    const t0 = performance.now();
    let raf = 0;
    const draw = () => {
      const dpr = devicePixelRatio || 1;
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (c.width !== Math.round(w * dpr)) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      const ctx = c.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const k = Math.min(1, Math.max(0, (performance.now() - t0 - 900) / 1800));
      const ease = k * k * (3 - 2 * k);
      for (const p of pts) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x * p.x + p.y * p.y > 1) {
          p.vx *= -1;
          p.vy *= -1;
        }
        const alpha = p.keep ? 0.55 + 0.45 * ease : 0.55 * (1 - ease);
        if (alpha <= 0.01) continue;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.keep && ease > 0 ? accent : '#cfd3da';
        const sz = p.keep ? p.s + 2 * ease : p.s;
        ctx.beginPath();
        ctx.arc(w / 2 + p.x * w * 0.36, h / 2 + p.y * h * 0.44, sz, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [total, picked]);
  return <canvas ref={ref} className="particles" aria-hidden />;
}
