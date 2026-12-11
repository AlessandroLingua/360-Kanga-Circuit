import { EQUIP_LABEL } from './PracticeSettings';
import { useEffect, useMemo, useState } from 'react';
import { listTeachers, type Teacher } from '../audio/voice';
import { Dial, Icon, MoveThumb, Sheet } from '../components/kit';
import { disciplineOf, PRACTICE_THUMB, yogaModeOf, type PracticeType } from '../engine/practice';
import { newSeed } from '../engine/rng';
import type { Session } from '../engine/types';
import { fill, useLang, useT } from '../i18n';
import { pickRow } from '../i18n/labels';
import { PRACTICE_LABEL } from '../i18n/practice';
import type { StrKey } from '../i18n/strings';
import { presetMinutes, presetState, recommendedPreset, RECOMMENDED, samePreset, practiceName, snapshot, suggestedFromHistory, withPreset, type Preset } from '../store/presets';
import { getState, setState, useStore, type AppState } from '../store/store';
import { secondSelector } from './Practice';
import { buildPractice, currentType, rangeOf } from './practiceSession';

const newId = () => `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** Down Dog's Presets tab: saved presets, Kanga's recommendations and the latest practices' settings. */
export function Presets({ onStart }: { onStart: (s: Session) => void }) {
  const t = useT();
  const lang = useLang();
  const state = useStore((s) => s);
  const [open, setOpen] = useState<Preset | null>(null);
  const [how, setHow] = useState(false);
  const saved = state.presets ?? [];
  const hiit = disciplineOf(state.practice.type) === 'hiit';
  const recommended = useMemo(() => RECOMMENDED.map((r) => recommendedPreset(r, state, lang)), [state, lang]);
  // Down Dog names each suggestion after what the practice is like, not after its type
  const suggested = useMemo(() => suggestedFromHistory(state.history).map((p) => ({ ...p, name: practiceName(p.type, p.snap, lang) })), [state.history, lang]);
  const savedTwin = (p: Preset) => saved.find((x) => x.id === p.id || samePreset(x, p));
  const toggle = (p: Preset) => {
    const twin = savedTwin(p);
    setState((s) => ({ presets: twin ? (s.presets ?? []).filter((x) => x.id !== twin.id) : withPreset(s.presets ?? [], { ...p, id: newId(), name: p.name || typeName(p), createdAt: Date.now() }) }));
  };
  const typeName = (p: Pick<Preset, 'type'>) => pickRow(PRACTICE_LABEL[p.type].name, lang);
  const dateSub = (iso: string, min: number) => `${new Date(iso).toLocaleDateString(lang, { day: 'numeric', month: 'short' })} · ${min} ${t('minutesShort')}`;
  const create = () => {
    const s = getState();
    const p: Preset = { id: newId(), name: typeName({ type: currentType(s) }), type: currentType(s), snap: snapshot(s), createdAt: Date.now() };
    setState((st) => ({ presets: withPreset(st.presets ?? [], p) }));
    setOpen(p);
  };

  const card = (p: Preset, sub: string) => (
    <div key={p.id} className="preset-card" role="button" tabIndex={0} onClick={() => setOpen(p)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setOpen(p))}>
      <MoveThumb moveId={PRACTICE_THUMB[p.type]} className="preset-thumb" />
      <button className="preset-mark" aria-label={t('savePresetA11y')} aria-pressed={!!savedTwin(p)} onClick={(e) => (e.stopPropagation(), toggle(p))}>
        <Icon name="bookmark" size={16} filled={!!savedTwin(p)} />
      </button>
      <div className="preset-text">
        <strong>{p.name || typeName(p)}</strong>
        <small>{sub}</small>
      </div>
    </div>
  );

  return (
    <div className="presets">
      <h1 className="presets-title">{t('presetsTitle')}</h1>
      <section>
        <h2>{t('savedPresets')}</h2>
        {saved.length ? (
          <div className="preset-row">{saved.map((p) => card(p, typeName(p)))}</div>
        ) : (
          <>
            <p className="presets-hint">{t('savedPresetsHint')}</p>
            <button className="pill presets-how" onClick={() => setHow(true)}>{t('learnMore')}</button>
          </>
        )}
      </section>
      {/* Down Dog's HIIT app has no recommended presets: only the yoga side shows them */}
      {!hiit && (
        <section>
          <h2>{t('recommendedPresets')}</h2>
          <div className="preset-row">{recommended.map((p) => card(p, typeName(p)))}</div>
        </section>
      )}
      {suggested.length > 0 && (
        <section>
          <h2>{t('suggestedPresets')}</h2>
          <div className="preset-row">{suggested.map((p) => card(p, dateSub(p.entry.date, p.entry.minutes)))}</div>
        </section>
      )}
      <button className="cta presets-create" onClick={create}>{t('createPreset')}</button>
      {saved.length > 0 && <button className="link presets-how-link" onClick={() => setHow(true)}>{t('presetsHow')}</button>}

      {open && <PresetDetail preset={open} onClose={() => setOpen(null)} onStart={onStart} />}
      {how && <HowPresets onClose={() => setHow(false)} />}
    </div>
  );
}

const PHASE: StrKey[] = ['stepNone', 'stepShort', 'stepDefault', 'stepExtended', 'stepSuper'];
const HOLD: StrKey[] = ['holdShortest', 'holdShort', 'stepDefault', 'holdLong', 'holdLongest'];
const PHASE_TO_STEP = { none: 0, standard: 2, extended: 3 } as const;

/** A preset opened: its length to pick, what it sets, start it or keep it. */
function PresetDetail({ preset, onClose, onStart }: { preset: Preset; onClose: () => void; onStart: (s: Session) => void }) {
  const t = useT();
  const lang = useLang();
  const presets = useStore((s) => s.presets ?? []);
  const [minutes, setMinutesLocal] = useState(() => presetMinutes(getState(), preset.type));
  const [renaming, setRenaming] = useState(false);
  const mine = presets.find((x) => x.id === preset.id) ?? presets.find((x) => samePreset(x, preset));
  const name = mine?.name || preset.name || pickRow(PRACTICE_LABEL[preset.type].name, lang);
  const [draft, setDraft] = useState(name);
  const [lo, hi] = rangeOf(preset.type);
  const merged = presetState(getState(), preset, minutes);
  const rows = useSettingsRows(preset.type, merged);

  const keep = () => setState((s) => ({ presets: withPreset(s.presets ?? [], { ...preset, id: newId(), name, createdAt: Date.now() }) }));
  const remove = () => mine && setState((s) => ({ presets: (s.presets ?? []).filter((x) => x.id !== mine.id) }));
  const rename = () => {
    const v = draft.trim();
    if (mine && v) setState((s) => ({ presets: (s.presets ?? []).map((x) => (x.id === mine.id ? { ...x, name: v } : x)) }));
    setRenaming(false);
  };
  const start = () => {
    const s = buildPractice(merged as AppState, newSeed());
    onStart({ ...s, audio: { teacherIdx: merged.audio.teacherIdx, genre: merged.audio.genre } });
    onClose();
  };

  return (
    <Sheet
      className="preset-detail"
      onClose={onClose}
      footer={
        <>
          <button className="cta" onClick={start}>{t('startPractice')}</button>
          {!mine && <button className="link" onClick={keep}>{t('saveAsPreset')}</button>}
        </>
      }
    >
      <div className="preset-detail-head">
        {renaming ? (
          <form onSubmit={(e) => (e.preventDefault(), rename())} className="preset-rename">
            <input autoFocus value={draft} aria-label={t('presetName')} onChange={(e) => setDraft(e.target.value)} onBlur={rename} maxLength={60} />
          </form>
        ) : (
          <h1>{name}</h1>
        )}
        {mine && !renaming && (
          <button className="icon-btn" aria-label={t('renamePreset')} onClick={() => (setDraft(name), setRenaming(true))}><Icon name="pencil" size={18} /></button>
        )}
        <button className="icon-btn" aria-label={t('savePresetA11y')} aria-pressed={!!mine} onClick={mine ? remove : keep}>
          <Icon name="bookmark" size={18} filled={!!mine} />
        </button>
      </div>
      <Dial value={minutes} min={lo} max={hi} onChange={setMinutesLocal} unit={t('minutes')} />
      <dl className="preset-rows">
        {rows.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
    </Sheet>
  );
}

/** What a preset (or a past practice) sets, in Down Dog's order. */
export interface RowOpts {
  /** Adds Down Dog's "Length" row. */
  minutes?: number;
  /** Adds the video model row (not for audio-only practices). */
  model?: boolean;
  /** Level actually generated, when the practice clamps it. */
  level?: number;
}

const HIIT_INSTR: Record<string, StrKey> = { least: 'instrFew', defaultSilence: 'instrLess', default: 'instrLess', full: 'instrFullExpl' };

/** What a preset, a past practice or the practice about to start sets, in Down Dog's order. */
export function useSettingsRows(type: PracticeType, merged: AppState, opts: RowOpts = {}): [string, string][] {
  const t = useT();
  const lang = useLang();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  useEffect(() => {
    listTeachers(lang).then(setTeachers);
  }, [lang]);
  const d = disciplineOf(type);
  const second = secondSelector({ ...merged, practice: { ...merged.practice, type } }, t, lang);
  const y = merged.yoga;
  const h = merged.hiit;
  const mat = d === 'yoga' && type !== 'nidra';
  const rows: [string, string][] = [[t('practiceType'), pickRow(PRACTICE_LABEL[type].name, lang)]];
  if (yogaModeOf(type) === 'prenatal') rows.push([t('trimester'), t(`tri${y.trimester ?? 1}` as StrKey)]);
  if (mat) rows.push([t('level'), t(`level${opts.level ?? y.level}` as StrKey)]);
  if (d === 'pilates') rows.push([t('level'), t(`level${opts.level ?? merged.pilates.level}` as StrKey)]);
  if (opts.minutes != null) rows.push([t('length'), fill(t('nMinutes'), { n: opts.minutes })]);
  rows.push([second.label, second.value]);
  // Down Dog's HIIT has no voice choice
  if (teachers.length && d !== 'hiit') rows.push([t('voice'), teachers[merged.audio.teacherIdx % teachers.length]?.label ?? '']);
  rows.push([t('music'), t(`g_${merged.audio.genre}` as StrKey)]);
  if (mat) rows.push([t('instructions'), t(y.instruction === 'full' ? 'instrComplete' : 'instrDirect')]);
  if (d === 'pilates') rows.push([t('instructions'), t(merged.pilates.instruction === 'full' ? 'instrComplete' : 'instrDirect')]);
  if (d === 'hiit') rows.push([t('instructions'), t(HIIT_INSTR[h.instruction] ?? 'instrStd')]);
  if (opts.model && d !== 'meditation' && type !== 'nidra') rows.push([t('figureModel'), t(merged.figure === 'male' ? 'male' : 'female')]);
  // Down Dog's guided breathing also shows the guidance and the breath hold
  if (type === 'breathwork') {
    const hold = merged.meditation.holdSeconds ?? 20;
    rows.push([t('guidanceProp'), t((['guidanceLess', 'guidanceLow', 'guidanceNormal', 'guidanceHigh', 'guidanceMost'] as StrKey[])[Math.max(0, Math.min(4, merged.meditation.guidance ?? 2))])]);
    rows.push([t('holdDur'), hold ? `${hold} ${t('seconds')}` : t('holdNone')]);
  }
  if (mat) {
    rows.push(
      [t('warmup'), t(PHASE[y.warmupStep ?? PHASE_TO_STEP[y.warmup]])],
      [t('cooldown'), t(PHASE[y.cooldownStep ?? PHASE_TO_STEP[y.cooldown]])],
      [t('holdYoga'), t(HOLD[y.holdStep ?? 2])],
      [t('speed'), y.pace === 3 ? t('stepDefault') : t(`pace${y.pace}` as StrKey)],
      [t('savasana'), y.savasanaMin ? fill(t('nMinutes'), { n: y.savasanaMin }) : t('stepNone')],
    );
  }
  // Down Dog's Pilates shows the same sliders (savasana two minutes by default)
  if (d === 'pilates' && type !== 'yogaPilates') {
    const p = merged.pilates;
    const sv = p.savasanaMin ?? 2;
    rows.push(
      [t('warmup'), t(PHASE[p.warmupStep ?? PHASE_TO_STEP[p.warmup]])],
      [t('cooldown'), t(PHASE[p.cooldownStep ?? PHASE_TO_STEP[p.cooldown]])],
      [t('holdYoga'), t(HOLD[p.holdStep ?? 2])],
      [t('speed'), p.pace === 3 ? t('stepDefault') : t(`pace${p.pace}` as StrKey)],
      [t('savasana'), sv ? fill(t('nMinutes'), { n: sv }) : t('stepNone')],
    );
  }
  if (d === 'hiit') {
    const r = h.regions;
    if (r) rows.push([t('upperBody'), fill(t('levelN'), { n: r.upper })], [t('lowerBody'), fill(t('levelN'), { n: r.lower })], [t('coreBody'), fill(t('levelN'), { n: r.core })]);
    else rows.push([t('level'), t(`level${h.level}` as StrKey)]);
    rows.push([t('equipment'), t(EQUIP_LABEL[h.equipment ?? 'none'])], [t('intervals'), `${h.workSec} ${t('seconds')}`], [t('rest'), `${h.restSec} ${t('seconds')}`]);
  }
  return rows;
}

function HowPresets({ onClose }: { onClose: () => void }) {
  const t = useT();
  const parts: [StrKey, StrKey][] = [
    ['presetsHow1T', 'presetsHow1'], ['presetsHow2T', 'presetsHow2'], ['presetsHow3T', 'presetsHow3'],
    ['presetsHow4T', 'presetsHow4'], ['presetsHow5T', 'presetsHow5'], ['presetsHow6T', 'presetsHow6'],
  ];
  return (
    <Sheet title={t('presetsHow')} onClose={onClose}>
      <div className="presets-help">
        {parts.map(([h, b]) => (
          <section key={h}>
            <h3>{t(h)}</h3>
            <p>{t(b)}</p>
          </section>
        ))}
      </div>
    </Sheet>
  );
}
