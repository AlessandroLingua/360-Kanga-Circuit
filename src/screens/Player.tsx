import { useEffect, useMemo, useRef, useState } from 'react';
import { HIIT_GENRES, MAT_GENRES, MusicEngine } from '../audio/music';
import { isSpeaking, listTeachers, pauseSpeaking, setVoiceVolume, speak, stopSpeaking, type Teacher } from '../audio/voice';
import { prefetchNeural } from '../audio/neural';
import { FigureCanvas } from '../components/FigureCanvas';
import { figureAt, getMove, indexAt, offsets, type FigureFrame } from '../engine/animate';
import { moveName } from '../engine/cues';
import { breathWords } from '../engine/mind';
import type { Figure, MusicGenre, Segment, Session } from '../engine/types';
import { useLang, useT } from '../i18n';
import { broadcastTv, startCast } from '../services/cast';
import { clipFor } from '../services/clips';
import { estimateCalories, logToHealth } from '../services/health';
import { clearPref, DEFAULT_PLAYER_PREFS, dislikeMove, getState, likeMove, setState, useStore, type PlayerPrefs } from '../store/store';
import type { PresetSnap } from '../store/presets';
import { fmt } from '../components/ui';
import { Icon, MoveThumb, Switch } from '../components/kit';
import { phaseLabel, variantLabel } from '../i18n/variant';

/** With subtitles on, the floor line moves up so the text fits below it (see .subtitle in styles.css). */
const SUB_FLOOR = 0.7;
/** Genres that can be switched to mid-session ("my music" needs files picked in the settings). */

/**
 * Music/voice balance: 0 = music only, 0.5 = both full, 1 = voice only.
 * Each side stays at full volume up to the middle and fades to silence at the far end.
 */
const musicShare = (mix: number) => Math.max(0, Math.min(1, 2 * (1 - mix)));
const voiceShare = (mix: number) => Math.max(0, Math.min(1, 2 * mix));

/** Seconds a subtitle stays on screen: roughly reading/speaking time. */
const subtitleTime = (text: string) => Math.max(3.5, text.split(/\s+/).length * 0.45 + 1.5);

