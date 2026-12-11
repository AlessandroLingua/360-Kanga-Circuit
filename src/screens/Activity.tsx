import { useMemo, useState } from 'react';
import { Icon, MoveThumb, Sheet } from '../components/kit';
import { newSeed } from '../engine/rng';
import type { Session } from '../engine/types';
import { practiceName, presetState, samePreset, snapMinutes, withPreset } from '../store/presets';
import { buildPractice } from './practiceSession';
import { useSettingsRows } from './Presets';
import { practiceOfEntry, PRACTICE_THUMB } from '../engine/practice';
import type { Discipline } from '../engine/types';
import { fill, useLang, useT } from '../i18n';
import { variantLabel } from '../i18n/variant';
import { addDays, challengeProgress, dayKey, midnight, weekdayMon } from '../store/challenge';
import { getState, setState, useStore, type Challenge, type HistoryEntry } from '../store/store';
import type { StrKey } from '../i18n/strings';

type Period = 'all' | 'year' | 'month';
const PERIODS: Period[] = ['all', 'year', 'month'];
type Filter = 'all' | 'fav' | Discipline;
const DISCIPLINES: Discipline[] = ['yoga', 'pilates', 'meditation', 'hiit'];
const matches = (h: HistoryEntry, f: Filter) => f === 'all' || (f === 'fav' ? !!h.fav : h.discipline === f);

/** Down Dog's row of chips above the dashboard and the history. */
function Chips({ value, onChange, fav }: { value: Filter; onChange: (f: Filter) => void; fav?: boolean }) {
  const t = useT();
  const list: [Filter, StrKey][] = [['all', 'allFem'], ...(fav ? ([['fav', 'favourites']] as [Filter, StrKey][]) : []), ...DISCIPLINES.map((d) => [d, d] as [Filter, StrKey])];
  return (
    <div className="act-chips" role="radiogroup">
      {list.map(([v, k]) => (
        <button key={v} role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{t(k)}</button>
      ))}
    </div>
  );
}

export function Activity({ openChallenge, onStart }: { openChallenge: () => void; onStart: (s: Session) => void }) {
  const t = useT();
  const [tab, setTab] = useState<'dash' | 'history'>('dash');
  return (
    <div className="activity">
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'dash'} className={tab === 'dash' ? 'on' : ''} onClick={() => setTab('dash')}>{t('dashboard')}</button>
        <button role="tab" aria-selected={tab === 'history'} className={tab === 'history' ? 'on' : ''} onClick={() => setTab('history')}>{t('practiceHistory')}</button>
      </div>
      {tab === 'dash' ? <Dashboard openChallenge={openChallenge} /> : <History onStart={onStart} />}
    </div>
  );
}

function inPeriod(h: HistoryEntry, p: Period, now = new Date()) {
  const d = new Date(h.date);
  if (p === 'year') return d.getFullYear() === now.getFullYear();
  if (p === 'month') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  return true;
}

function StatCard({ icon, value, label, period, onPeriod }: { icon: 'bolt' | 'timer'; value: string; label: string; period: Period; onPeriod: () => void }) {
  const t = useT();
  const pl = { all: t('allTime'), year: t('thisYear'), month: t('thisMonth') }[period];
  return (
    <div className="stat-card">
      <button className="stat-more" onClick={onPeriod} aria-label={`${t('period')}: ${pl}`}><Icon name="dots" size={18} /></button>
      <Icon name={icon} size={22} />
      <strong>{value}</strong>
      <span>{label}</span>
      {period !== 'all' && <small>{pl}</small>}
    </div>
  );
}

function Dashboard({ openChallenge }: { openChallenge: () => void }) {
  const t = useT();
  const all = useStore((s) => s.history);
  const challenge = useStore((s) => s.challenge);
  const [filter, setFilter] = useState<Filter>('all');
  const history = all.filter((h) => matches(h, filter));
  const [pCount, setPCount] = useState<Period>('all');
  const [pTime, setPTime] = useState<Period>('all');
  const next = (p: Period) => PERIODS[(PERIODS.indexOf(p) + 1) % PERIODS.length];
  const count = history.filter((h) => inPeriod(h, pCount)).length;
  const mins = history.filter((h) => inPeriod(h, pTime)).reduce((a, h) => a + h.minutes, 0);
  const time = mins >= 60 ? `${Math.round(mins / 60)} ${t('hoursShort')}` : `${Math.round(mins)} ${t('min')}`;

  return (
    <>
      <Chips value={filter} onChange={setFilter} />
      <h2 className="block-title">{t('yourData')}</h2>
      <div className="stat-row">
        <StatCard icon="bolt" value={String(count)} label={t('practicesDone')} period={pCount} onPeriod={() => setPCount(next(pCount))} />
        <StatCard icon="timer" value={time} label={t('totalTime')} period={pTime} onPeriod={() => setPTime(next(pTime))} />
      </div>
      <Calendar history={history} />

      <h2 className="block-title">{t('challenges')}</h2>
      <div className="challenge-list">
        {challenge.active ? <ChallengeCard ch={challenge.active} history={all} onClick={openChallenge} /> : (
          <button className="challenge-card add" onClick={openChallenge}>
            <span className="flag"><Icon name="plus" size={26} /></span>
            <span><small>{t('makeHabit')}</small><strong>{t('startChallenge')}</strong></span>
          </button>
        )}
        {challenge.past.filter((c) => c.result !== 'left').map((c) => <ChallengeCard key={c.id} ch={c} history={all} />)}
      </div>
    </>
  );
}

