import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, MoveThumb } from '../components/kit';
import { rows } from '../components/Preview';
import { fmt } from '../components/ui';
import { levelOk } from '../engine/fitness';
import { HIIT, PILATES } from '../engine/library/fitness';
import { disciplineOf, isPracticeType, practiceOfEntry, PRACTICE_THUMB } from '../engine/practice';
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
import { presetState, snapMinutes, type PresetSnap } from '../store/presets';
import { useSettingsRows } from './Presets';

const INSTR = { full: 'instrFullExpl', default: 'instrLess', defaultSilence: 'instrLess', least: 'instrFew' } as const;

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

  // a practice started from a preset or the history was built from its own settings, not the home ones
  const snap = session.snap as PresetSnap | undefined;
  const cfg = snap ?? state;
  const type = isPracticeType(session.variant) ? session.variant : null;
  const merged: AppState = { ...(type && snap ? presetState(state, { type, snap }, minutes) : state), ...(session.audio ? { audio: { ...state.audio, ...(snap?.audio ?? {}), ...session.audio } } : {}) };
  const yc = (session.config ?? {}) as Partial<Pick<YogaConfig, 'level' | 'pace'>>;
  // Down Dog's first page: the settings in the sheet's order, with what changed since the last practice lit up
  const rowsNow = useSettingsRows(type ?? 'vinyasa', merged, { minutes, model: !session.audioOnly, level: session.discipline === 'yoga' ? yc.level : undefined });
  const last = state.history.find((h) => h.snap && h.id !== session.id);
  const lastType = last ? practiceOfEntry(last.discipline, last.variant) : type ?? 'vinyasa';
  const lastPreset = last?.snap ? { type: lastType, snap: last.snap } : null;
  const rowsLast = useSettingsRows(lastType, lastPreset ? presetState(state, lastPreset, snapMinutes(lastPreset)) : merged, { minutes: lastPreset ? snapMinutes(lastPreset) : minutes, model: true });
  const changed = new Set(lastPreset ? rowsNow.filter(([k, v]) => !rowsLast.some(([k2, v2]) => k2 === k && v2 === v)).map(([k]) => k) : []);

  // older sessions (downloads, practices outside the catalog): the plain summary
  const info: [string, string][] = [[t('practiceType'), title], [t('duration'), fill(t('nMinutes'), { n: minutes })]];
  if (fromHome) {
    const second = secondSelector(state, t, lang);
    info.push([second.label, second.value]);
  }
  info.push([t('music'), t(`g_${session.audio?.genre ?? state.audio.genre}`)]);
  if (cat === 'yoga' && session.discipline === 'yoga') {
    info.push([t('explanation'), t(cfg.yoga.instruction === 'full' ? 'instrComplete' : 'instrDirect')], [t('level'), t(`level${yc.level ?? cfg.yoga.level}`)], [t('pace'), t(`pace${yc.pace ?? cfg.yoga.pace}`)]);
  } else if (session.discipline === 'pilates') {
    info.push([t('explanation'), t(cfg.pilates.instruction === 'full' ? 'instrComplete' : 'instrDirect')], [t('level'), t(`level${cfg.pilates.level}`)]);
  } else if (session.discipline === 'hiit') {
    info.push([t('explanation'), t(INSTR[cfg.hiit.instruction])]);
    const r = cfg.hiit.regions;
    if (r) info.push([t('upperBody'), fill(t('levelN'), { n: r.upper })], [t('lowerBody'), fill(t('levelN'), { n: r.lower })], [t('coreBody'), fill(t('levelN'), { n: r.core })]);
    else info.push([t('level'), t(`level${cfg.hiit.level}`)]);
    info.push([t('intervals'), `${cfg.hiit.workSec} ${t('seconds')}`], [t('rest'), `${cfg.hiit.restSec} ${t('seconds')}`]);
  }
  if (!session.audioOnly && session.discipline !== 'meditation') info.push([t('figureModel'), t(state.figure === 'male' ? 'male' : 'female')]);
  const table = type ? rowsNow : info;

  const go = (p: number) => pager.current?.scrollTo({ left: p * pager.current.clientWidth, behavior: 'smooth' });

  return (
    <div className="intro">
      <header className="intro-head">
        <button className="icon-btn" onClick={onBack} aria-label={t('close')}><Icon name="left" /></button>
        <div className="intro-mark" aria-hidden>
          {isPracticeType(session.variant) ? <MoveThumb moveId={PRACTICE_THUMB[session.variant]} className="intro-thumb" /> : <img src="./icon.svg" alt="" width={56} height={56} />}
        </div>
        {page === 0 && type ? (
          <>
            <h1>{t('settings')}</h1>
            <p>{changed.size > 0 ? (changed.size === 1 ? t('oneChanged') : fill(t('nChanged'), { n: changed.size })) : '\u00a0'}</p>
          </>
        ) : (
          <>
            <h1>{t('yourPractice')}</h1>
            <p>{moves > 0 && `${fill(t(session.discipline === 'yoga' ? 'nPoses' : 'nExercises'), { n: moves })} · `}{fill(t('nMinutes'), { n: minutes })}</p>
          </>
        )}
      </header>

      <div className="intro-pager" ref={pager} onScroll={(e) => setPage(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        <section className="intro-page">
          <dl className="intro-table">
            {table.map(([k, v]) => (
              <div key={k} className={changed.has(k) ? 'changed' : undefined}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
          {type && pool > 0 && <p className="intro-fresh">{fill(t(session.discipline === 'yoga' ? 'freshPoses' : 'freshExercises'), { m: Math.max(pool, moves) })}</p>}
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