export function Player({ session, onExit }: { session: Session; onExit: () => void }) {
  const t = useT();
  const lang = useLang();
  const stored = useStore((s) => s.audio);
  // a preset brings its own voice and music without touching the normal settings
  const [presetAudio, setPresetAudio] = useState(session.audio);
  const audio = presetAudio ? { ...stored, ...presetAudio } : stored;
  const likes = useStore((s) => s.likes);
  const dislikes = useStore((s) => s.dislikes);
  const prefs = useStore((s) => s.playerPrefs) ?? DEFAULT_PLAYER_PREFS;
  const setPref = (p: Partial<PlayerPrefs>) => setState((s) => ({ playerPrefs: { ...DEFAULT_PLAYER_PREFS, ...s.playerPrefs, ...p } }));
  const [askExit, setAskExit] = useState(false);
  const [genres, setGenres] = useState(false);
  const offs = useMemo(() => offsets(session), [session]);

  const [ready, setReady] = useState(false);
  // waiting for the first tap: the clock, voice and music start only then
  const [waiting, setWaiting] = useState(true);
  const [paused, setPaused] = useState(false);
  const [idx, setIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [subtitle, setSubtitle] = useState('');
  const [finished, setFinished] = useState<null | { active: number[]; early: boolean }>(null);
  const [showSubs, setShowSubs] = useState(audio.subtitles);

  const frameRef = useRef<FigureFrame | null>(null);
  // the clock starts paused and only runs once the voice is loaded, so the first instruction is never lost
  const clock = useRef({ base: 0, t0: performance.now(), paused: true });
  const fired = useRef(new Set<string>());
  const music = useRef<MusicEngine | null>(null);
  const teacher = useRef<Teacher | null>(null);
  const lastBell = useRef(-1);
  const breathPhase = useRef(-1);
  const subtitleUntil = useRef(0);
  // real time spent in each segment (skips and pauses don't count)
  const active = useRef<number[]>(session.segments.map(() => 0));
  const lastFrame = useRef(0);
  const startedAt = useRef(new Date());
  const rootRef = useRef<HTMLDivElement>(null);

  const now = () => (clock.current.paused ? clock.current.base : clock.current.base + (performance.now() - clock.current.t0) / 1000);

  // audio setup, then start the clock
  useEffect(() => {
    let cancelled = false;
    const m = new MusicEngine();
    music.current = m;
    m.setVolume(audio.musicVolume * musicShare(audio.voiceMix ?? 0.5));
    setVoiceVolume(voiceShare(audio.voiceMix ?? 0.5));
    m.start(audio.genre, session.discipline);
    listTeachers(session.lang).then((ts) => {
      if (cancelled) return;
      teacher.current = ts[audio.teacherIdx % ts.length] ?? ts[0] ?? null;
      const nv = teacher.current?.neural;
      if (nv) prefetchNeural(session.segments.flatMap((g) => g.cues.map((c) => c.text)), nv.lang, nv.voice);
      // ready, but nothing runs until the first tap ("Tap to start"), as in a filmed class
      clock.current = { base: 0, t0: performance.now(), paused: true };
      m.pause(true);
      setReady(true);
    });
    let lock: { release: () => Promise<void> } | null = null;
    (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<typeof lock> } }).wakeLock?.request('screen').then((l) => (lock = l)).catch(() => {});
    return () => {
      cancelled = true;
      m.dispose();
      stopSpeaking();
      setVoiceVolume(1);
      lock?.release().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Voice policy (keeps voice and picture in sync):
   * - the first cue of a segment interrupts whatever is still being said
   * - later cues are skipped if the teacher is still talking, instead of queueing up
   */
  const say = (text: string, interrupt: boolean) => {
    if (!interrupt && isSpeaking()) return;
    setSubtitle(text);
    subtitleUntil.current = performance.now() + subtitleTime(text) * 1000;
    if (!teacher.current) return;
    // slider all the way to music: no voice at all (and no music ducking for a silent voice)
    if (voiceShare(getState().audio.voiceMix ?? 0.5) <= 0) return;
    speak(text, teacher.current, { interrupt, onStart: () => music.current?.duck(true), onEnd: () => music.current?.duck(false) });
  };

  const finish = (early: boolean) => {
    const pos = Math.min(now(), session.totalSeconds);
    clock.current = { base: pos, t0: performance.now(), paused: true };
    if (early) {
      stopSpeaking();
      music.current?.pause(true);
    } else {
      music.current?.fadeOut(5);
      if (session.discipline === 'meditation') music.current?.bell('soft');
    }
    setFinished({ active: [...active.current], early });
  };

  // main loop
  useEffect(() => {
    if (!ready || finished || waiting) return;
    let raf = 0;
    let lastUi = 0;
    let lastTv = 0;
    const tick = () => {
      const e = now();
      if (e >= session.totalSeconds) return finish(false);
      const i = indexAt(offs, e);
      const seg = session.segments[i];
      const se = e - offs[i];
      const nowMs = performance.now();
      if (!clock.current.paused && lastFrame.current) active.current[i] += Math.min(0.5, (nowMs - lastFrame.current) / 1000);
      lastFrame.current = nowMs;
      // cues
      seg.cues.forEach((c, k) => {
        const key = `${i}:${k}`;
        if (c.at <= se && !fired.current.has(key)) {
          fired.current.add(key);
          if (se - c.at < 2) say(c.text, k === 0 && c.at < 0.5);
        }
      });
      // bells
      if (seg.bellEvery) {
        const n = Math.floor(se / seg.bellEvery);
        if (n !== lastBell.current && n > 0) music.current?.bell('soft');
        lastBell.current = n;
      }
      // spoken breath pattern (first cycles only, then on-screen only)
      if (seg.kind === 'breath' && seg.pattern) {
        const cyc = seg.pattern.reduce((a, b) => a + b, 0);
        const inCycle = se % cyc;
        let p = 0,
          acc = 0;
        for (; p < 4; p++) {
          acc += seg.pattern[p];
          if (inCycle < acc) break;
        }
        const id = Math.floor(se / cyc) * 4 + p;
        if (id !== breathPhase.current && seg.pattern[p] > 0) {
          breathPhase.current = id;
          if (se < cyc * 4) say(breathWords(session.lang)[p], true);
        }
      }
      music.current?.setIntensity(seg.intensity);
      frameRef.current = figureAt(session, i, se);
      const ts = performance.now();
      if (ts - lastUi > 200) {
        lastUi = ts;
        setIdx(i);
        setElapsed(e);
        if (subtitleUntil.current && ts > subtitleUntil.current && !isSpeaking()) {
          subtitleUntil.current = 0;
          setSubtitle('');
        }
      }
      if (ts - lastTv > 500) {
        lastTv = ts;
        broadcastTv({ index: i, segElapsed: se, paused: clock.current.paused, subtitle: '', sentAt: Date.now() });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, offs, ready, finished, waiting]);

  // segment start bells for HIIT
  const prevIdx = useRef(-1);
  useEffect(() => {
    if (idx === prevIdx.current || !ready) return;
    prevIdx.current = idx;
    // (one bell for the whole circuit preview, not one per previewed move)
    if (session.discipline === 'hiit' && !(session.segments[idx].preview && session.segments[idx - 1]?.preview))
      music.current?.bell(session.segments[idx].kind === 'rest' ? 'soft' : 'high');
    if (session.segments[idx].kind === 'breath') breathPhase.current = -1;
  }, [idx, session, ready]);

  // share full session with TV receivers periodically (so late-joining TVs get it)
  useEffect(() => {
    const iv = setInterval(() => {
      const e = now();
      const i = indexAt(offs, e);
      broadcastTv({ session, index: i, segElapsed: e - offs[i], paused: clock.current.paused, subtitle, sentAt: Date.now() });
    }, 3000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, subtitle]);

  const begin = () => {
    if (!ready || !waiting) return;
    startedAt.current = new Date();
    clock.current = { base: 0, t0: performance.now(), paused: false };
    music.current?.pause(false);
    if (session.discipline === 'meditation') music.current?.bell('soft');
    setWaiting(false);
    wake();
  };

  const togglePause = () => {
    if (!ready) return;
    if (waiting) return begin();
    const c = clock.current;
    if (c.paused) {
      c.t0 = performance.now();
      c.paused = false;
    } else {
      c.base = now();
      c.paused = true;
    }
    setPaused(c.paused);
    music.current?.pause(c.paused);
    pauseSpeaking(c.paused);
  };

  const seek = (i: number) => {
    if (!ready) return;
    if (i >= session.segments.length) return finish(true);
    const target = Math.max(0, i);
    stopSpeaking();
    setSubtitle('');
    clock.current.base = offs[target];
    clock.current.t0 = performance.now();
    for (const k of [...fired.current]) if (Number(k.split(':')[0]) >= target) fired.current.delete(k);
    lastBell.current = -1;
    setIdx(target);
    setElapsed(offs[target]);
  };

  const toggleFs = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else rootRef.current?.requestFullscreen?.().catch(() => {});
  };

  // keyboard: space = pause, ← → = previous / next, f = fullscreen, esc handled by browser
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    if (finished || (e.target as HTMLElement)?.tagName === 'INPUT') return;
    if (e.code === 'Space') {
      e.preventDefault();
      togglePause();
    } else if (e.key === 'ArrowRight') seek(idx + 1);
    else if (e.key === 'ArrowLeft') seek(idx - 1);
    else if (e.key === 'f') toggleFs();
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    addEventListener('keydown', h);
    return () => removeEventListener('keydown', h);
  }, []);

  // while waiting for the first tap, the first pose stands dimmed behind "Tap to start"
  useEffect(() => {
    if (ready && waiting) frameRef.current = figureAt(session, 0, 0);
  }, [ready, waiting, session]);

  // ── Down Dog–style chrome: overlay controls that fade out while playing ──
  const [chrome, setChrome] = useState(true);
  const [gear, setGear] = useState(false);
  const hideTimer = useRef(0);
  const wake = () => {
    setChrome(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setChrome(false), 3500);
  };
  useEffect(() => {
    wake();
    return () => clearTimeout(hideTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // big phase title ("WARM-UP") flashed over the picture when a new phase begins
  const [flash, setFlash] = useState('');
  const lastPhase = useRef('');
  const flashTimer = useRef(0);
  const showFlash = (label: string) => {
    setFlash(label);
    clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(''), 2600);
  };
  useEffect(() => {
    if (!ready) return;
    const sg = session.segments[idx];
    // as in Down Dog's HIIT: every rest opens with "NEXT UP" while the next move is demonstrated
    // the circuit preview names each move's place instead ("first move", "second move", …)
    if (sg.preview) return showFlash(sg.title);
    if (sg.kind === 'rest' && sg.moveId) return showFlash(t('nextUpBig'));
    const ph = sg.phase;
    if (ph === lastPhase.current) return;
    lastPhase.current = ph;
    const label = isOtherRest(sg) ? t('finalRest') : phaseLabel(ph, lang);
    if (label) showFlash(label);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, ready, session, lang]);
  // "HALFWAY" in the middle of a HIIT work interval
  const halfDone = useRef(-1);
  const hiit = session.discipline === 'hiit';
  useEffect(() => {
    const sg = session.segments[idx];
    if (!hiit || !ready || sg.kind !== 'move' || sg.duration < 20 || halfDone.current === idx) return;
    if (elapsed - offs[idx] >= sg.duration / 2) {
      halfDone.current = idx;
      showFlash(t('halfway'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, idx, ready]);

  // the strip of upcoming exercises: one card per move, both sides of a pose share a card
  const strip = useMemo(() => {
    const out: { from: number; to: number; moveId: string; title: string }[] = [];
    session.segments.forEach((sg, i) => {
      if (sg.kind === 'rest' || !sg.moveId) return;
      const last = out[out.length - 1];
      if (last && last.moveId === sg.moveId && last.to === i - 1) last.to = i;
      else out.push({ from: i, to: i, moveId: sg.moveId, title: sg.title });
    });
    return out;
  }, [session]);
  const stripRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    stripRef.current?.querySelector('.film.on')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [idx, chrome]);

  // seek anywhere on the timeline (the bar), not only to segment starts
  const seekTime = (sec: number) => {
    if (!ready) return;
    const e = Math.max(0, Math.min(session.totalSeconds - 0.5, sec));
    const i = indexAt(offs, e);
    stopSpeaking();
    setSubtitle('');
    clock.current.base = e;
    clock.current.t0 = performance.now();
    for (const k of [...fired.current]) if (Number(k.split(':')[0]) >= i) fired.current.delete(k);
    lastBell.current = -1;
    setIdx(i);
    setElapsed(e);
  };
  const barRef = useRef<HTMLDivElement>(null);
  const fromBar = (clientX: number) => {
    const r = barRef.current!.getBoundingClientRect();
    seekTime(((clientX - r.left) / r.width) * session.totalSeconds);
  };

  if (finished)
    return <Summary session={session} active={finished.active} early={finished.early} startedAt={startedAt.current} onDone={onExit} />;

  const seg = session.segments[idx];
  const isRest = seg.kind === 'rest';
  // a rest segment carries the id of the *next* exercise
  const move = isRest ? undefined : getMove(seg.moveId);
  const nextSeg = isRest ? seg : session.segments.slice(idx + 1).find((s) => s.moveId && s.moveId !== seg.moveId);
  const nextMove = getMove(nextSeg?.moveId);
  const segLeft = Math.max(0, offs[idx] + seg.duration - elapsed);
  const clip = clipFor(seg.moveId, seg.side);
  const pref = move ? (likes.includes(move.id) ? 'like' : dislikes.includes(move.id) ? 'dislike' : null) : null;
  const audioOnly = session.audioOnly || (!move && !isRest);

  const show = chrome || paused || gear || !ready || waiting;
  const changeMix = (mix: number) => {
    music.current?.setVolume(getState().audio.musicVolume * musicShare(mix));
    setVoiceVolume(voiceShare(mix));
    // a sentence already being spoken keeps its volume in browser speech: cut it when the voice goes to zero
    if (voiceShare(mix) <= 0) {
      stopSpeaking();
      music.current?.duck(false);
    }
    setState((s) => ({ audio: { ...s.audio, voiceMix: mix } }));
  };

  return (
    <div className={`player dd ${show ? 'show' : ''} ${waiting ? 'waiting' : ''}`} ref={rootRef} onPointerMove={(e) => e.pointerType === 'mouse' && wake()}>
      <div
        className={`stage ${seg.kind === 'rest' ? 'rest' : ''} ${prefs.mirror ? 'mirror' : ''}`}
        onClick={() => {
          if (waiting) return begin();
          if (gear) return setGear(false);
          // as in Down Dog: a tap pauses (controls stay up), the next one resumes and hides them
          clearTimeout(hideTimer.current);
          const resuming = paused;
          togglePause();
          setChrome(!resuming);
        }}
      >
        {audioOnly ? (
          <AudioVisual session={session} idx={idx} se={elapsed - offs[idx]} />
        ) : clip ? (
          <video className="clip" src={clip} autoPlay loop muted playsInline key={clip} />
        ) : (
          <FigureCanvas frameRef={frameRef} floorAt={showSubs ? SUB_FLOOR : undefined} />
        )}
        {flash && <div className="phase-flash" key={flash}>{flash}</div>}
        {/* the last three seconds of a HIIT interval count down big in the middle */}
        {hiit && prefs.countdown && ready && !waiting && segLeft > 0 && segLeft <= 3 && <div className="count-big" key={Math.ceil(segLeft)}>{Math.ceil(segLeft)}</div>}
        {showSubs && subtitle && <div className="subtitle">{subtitle}</div>}
        {!ready && <div className="loading-badge">…</div>}
        {ready && waiting && <div className="tap-start">{t('tapToStart')}</div>}
      </div>

      {/* with the controls hidden, Down Dog keeps the exercise name and the music in the corners */}
      <div className="pl-hud" aria-hidden={show}>
        <span className="pl-hud-name">
          {!prefs.names ? null : isRest && nextMove ? moveName(nextMove, { lang, sanskrit: false }) : isRest ? t('rest') : move ? moveName(move, { lang, sanskrit: false }) : seg.title}
          {hiit && prefs.countdown && <b>{Math.ceil(segLeft)}</b>}
        </span>
        <span>{t(`g_${audio.genre}`)}</span>
      </div>

      {/* top bar: exit · music/voice balance · music */}
      <div className="pl-top">
        <button className="pl-exit" onClick={() => (ready && !waiting ? (setAskExit(true), setGear(false), !paused && togglePause()) : onExit())}>
          <span className="pl-circle"><Icon name="left" size={18} /></span>
          <span>{t('exit')}</span>
        </button>
        <label className="pl-mix" title={t('musicVoiceMix')}>
          <span>{t('music')}</span>
          <input type="range" min={0} max={1} step={0.05} aria-label={t('musicVoiceMix')} defaultValue={audio.voiceMix ?? 0.5} onChange={(e) => changeMix(+e.target.value)} />
          <span>{t('voice')}</span>
        </label>
        <div className="pl-song">
          <span>
            <strong>{t(`g_${audio.genre}`)}</strong>
            <small>{(isOtherRest(seg) ? t('finalRest') : phaseLabel(seg.phase, lang)) || variantLabel(session.discipline, session.variant, lang)}</small>
          </span>
          <button className="pl-circle" onClick={() => music.current?.nextTrack()} disabled={audio.genre === 'silent' || audio.genre === 'local'} aria-label={t('nextSong')} title={t('nextSong')}>
            <Icon name="skip" size={16} />
          </button>
        </div>
      </div>

      {/* bottom: current move · likes · exercise strip · timeline · transport */}
      <div className="pl-bottom">
        <div className="pl-now">
          {prefs.likes && move && seg.kind !== 'savasana' && move.id !== 'savasana' && (
            <div className="pl-prefs">
              <button className={`pl-circle ${pref === 'like' ? 'on' : ''}`} onClick={() => (pref === 'like' ? clearPref(move.id) : likeMove(move.id))} title={t('likedNote')} aria-pressed={pref === 'like'}><Icon name="thumbUp" size={16} /></button>
              <button className={`pl-circle ${pref === 'dislike' ? 'on bad' : ''}`} onClick={() => (pref === 'dislike' ? clearPref(move.id) : dislikeMove(move.id))} title={t('dislikedNote')} aria-pressed={pref === 'dislike'}><Icon name="thumbDown" size={16} /></button>
            </div>
          )}
        </div>

        {strip.length > 1 && (
          <div className="filmstrip" ref={stripRef}>
            {strip.map((f) => {
              const on = idx >= f.from && idx <= f.to;
              return (
                <button key={f.from} className={`film ${on ? 'on' : ''} ${f.to < idx ? 'done' : ''}`} onClick={() => seek(f.from)} aria-current={on || undefined}>
                  <MoveThumb moveId={f.moveId} className="film-thumb" />
                  {on && !isRest && prefs.countdown && <em className="film-time">{fmt(segLeft)}</em>}
                  <span>{f.title}</span>
                </button>
              );
            })}
          </div>
        )}

        <div
          className="pl-bar"
          ref={barRef}
          role="slider"
          tabIndex={0}
          aria-label={t('duration')}
          aria-valuemin={0}
          aria-valuemax={Math.round(session.totalSeconds)}
          aria-valuenow={Math.round(elapsed)}
          aria-valuetext={`${fmt(elapsed)} / ${fmt(session.totalSeconds)}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            fromBar(e.clientX);
          }}
          onPointerMove={(e) => e.buttons && fromBar(e.clientX)}
        >
          <div className="pl-bar-fill" style={{ width: `${(elapsed / session.totalSeconds) * 100}%` }} />
          <div className="pl-bar-knob" style={{ left: `${(elapsed / session.totalSeconds) * 100}%` }} />
        </div>

        <div className="pl-transport">
          <button className="pl-circle" onClick={togglePause} aria-label={paused ? t('resume') : t('pause')}><Icon name={paused ? 'play' : 'pause'} size={16} /></button>
          <button className="pl-circle" onClick={() => seek(idx - 1)} aria-label={t('prev')}><Icon name="left" size={16} /></button>
          <button className="pl-circle" onClick={() => seek(idx + 1)} aria-label={t('next')}><Icon name="right" size={16} /></button>
          <span className="pl-time">{fmt(elapsed)} / {fmt(session.totalSeconds)}</span>
          <span className="pl-spacer" />
          <button className="pl-circle" onClick={toggleFs} aria-label={t('fullscreen')} title={t('fullscreen')}><Icon name="expand" size={16} /></button>
          <button className={`pl-circle ${gear ? 'on' : ''}`} onClick={() => setGear(!gear)} aria-expanded={gear} aria-label={t('settings')} title={t('settings')}><Icon name="gear" size={16} /></button>
        </div>
      </div>

      {gear && (
        <div className="pl-pop" role="dialog" aria-label={t('settings')}>
          <button className="pl-pop-row pl-pop-btn" aria-expanded={genres} onClick={() => setGenres(!genres)}>
            <span>{t('music')}</span>
            <span className="pl-pop-val">{t(`g_${audio.genre}`)} <Icon name={genres ? 'down' : 'right'} size={14} /></span>
          </button>
          {genres && <div className="pl-genres">
            {(() => { const list: MusicGenre[] = [...(hiit ? HIIT_GENRES : MAT_GENRES), 'silent']; return list.includes(audio.genre) ? list : [audio.genre, ...list]; })().map((g) => (
              <button
                key={g}
                className={audio.genre === g ? 'on' : ''}
                onClick={() => {
                  if (presetAudio) setPresetAudio({ ...presetAudio, genre: g });
                  else setState((s) => ({ audio: { ...s.audio, genre: g } }));
                  music.current?.start(g, session.discipline);
                }}
              >
                {t(`g_${g}`)}
              </button>
            ))}
          </div>}
          {([
            ['showNames', prefs.names, (v: boolean) => setPref({ names: v })],
            ['showLikes', prefs.likes, (v: boolean) => setPref({ likes: v })],
            ['showSubtitles', showSubs, setShowSubs],
            ['showCountdown', prefs.countdown, (v: boolean) => setPref({ countdown: v })],
            ['showTimeline', prefs.timeline, (v: boolean) => setPref({ timeline: v })],
            ['mirrorVideo', prefs.mirror, (v: boolean) => setPref({ mirror: v })],
          ] as const).map(([k, on, change]) => (
            <div key={k} className="pl-pop-row">
              <span>{t(k)}</span>
              <Switch on={on} onChange={change} label={t(k)} />
            </div>
          ))}
          <button className="pl-pop-row pl-pop-btn" onClick={async () => { const r = await startCast(); if (r === 'window') alert(t('castHelp')); }}>
            <span>{t('cast')}</span>
            <Icon name="tv" size={18} />
          </button>
        </div>
      )}

      {/* "Timeline always visible": a thin progress line while the controls are hidden */}
      {prefs.timeline && !show && <div className="pl-mini-bar" aria-hidden><i style={{ width: `${(elapsed / session.totalSeconds) * 100}%` }} /></div>}

      {askExit && (
        <div className="pl-confirm" role="alertdialog" aria-modal="true" aria-labelledby="pl-exit-t">
          <div>
            <h2 id="pl-exit-t">{t('exit')}</h2>
            <p>{t('exitQ')}</p>
            <button
              className="cta"
              onClick={() => {
                setAskExit(false);
                // a practice left within its first minute is not worth a history entry (Down Dog goes straight home)
                if (active.current.reduce((a, x) => a + x, 0) < 60) {
                  stopSpeaking();
                  music.current?.pause(true);
                  onExit();
                } else finish(true);
              }}
            >
              {t('okBtn')}
            </button>
            <button className="link" onClick={() => (setAskExit(false), paused && togglePause())}>{t('cancelBtn')}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function AudioVisual({ session, idx, se }: { session: Session; idx: number; se: number }) {
  const seg = session.segments[idx];
  let scale = 0.75 + 0.15 * Math.sin((2 * Math.PI * se) / 10);
  let label = '';
  if (seg.kind === 'breath' && seg.pattern) {
    const [a, b, c, d] = seg.pattern;
    const cyc = a + b + c + d;
    const x = se % cyc;
    if (x < a) scale = 0.5 + 0.5 * (x / a);
    else if (x < a + b) scale = 1;
    else if (x < a + b + c) scale = 1 - 0.5 * ((x - a - b) / c);
    else scale = 0.5;
    const words = breathWords(session.lang);
    const p = x < a ? 0 : x < a + b ? 1 : x < a + b + c ? 2 : 3;
    const rem = [a, a + b, a + b + c, cyc][p] - x;
    label = `${words[p]} · ${Math.ceil(rem)}`;
  }
  if (seg.bellEvery !== undefined || seg.phase === 'timer') label = fmt(seg.duration - se);
  return (
    <div className="audio-visual">
      <div className="orb" style={{ transform: `scale(${scale})` }} />
      {label && <div className="orb-label">{label}</div>}
    </div>
  );
}

/** A final rest that is not savasana (standing, on the chair, sitting supported in pregnancy). */
const isOtherRest = (sg: Segment) => sg.phase === 'savasana' && !!sg.moveId && sg.moveId !== 'savasana';

function Summary({ session, active, early, startedAt, onDone }: { session: Session; active: number[]; early: boolean; startedAt: Date; onDone: () => void }) {
  const t = useT();
  const lang = useLang();
  const weight = useStore((s) => s.weightKg);
  const likes = useStore((s) => s.likes);
  const dislikes = useStore((s) => s.dislikes);
  const [notes, setNotes] = useState('');
  const practised = active.reduce((a, x) => a + x, 0);
  const kcal = estimateCalories(session, active, weight);
  const minutes = Math.round((practised / 60) * 10) / 10;
  // only what was actually practised
  const done = session.segments.filter((s, i) => active[i] > 3 && s.kind !== 'rest' && s.kind !== 'savasana');
  const moves = [...new Set(done.map((s) => s.moveId).filter(Boolean) as string[])]
    .map(getMove)
    .filter((m) => m && m.id !== 'savasana') as NonNullable<ReturnType<typeof getMove>>[];

  const save = async () => {
    const end = new Date(startedAt.getTime() + practised * 1000);
    setState((s) => ({
      history: [
        { id: session.id, date: startedAt.toISOString(), discipline: session.discipline, variant: session.variant, minutes: Math.max(1, Math.round(minutes)), kcal, notes, complete: !early, seed: session.seed, ...(session.snap ? { snap: session.snap as PresetSnap } : {}) },
        ...s.history.filter((h) => h.id !== session.id),
      ],
    }));
    if (getState().health.enabled) await logToHealth(session, startedAt, end, kcal);
    onDone();
  };

  return (
    <div className="summary">
      <h1>{early ? t('sessionEnded') : `${t('complete')} 🌿`}</h1>
      <div className="stats">
        <div><strong>{minutes < 10 ? minutes.toFixed(1) : Math.round(minutes)}</strong><span>{t('minutes')}</span></div>
        <div><strong>{kcal}</strong><span>{t('calories')}</span></div>
        {moves.length > 0 && <div><strong>{moves.length}</strong><span>{t('poses')}</span></div>}
      </div>
      {moves.length > 0 && (
        <>
          <h3>{t('ratePoses')}</h3>
          <ul className="rate-list">
            {moves.map((m) => {
              const p = likes.includes(m.id) ? 'like' : dislikes.includes(m.id) ? 'dislike' : null;
              return (
                <li key={m.id}>
                  <span>{moveName(m, { lang, sanskrit: false })}</span>
                  <span>
                    <button className={`chip ${p === 'like' ? 'on' : ''}`} onClick={() => (p === 'like' ? clearPref(m.id) : likeMove(m.id))}>♥</button>
                    <button className={`chip ${p === 'dislike' ? 'on bad' : ''}`} onClick={() => (p === 'dislike' ? clearPref(m.id) : dislikeMove(m.id))}>⊘</button>
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <h3>{t('notes')}</h3>
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('notesPh')} rows={3} />
      {practised >= 30 ? (
        <>
          <button className="primary wide" onClick={save}>{t('saveJournal')}</button>
          <button className="ghost wide discard" onClick={onDone}>{t('discard')}</button>
        </>
      ) : (
        <button className="primary wide" onClick={onDone}>{t('discard')}</button>
      )}
    </div>
  );
}