function ChallengeCard({ ch, history, onClick }: { ch: Challenge; history: HistoryEntry[]; onClick?: () => void }) {
  const t = useT();
  const lang = useLang();
  const fmt = (d: Date) => d.toLocaleDateString(lang, { day: 'numeric', month: 'short' });
  const p = challengeProgress(ch, history);
  const start = new Date(ch.start);
  const end = addDays(start, ch.weeks * 7 - 1);
  const status = ch.result === 'done'
    ? `${t('completedOn')} ${fmt(start)} – ${fmt(new Date(ch.endedAt ?? end))}`
    : ch.result === 'missed'
      ? `${t('notCompleted')} · ${fmt(start)} – ${fmt(end)}`
      : p.started
        ? `${t('inProgress')} · ${fill(t('weekOf'), { i: p.week + 1, w: ch.weeks })}`
        : fill(t('startsOn'), { day: start.toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'short' }) });
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={`challenge-card ${ch.result ?? 'active'}`} onClick={onClick}>
      <span className="flag"><Icon name={ch.result === 'done' ? 'trophy' : 'flag'} size={26} /></span>
      <span className="cc-text">
        <small>{status}</small>
        <strong>{fill(t('challengeLabel'), { n: ch.perWeek, w: ch.weeks })}</strong>
        {!ch.result && (
          <span className="weeks-bar" aria-hidden>
            {p.counts.map((c, i) => <i key={i} className={c >= ch.perWeek ? 'ok' : i === p.week ? 'now' : ''} style={{ ['--f' as string]: Math.min(1, c / ch.perWeek) }} />)}
          </span>
        )}
      </span>
    </Tag>
  );
}

function Calendar({ history }: { history: HistoryEntry[] }) {
  const t = useT();
  const lang = useLang();
  const today = midnight(new Date());
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [sel, setSel] = useState<string | null>(null);
  const byDay = new Map<string, HistoryEntry[]>();
  for (const h of history) {
    const k = dayKey(new Date(h.date));
    byDay.set(k, [...(byDay.get(k) ?? []), h]);
  }
  const lead = weekdayMon(month);
  const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  const heads = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(lang, { weekday: 'short' }).replace('.', '').slice(0, 2));
  const shift = (n: number) => {
    setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
    setSel(null);
  };
  const selList = sel ? byDay.get(sel) ?? [] : [];

  return (
    <section className="calendar">
      <div className="cal-head">
        <h3>{month.toLocaleDateString(lang, { month: 'long', year: 'numeric' })}</h3>
        <div className="cal-nav">
          <button className="round-btn" onClick={() => shift(-1)} aria-label={t('prevMonth')}><Icon name="left" /></button>
          <button className="round-btn" onClick={() => shift(1)} aria-label={t('nextMonth')}><Icon name="right" /></button>
        </div>
      </div>
      <div className="cal-grid">
        {heads.map((h, i) => <span key={i} className="cal-wd">{h}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const k = dayKey(d);
          const done = byDay.has(k);
          const cls = ['cal-day', done && 'done', d.getTime() === today.getTime() && 'today', d > today && 'future', sel === k && 'sel'].filter(Boolean).join(' ');
          return (
            <button key={i} className={cls} onClick={() => setSel(sel === k ? null : k)} aria-pressed={sel === k} aria-label={d.toLocaleDateString(lang, { day: 'numeric', month: 'long' })}>
              {d.getDate()}
              {done && <i className="cal-dots" aria-hidden>{'•'.repeat(Math.min(3, byDay.get(k)!.length))}</i>}
            </button>
          );
        })}
      </div>
      {sel && (
        <div className="cal-detail">
          {selList.length ? selList.map((h) => (
            <div key={h.id} className="cal-entry">
              <strong>{t(h.discipline)} · {variantLabel(h.discipline, h.variant, lang)}</strong>
              <span>{h.minutes} {t('min')} · {h.kcal} {t('calories')}</span>
            </div>
          )) : <p className="hint">{t('noPracticeDay')}</p>}
        </div>
      )}
    </section>
  );
}

function History({ onStart }: { onStart: (s: Session) => void }) {
  const t = useT();
  const lang = useLang();
  const all = useStore((s) => s.history);
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<string | null>(null);
  const history = all.filter((h) => matches(h, filter));
  const groups: [string, HistoryEntry[]][] = [];
  for (const h of history) {
    const k = dayKey(new Date(h.date));
    const g = groups[groups.length - 1];
    if (g && g[0] === k) g[1].push(h);
    else groups.push([k, [h]]);
  }
  const heart = (id: string) => setState((s) => ({ history: s.history.map((h) => (h.id === id ? { ...h, fav: !h.fav } : h)) }));
  return (
    <>
      <Chips value={filter} onChange={setFilter} fav />
      {!history.length ? (
        <p className="hint center empty">{t(filter === 'fav' ? 'noFavourites' : 'noSessions')}</p>
      ) : (
        <div className="history">
          {groups.map(([k, list]) => (
            <section key={k}>
              <h3 className="h-day">{new Date(list[0].date).toLocaleDateString(lang, { weekday: 'short', day: '2-digit', month: 'short' })}</h3>
              <ul>
                {list.map((h) => (
                  <li key={h.id} role="button" tabIndex={0} onClick={() => setOpen(h.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setOpen(h.id))}>
                    <MoveThumb moveId={PRACTICE_THUMB[practiceOfEntry(h.discipline, h.variant)]} className="h-thumb" />
                    <div className="h-body">
                      <strong>{historyTitle(h, t, lang)}</strong>
                      <span>
                        {h.minutes} {t(h.minutes === 1 ? 'minuteOne' : 'minutes')}{' '}
                        <span role="img" aria-label={t(h.complete === false ? 'stoppedA11y' : 'completedA11y')}><Icon name={h.complete === false ? 'close' : 'check'} size={12} /></span>
                      </span>
                      {h.notes && <p>{h.notes}</p>}
                    </div>
                    <button className="h-fav" aria-label={t('favouriteA11y')} aria-pressed={!!h.fav} onClick={(e) => (e.stopPropagation(), heart(h.id))}>
                      <Icon name="heart" size={20} filled={!!h.fav} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {open && all.some((h) => h.id === open) && <HistoryDetail entry={all.find((h) => h.id === open)!} onClose={() => setOpen(null)} onStart={onStart} heart={heart} />}
    </>
  );
}

/** A past practice opened from the history: what it was, its settings, do it again or keep it as a preset. */
function HistoryDetail({ entry: h, onClose, onStart, heart }: { entry: HistoryEntry; onClose: () => void; onStart: (s: Session) => void; heart: (id: string) => void }) {
  const t = useT();
  const lang = useLang();
  const type = practiceOfEntry(h.discipline, h.variant);
  const preset = h.snap ? { type, snap: h.snap } : null;
  const presets = useStore((s) => s.presets ?? []);
  const merged = preset ? presetState(getState(), preset, snapMinutes(preset)) : getState();
  const rows = useSettingsRows(type, merged);
  const again = useMemo(() => (preset && h.seed != null ? buildPractice(merged, h.seed) : null), [h.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const poses = again ? new Set(again.segments.map((s) => s.moveId).filter(Boolean)).size : 0;
  const saved = !!preset && presets.some((p) => samePreset(p, preset));
  const keep = () =>
    preset && setState((s) => ({ presets: withPreset(s.presets ?? [], { id: `p-${Date.now().toString(36)}`, name: practiceName(type, h.snap!, lang), type, snap: h.snap!, createdAt: Date.now() }) }));
  const start = () => {
    if (!preset) return;
    const s = again ?? buildPractice(merged, newSeed());
    onStart({ ...s, audio: { teacherIdx: merged.audio.teacherIdx, genre: merged.audio.genre } });
    onClose();
  };
  return (
    <Sheet
      className="history-detail"
      onClose={onClose}
      footer={preset ? (
        <>
          <button className="cta" onClick={start}>{t('startPractice')}</button>
          {!saved && <button className="link" onClick={keep}>{t('saveAsPreset')}</button>}
        </>
      ) : undefined}
    >
      <MoveThumb moveId={PRACTICE_THUMB[type]} className="hd-thumb" />
      <p className="hd-meta">
        {new Date(h.date).toLocaleDateString(lang, { day: 'numeric', month: 'short' })} · {h.minutes} {t(h.minutes === 1 ? 'minuteOne' : 'minutes')}{' '}
        <Icon name={h.complete === false ? 'close' : 'check'} size={12} />
      </p>
      <div className="hd-title">
        <h1>{historyTitle(h, t, lang)}</h1>
        <button className="icon-btn" aria-label={t('favouriteA11y')} aria-pressed={!!h.fav} onClick={() => heart(h.id)}><Icon name="heart" size={20} filled={!!h.fav} /></button>
      </div>
      {poses > 0 && <p className="hd-meta">{fill(t(h.discipline === 'yoga' ? 'nPoses' : 'nExercises'), { n: poses })} · {h.kcal} {t('calories')}</p>}
      {h.notes && <p className="hd-notes">{h.notes}</p>}
      {preset && (
        <dl className="preset-rows">
          {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      )}
    </Sheet>
  );
}

/** "Beginner 1 Vinyasa": the level leads for the mat practices, as in Down Dog's history. */
function historyTitle(h: HistoryEntry, t: ReturnType<typeof useT>, lang: ReturnType<typeof useLang>) {
  const name = variantLabel(h.discipline, h.variant, lang);
  const level = h.discipline === 'yoga' && h.variant !== 'nidra' ? h.snap?.yoga.level : h.discipline === 'pilates' ? h.snap?.pilates.level : undefined;
  return level ? `${t(`level${level}` as StrKey)} ${name}` : name;
}
