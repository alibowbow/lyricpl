import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, RotateCcw, SkipBack, SkipForward, Minus, Plus, Pencil, X, Download, Copy, Repeat } from 'lucide-react';
import ComeOverVisuals from './components/ComeOverVisuals.jsx';
import { SONG, TRANSLATION_LANGS, RTL_LANGS } from './data/lyrics.js';
import { attachStoryboard } from './data/storyboard.js';
import { buildAllSegments } from './lib/lyricSegments.js';
import { useLyricTimeline } from './hooks/useLyricTimeline.js';
import { useFitSingleLine } from './hooks/useFitSingleLine.js';

const SUNG = '#fcd34d'; // warm amber for the original line
const SUNG_RO = '#67e8f9'; // cool cyan for the romanization
const TOTAL = SONG.lines.length;
// Every translation language (beyond the EN primary row). The list area
// scrolls on small screens, so nothing gets cut — and nothing is deleted.
const GRID_LANGS = TRANSLATION_LANGS.filter((c) => c !== 'EN');

// Fine-grained tempo: accept decimals and clamp to 0.1 precision so users can
// nudge the sync by ear against the real recording.
const clampBpm = (v) => {
  const n = parseFloat(v);
  if (!Number.isFinite(n)) return SONG.defaultBpm;
  return Math.min(220, Math.max(40, Math.round(n * 10) / 10));
};

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return reduced;
}

// A karaoke word that warms up once it has been "sung".
const Word = ({ text, on, color, dim, reduced }) => (
  <motion.span
    className="lyric-motion inline-block"
    initial={false}
    animate={{
      color: on ? color : dim,
      opacity: on ? 1 : 0.82,
      textShadow: on && !reduced ? `0 0 14px ${color}66` : '0 0 0 rgba(0,0,0,0)',
    }}
    transition={{ duration: reduced ? 0.001 : 0.18, ease: 'easeOut' }}
  >
    {text}
  </motion.span>
);

// A plain, auto-fitted single line (translations + EN).
function FitLine({ text, dir, className, style, minPx, maxPx }) {
  const ref = useFitSingleLine(text, { minPx, maxPx });
  return (
    <div ref={ref} dir={dir} className={`lyric-single-line ${className}`} style={style}>
      {text}
    </div>
  );
}

// A karaoke row that auto-fits to a single line. `items` are the atoms it
// lights left-to-right up to `upTo`; `pick` reads an atom's text and
// `spaceBefore` decides whether a space precedes it (syllables inside a word
// have none; whole words are always spaced).
function KaraokeLine({ items, upTo, color, dim, reduced, fitKey, className, style, minPx, maxPx, pick, spaceBefore }) {
  const ref = useFitSingleLine(fitKey, { minPx, maxPx });
  return (
    <p ref={ref} className={`lyric-single-line ${className}`} style={style}>
      {items.map((it, i) => (
        <React.Fragment key={i}>
          {spaceBefore(it, i) ? ' ' : null}
          <Word text={pick(it)} on={i <= upTo} color={color} dim={dim} reduced={reduced} />
        </React.Fragment>
      ))}
    </p>
  );
}
const unitSpace = (u) => u.spaceBefore;
const wordSpace = (_w, i) => i > 0;

const EDITS_KEY = 'lyricpl:rhythmEdits';
const round3 = (n) => Math.round(n * 1000) / 1000;

// A tiny square +/- stepper button.
const Step = ({ onClick, children, label }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className="flex h-6 w-6 items-center justify-center rounded bg-white/12 text-white/85 transition-colors hover:bg-white/25 active:bg-amber-400/40"
  >
    {children}
  </button>
);

// The syllable-rhythm editor (the original layout): each syllable is a tile
// with its own −/＋ length steppers, plus a 리드 (pickup) control. Rests are
// added with a single ＋쉼표 button and DRAGGED into position between syllables;
// each rest tile has its own −/＋ and ×. Purely presentational — all state lives
// in App; every control is a callback.
function RhythmEditor({
  lineIndex, items, lead, activeItem, edited, editedCount, isPlaying,
  onPrev, onNext, onTogglePlay, onAdjustLead, onAdjustItem, onAddRest, onDeleteItem, onMoveRest, onReset, onExport,
}) {
  const gridRef = useRef(null);
  const [drag, setDrag] = useState(null); // { from, moved } while dragging a rest
  const [dropAt, setDropAt] = useState(null); // insertion index (list minus dragged)
  const startRef = useRef({ x: 0, y: 0 });
  const total = items.reduce((a, it) => a + it.beat, 0);

  // Reading-order drop index: count the tiles (ignoring the dragged one) that
  // sit before the pointer — deterministic and gap-accurate on a wrapping grid.
  const computeDrop = (x, y, from) => {
    const grid = gridRef.current;
    if (!grid) return 0;
    const els = [...grid.querySelectorAll('[data-idx]')]
      .map((el) => ({ idx: Number(el.dataset.idx), r: el.getBoundingClientRect() }))
      .filter((c) => c.idx !== from);
    let count = 0;
    for (const c of els) {
      const onRow = y >= c.r.top && y <= c.r.bottom;
      const before = c.r.bottom < y || (onRow && x > c.r.left + c.r.width / 2);
      if (before) count += 1;
    }
    return count;
  };

  // Pointer-capture drag: capture on the handle so every move/up routes here,
  // touch-action:none stops the grid from scrolling, and a 5px threshold keeps
  // a plain tap from reordering.
  const onHandleDown = (i) => (e) => {
    if (e.button != null && e.button > 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    startRef.current = { x: e.clientX, y: e.clientY };
    setDrag({ from: i, moved: false });
    setDropAt(null);
  };
  const onHandleMove = (e) => {
    if (!drag) return;
    const far = Math.hypot(e.clientX - startRef.current.x, e.clientY - startRef.current.y) > 5;
    if (!drag.moved && !far) return;
    e.preventDefault();
    setDropAt(computeDrop(e.clientX, e.clientY, drag.from));
    if (!drag.moved) setDrag({ ...drag, moved: true });
  };
  const onHandleUp = () => {
    if (drag && drag.moved && dropAt != null) onMoveRest(drag.from, dropAt);
    setDrag(null);
    setDropAt(null);
  };

  // Where the drop caret renders: before this full-list index (-1 = at the end).
  const remainingIdx = items.map((_, i) => i).filter((i) => i !== drag?.from);
  const caretBefore = drag && drag.moved && dropAt != null
    ? (dropAt < remainingIdx.length ? remainingIdx[dropAt] : -1)
    : null;
  const Caret = () => <div className="mx-0.5 h-14 w-1 flex-shrink-0 self-center rounded-full bg-sky-300" />;

  return (
    <div className="flex min-h-0 flex-1 flex-col border-t border-amber-400/20 pt-2">
      {/* header: line nav */}
      <div className="mb-2 flex flex-shrink-0 items-center justify-between gap-2">
        <button type="button" onClick={onPrev} aria-label="Previous line" className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-white/8 text-white/70 hover:bg-white/15">
          <SkipBack size={16} />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <div className="truncate text-[10px] font-medium uppercase tracking-wide text-amber-200/70">
            줄 {lineIndex + 1} / {TOTAL}{edited ? ' · 수정됨' : ''} · {total.toFixed(2)}박
          </div>
        </div>
        <button type="button" onClick={onNext} aria-label="Next line" className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-white/8 text-white/70 hover:bg-white/15">
          <SkipForward size={16} />
        </button>
      </div>

      {/* controls: 리드 · play/loop · 리셋 · ＋쉼표 */}
      <div className="mb-2 flex flex-shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] text-white/75">
        <div className="flex items-center gap-1">
          <span className="text-white/50">리드</span>
          <Step onClick={() => onAdjustLead(-0.125)} label="Decrease lead">−</Step>
          <span className="w-9 text-center font-mono tabular-nums text-amber-200">{(lead || 0).toFixed(3)}</span>
          <Step onClick={() => onAdjustLead(0.125)} label="Increase lead">+</Step>
        </div>
        <button type="button" onClick={onTogglePlay} className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-white/85 hover:bg-white/20" aria-label={isPlaying ? 'Pause loop' : 'Play loop'}>
          {isPlaying ? <Pause size={13} /> : <Play size={13} />}<Repeat size={12} />
        </button>
        <button type="button" onClick={onReset} className="rounded-full bg-white/10 px-2.5 py-1 text-white/70 hover:bg-white/20">리셋</button>
        <button type="button" onClick={onAddRest} className="flex items-center gap-1 rounded-full bg-sky-400/20 px-2.5 py-1 font-semibold text-sky-100 hover:bg-sky-400/35" aria-label="Add rest">
          <span className="text-[13px] leading-none">𝄽</span> ＋쉼표
        </button>
      </div>

      {items.some((it) => it.isRest) && (
        <p className="mb-1.5 flex-shrink-0 text-center text-[10px] text-sky-200/50">쉼표(𝄽) 칩을 <b className="text-sky-200/80">드래그</b>해 위치를 옮기세요</p>
      )}

      {/* tiles: syllables (text + beat + −/+) and draggable rests (𝄽 + beat + −/+/×) */}
      <div ref={gridRef} className="no-scrollbar flex min-h-0 flex-1 flex-wrap content-start justify-center gap-1.5 overflow-y-auto pb-1">
        {items.map((it, i) => {
          const isActive = i === activeItem;
          const chip = it.isRest ? (
            <div data-idx={i} className={`flex flex-col items-center rounded-lg border border-dashed px-1.5 pb-1 pt-0.5 transition-colors ${drag?.from === i ? 'opacity-30' : ''} ${isActive ? 'border-sky-300 bg-sky-400/25' : 'border-sky-400/50 bg-sky-400/10'}`}>
              <div
                onPointerDown={onHandleDown(i)}
                onPointerMove={onHandleMove}
                onPointerUp={onHandleUp}
                onPointerCancel={onHandleUp}
                className={`flex touch-none select-none flex-col items-center ${drag?.from === i && drag.moved ? 'cursor-grabbing' : 'cursor-grab'}`}
                aria-label="Drag rest"
              >
                <span className="text-[15px] font-bold leading-tight text-sky-200" aria-label="rest">𝄽</span>
                <span className="my-0.5 font-mono text-[10px] leading-none tabular-nums text-sky-200/80">{it.beat.toFixed(3)}</span>
              </div>
              <div className="flex items-center gap-1">
                <Step onClick={() => onAdjustItem(i, -0.125)} label="Shorten rest">−</Step>
                <Step onClick={() => onAdjustItem(i, 0.125)} label="Lengthen rest">+</Step>
                <button type="button" onClick={() => onDeleteItem(i)} aria-label="Remove rest" className="flex h-6 w-6 items-center justify-center rounded bg-white/10 text-white/70 hover:bg-red-500/40 hover:text-white">
                  <X size={12} />
                </button>
              </div>
            </div>
          ) : (
            <div data-idx={i} className={`flex flex-col items-center rounded-lg border px-1.5 pb-1 pt-0.5 transition-colors ${isActive ? 'border-amber-400 bg-amber-400/20' : 'border-white/12 bg-white/5'}`}>
              <span className="text-[15px] font-bold leading-tight text-white">{it.text}</span>
              <span className="my-0.5 font-mono text-[10px] leading-none tabular-nums text-amber-200/85">{it.beat.toFixed(3)}</span>
              <div className="flex items-center gap-1">
                <Step onClick={() => onAdjustItem(i, -0.125)} label={`Shorten syllable ${i + 1}`}>−</Step>
                <Step onClick={() => onAdjustItem(i, 0.125)} label={`Lengthen syllable ${i + 1}`}>+</Step>
              </div>
            </div>
          );
          return (
            <React.Fragment key={i}>
              {caretBefore === i && <Caret />}
              {chip}
            </React.Fragment>
          );
        })}
        {caretBefore === -1 && <Caret />}
      </div>

      <div className="mt-2 flex flex-shrink-0 items-center justify-center pb-0.5">
        <button type="button" onClick={onExport} className="flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-[12px] font-semibold text-amber-100 hover:bg-amber-500/25">
          <Download size={13} /> 내보내기 {editedCount > 0 ? `(${editedCount})` : ''}
        </button>
      </div>
    </div>
  );
}

// Gather one whole lyric line's current items (syllables + inserted rests) and
// lead by concatenating its display segments (which already reflect edits).
function lineTimingFrom(segments, lineToSegments, lineIndex) {
  const segIdxs = lineToSegments[lineIndex] ?? [];
  const items = [];
  let lead = 0;
  segIdxs.forEach((si, k) => {
    const seg = segments[si];
    if (!seg) return;
    if (k === 0) lead = seg.timing.lead || 0;
    seg.units.forEach((u, j) => {
      items.push({ text: u.text, beat: seg.timing.unitBeats[j], isRest: Boolean(u.isRest) });
    });
  });
  return { items, lead };
}

// Convert the editor's ordered item list (syllables + rests) plus the separate
// lead back into the stored shape: lead, per-syllable beats, and a
// { syllableIndex: beats } rest map. A rest before the first syllable folds
// into lead; a rest after syllable k folds into restsAfter[k]; rests merge.
function itemsToTiming(items, lead) {
  let ld = lead || 0;
  const syllableBeats = [];
  const restsAfter = {};
  let sylCount = 0;
  for (const it of items) {
    if (it.isRest) {
      if (sylCount === 0) ld = round3(ld + it.beat);
      else restsAfter[sylCount - 1] = round3((restsAfter[sylCount - 1] || 0) + it.beat);
    } else {
      syllableBeats.push(round3(it.beat));
      sylCount += 1;
    }
  }
  const out = { lead: round3(ld), syllableBeats };
  if (Object.keys(restsAfter).length) out.restsAfter = restsAfter;
  return out;
}

// Serialize the runtime edits into a paste-ready rhythmEdits.js module body.
function editsToModule(edits) {
  const keys = Object.keys(edits).map(Number).sort((a, b) => a - b);
  if (!keys.length) return 'export const RHYTHM_EDITS = {};\n';
  const body = keys
    .map((k) => {
      const e = edits[k];
      const parts = [];
      if (e.lead) parts.push(`lead: ${e.lead}`);
      parts.push(`syllableBeats: [${e.syllableBeats.join(', ')}]`);
      if (e.restsAfter && Object.keys(e.restsAfter).length) {
        const rs = Object.keys(e.restsAfter)
          .map(Number)
          .sort((a, b) => a - b)
          .map((i) => `${i}: ${e.restsAfter[i]}`)
          .join(', ');
        parts.push(`restsAfter: { ${rs} }`);
      }
      return `  ${k}: { ${parts.join(', ')} },`;
    })
    .join('\n');
  return `export const RHYTHM_EDITS = {\n${body}\n};\n`;
}

export default function App() {
  const [bpm, setBpm] = useState(SONG.defaultBpm);
  const [visualKey, setVisualKey] = useState(0);
  const reduced = usePrefersReducedMotion();

  // --- Rhythm editor state -------------------------------------------------
  const [editMode, setEditMode] = useState(false);
  const [editLine, setEditLine] = useState(0);
  const [showExport, setShowExport] = useState(false);
  // Per-line syllable-timing overrides: { [lineIndex]: { lead, syllableBeats } }.
  const [edits, setEdits] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(EDITS_KEY) || '{}') || {};
    } catch {
      return {};
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(EDITS_KEY, JSON.stringify(edits));
    } catch {
      /* storage unavailable — edits stay in memory */
    }
  }, [edits]);

  const lines = useMemo(() => attachStoryboard(SONG.lines), []);
  // Fold the live edits into the lines before segmenting so tuning is instant.
  const editedLines = useMemo(() => {
    if (!edits || !Object.keys(edits).length) return lines;
    return lines.map((line, i) =>
      edits[i]
        ? { ...line, visual: { ...line.visual, timing: { ...line.visual.timing, ...edits[i] } } }
        : line,
    );
  }, [lines, edits]);
  const { segments, lineToSegments } = useMemo(() => buildAllSegments(editedLines), [editedLines]);

  const {
    segment,
    segmentIndex,
    lineIndex,
    unitIndex,
    sourceWordIndex,
    wordIndexInSegment,
    segmentProgress,
    songProgress,
    isPlaying,
    setIsPlaying,
    seekToLine,
    nextLine,
    previousLine,
    restart,
    setLoopLine,
  } = useLyricTimeline({ segments, lineToSegments, bpm: clampBpm(bpm), initialPlaying: false });

  // Nudge the tempo by a fine step (kept clamped + rounded to 0.1).
  const stepBpm = useCallback((delta) => {
    setBpm((b) => clampBpm((parseFloat(b) || SONG.defaultBpm) + delta));
  }, []);

  // --- Rhythm editor: the current line as an ordered list of tiles — a leading
  // rest (when the line has a lead), then syllables with any rests between them.
  // Modelling the lead as an ordinary front rest lets a rest be dragged all the
  // way to the front and stay visible. Reflects live edits.
  const editSlots = useMemo(() => {
    const { items, lead } = lineTimingFrom(segments, lineToSegments, editLine);
    const slots = [];
    if (lead > 0) slots.push({ text: '', beat: lead, isRest: true });
    for (const it of items) slots.push({ text: it.text, beat: it.beat, isRest: it.isRest });
    return slots;
  }, [segments, lineToSegments, editLine]);
  const leadBeat = editSlots[0]?.isRest ? editSlots[0].beat : 0;
  const leadOffset = editSlots[0]?.isRest ? 1 : 0;
  // Which tile is lit right now — for the chip highlight (the front rest, if
  // any, shifts the syllable indices by one).
  const activeItem = useMemo(() => {
    if (!editMode || unitIndex < 0) return -1;
    const segIdxs = lineToSegments[editLine] ?? [];
    const pos = segIdxs.indexOf(segmentIndex);
    if (pos < 0) return -1;
    let n = unitIndex;
    for (let i = 0; i < pos; i += 1) n += segments[segIdxs[i]]?.units.length ?? 0;
    return n + leadOffset;
  }, [editMode, unitIndex, segmentIndex, editLine, segments, lineToSegments, leadOffset]);

  // Serialize the slot order back to storage (front rest → lead, others →
  // restsAfter). itemsToTiming with lead 0 does exactly that.
  const writeSlots = useCallback((slots) => {
    setEdits((prev) => ({ ...prev, [editLine]: itemsToTiming(slots, 0) }));
  }, [editLine]);
  const adjustItem = useCallback((i, delta) => {
    writeSlots(editSlots.map((s, k) => (k === i ? { ...s, beat: Math.max(0.125, round3(s.beat + delta)) } : s)));
  }, [editSlots, writeSlots]);
  // 리드 stepper edits the front rest (creating/removing it as needed).
  const adjustLead = useCallback((delta) => {
    const slots = editSlots.slice();
    if (slots[0]?.isRest) {
      const beat = round3(slots[0].beat + delta);
      if (beat <= 0) slots.shift();
      else slots[0] = { ...slots[0], beat };
    } else if (delta > 0) {
      slots.unshift({ text: '', beat: round3(delta), isRest: true });
    }
    writeSlots(slots);
  }, [editSlots, writeSlots]);
  // One button adds a rest at the end; it is then dragged into place.
  const addRest = useCallback(() => {
    writeSlots([...editSlots, { text: '', beat: 0.5, isRest: true }]);
  }, [editSlots, writeSlots]);
  const deleteItem = useCallback((i) => {
    writeSlots(editSlots.filter((_, k) => k !== i));
  }, [editSlots, writeSlots]);
  // Move a rest from index `from` to `to` (an index in the list with the rest
  // removed). Position 0 = the very front (folds into the line's lead).
  const moveRest = useCallback((from, to) => {
    const arr = editSlots.slice();
    const [moved] = arr.splice(from, 1);
    arr.splice(Math.min(arr.length, Math.max(0, to)), 0, moved);
    writeSlots(arr);
  }, [editSlots, writeSlots]);
  const resetLine = useCallback(() => {
    setEdits((prev) => {
      const next = { ...prev };
      delete next[editLine];
      return next;
    });
  }, [editLine]);

  const gotoEditLine = useCallback((delta) => {
    const next = (editLine + delta + TOTAL) % TOTAL;
    setEditLine(next);
    seekToLine(next);
    setLoopLine(next);
    setIsPlaying(true);
  }, [editLine, seekToLine, setLoopLine, setIsPlaying]);
  const enterEdit = useCallback(() => {
    setEditMode(true);
    setEditLine(lineIndex);
    seekToLine(lineIndex);
    setLoopLine(lineIndex);
    setIsPlaying(true);
  }, [lineIndex, seekToLine, setLoopLine, setIsPlaying]);
  const exitEdit = useCallback(() => {
    setEditMode(false);
    setShowExport(false);
    setLoopLine(null);
  }, [setLoopLine]);
  const copyExport = useCallback(() => {
    try {
      navigator.clipboard?.writeText(editsToModule(edits));
    } catch {
      /* clipboard blocked — the textarea is still selectable */
    }
  }, [edits]);
  const downloadExport = useCallback(() => {
    try {
      const blob = new Blob([editsToModule(edits)], { type: 'text/javascript' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'rhythmEdits.js';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      /* download unavailable */
    }
  }, [edits]);

  // A semantic event for the canvas: word-level cue → line cue (on word 0) →
  // generic "beat". The id changes per segment/word so repeats still register.
  const visualEvent = useMemo(() => {
    if (!segment) return null;
    const cue =
      segment.visual.wordCues?.[sourceWordIndex] ??
      (unitIndex === 0 ? segment.visual.cue : 'beat');
    // Keyed by WORD (not syllable) so the canvas still pulses once per word even
    // though the karaoke fill now advances syllable-by-syllable. `wordIndex` is
    // the segment-local word index the canvas uses to detect a line's start.
    return {
      id: `${segment.id}:${sourceWordIndex}:${cue}`,
      type: cue,
      intensity: segment.visual.intensity ?? 0.6,
      wordIndex: wordIndexInSegment,
      sourceWordIndex,
    };
  }, [segment, unitIndex, sourceWordIndex, wordIndexInSegment]);

  const fullRestart = useCallback(() => {
    restart();
    setVisualKey((k) => k + 1);
  }, [restart]);

  // Keyboard: space = play/pause, ←/→ = prev/next LINE, ↑/↓ = fine BPM
  // (±0.5, or ±0.1 with Shift), R = restart.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.code === 'ArrowRight') {
        if (editMode) gotoEditLine(1);
        else nextLine();
      } else if (e.code === 'ArrowLeft') {
        if (editMode) gotoEditLine(-1);
        else previousLine();
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        stepBpm(e.shiftKey ? 0.1 : 0.5);
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        stepBpm(e.shiftKey ? -0.1 : -0.5);
      } else if (e.code === 'KeyR') {
        fullRestart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setIsPlaying, nextLine, previousLine, fullRestart, stepBpm, editMode, gotoEditLine]);

  const onBpmBlur = (e) => setBpm(clampBpm(e.target.value));

  const otherLangs = segment
    ? GRID_LANGS.filter((c) => segment.t[c] && segment.t[c] !== segment.o)
    : [];
  // Hide the EN row when it would just repeat the sung line (English-sung
  // segments): compare letters only, and treat near-total overlap as a dupe.
  const norm = (s) => String(s ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const primaryEn = (() => {
    if (!segment?.t?.EN) return null;
    const nE = norm(segment.t.EN), nO = norm(segment.o);
    if (!nE || nE === nO) return null;
    if (nE.includes(nO) && nO.length >= nE.length * 0.6) return null;
    if (nO.includes(nE) && nE.length >= nO.length * 0.6) return null;
    return segment.t.EN;
  })();
  // English-only segments of mixed lines have a romanization identical to the
  // original — showing it would be a third copy of the same words.
  const showRoman = segment?.hasR && segment.r && segment.r !== segment.o;

  return (
    <div className="player-shell flex w-full items-center justify-center bg-black">
      <div className="relative flex h-[100dvh] w-full max-w-md flex-col overflow-hidden bg-slate-950 text-center select-none">
        <div className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-indigo-950 via-slate-950 to-black" />

        {/* --- Visualizer --- */}
        <div className="relative z-10 h-[32%] w-full flex-shrink-0">
          <ComeOverVisuals
            key={visualKey}
            isPlaying={isPlaying}
            scene={segment?.visual.scene ?? 'street'}
            sceneProgress={segmentProgress}
            transition={segment?.visual.transition ?? 'dissolve'}
            visualEvent={visualEvent}
            reducedMotion={reduced}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-b from-transparent to-slate-950" />
          <div className="pointer-events-none absolute left-4 top-4 text-left">
            <h1 className="text-lg font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              {SONG.title}
            </h1>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-amber-200/80">{SONG.artist}</p>
          </div>
        </div>

        {/* --- Lyrics (current display segment only) ---
            One keyed container for karaoke + subtitles: they can never fall out
            of sync, and the enter-only fade stays calm (no exit queueing, no
            upward pop) no matter how fast the user skips around. */}
        <motion.div
          key={segment?.id ?? 'none'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduced ? 0.001 : 0.3, ease: 'easeOut' }}
          className="relative z-10 flex min-h-0 flex-grow flex-col px-4 pt-2"
        >
          <div className="lyric-segment flex-shrink-0" style={{ textShadow: '0 4px 18px rgba(0,0,0,0.85)' }}>
            <div className="w-full">
                {segment && (
                  <>
                    <KaraokeLine
                      items={segment.units}
                      upTo={unitIndex}
                      color={SUNG}
                      dim="rgba(255,255,255,0.8)"
                      reduced={reduced}
                      fitKey={segment.o}
                      pick={(u) => u.text}
                      spaceBefore={unitSpace}
                      className="font-bold tracking-tight"
                      minPx={14}
                      maxPx={23}
                    />
                    {showRoman && (
                      <KaraokeLine
                        items={segment.words}
                        upTo={wordIndexInSegment}
                        color={SUNG_RO}
                        dim="rgba(255,255,255,0.4)"
                        reduced={reduced}
                        fitKey={segment.r}
                        pick={(w) => w.r}
                        spaceBefore={wordSpace}
                        className="mt-0.5 font-medium"
                        minPx={10}
                        maxPx={14}
                      />
                    )}
                    {primaryEn && (
                      <FitLine
                        text={primaryEn}
                        className="mt-1 text-white/85"
                        minPx={10}
                        maxPx={14}
                      />
                    )}
                  </>
                )}
            </div>
          </div>

          {/* Lower area: multi-language subtitles, OR the rhythm editor panel */}
          {editMode ? (
            <RhythmEditor
              lineIndex={editLine}
              items={editSlots}
              lead={leadBeat}
              activeItem={activeItem}
              edited={Boolean(edits[editLine])}
              editedCount={Object.keys(edits).length}
              isPlaying={isPlaying}
              onPrev={() => gotoEditLine(-1)}
              onNext={() => gotoEditLine(1)}
              onTogglePlay={() => setIsPlaying((p) => !p)}
              onAdjustLead={adjustLead}
              onAdjustItem={adjustItem}
              onAddRest={addRest}
              onDeleteItem={deleteItem}
              onMoveRest={moveRest}
              onReset={resetLine}
              onExport={() => setShowExport(true)}
            />
          ) : (
            <div className="no-scrollbar list-fade min-h-0 flex-1 overflow-y-auto border-t border-white/10 pt-1.5">
              <ul className="space-y-0.5 text-left">
                {otherLangs.map((code) => (
                  <li key={code} className="flex items-baseline gap-2">
                    <span className="w-8 flex-shrink-0 text-right text-[11px] font-bold text-amber-200/70">{code}</span>
                    <FitLine
                      text={segment.t[code]}
                      dir={RTL_LANGS.includes(code) ? 'rtl' : 'ltr'}
                      className="min-w-0 flex-1 text-white/85"
                      style={{ textAlign: 'left' }}
                      minPx={11}
                      maxPx={14}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>

        {/* --- Controls --- */}
        <div className="relative z-20 flex-shrink-0 px-5 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-1">
          <div className="mx-auto mb-1.5 flex max-w-sm items-center gap-2">
            <span className="w-8 text-right text-[11px] font-mono text-white/45">
              {String(lineIndex + 1).padStart(2, '0')}
            </span>
            <div className="h-1 flex-grow overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 to-amber-500"
                animate={{ width: `${songProgress * 100}%` }}
                transition={{ ease: 'easeOut', duration: 0.3 }}
              />
            </div>
            <span className="w-8 text-left text-[11px] font-mono text-white/45">{String(TOTAL).padStart(2, '0')}</span>
            <button
              type="button"
              onClick={editMode ? exitEdit : enterEdit}
              className={`flex flex-shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                editMode
                  ? 'border-amber-400/60 bg-amber-500/25 text-amber-100'
                  : 'border-white/15 bg-white/5 text-white/70 hover:bg-white/15 hover:text-white'
              }`}
              aria-label={editMode ? 'Exit rhythm editor' : 'Edit syllable rhythm'}
            >
              {editMode ? <X size={12} /> : <Pencil size={12} />}
              {editMode ? '완료' : '박자편집'}
            </button>
          </div>

          <div className="flex justify-center">
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/45 px-3.5 py-1 shadow-lg backdrop-blur-md">
              <button type="button" onClick={previousLine} className="touch-target text-white/70 transition-colors hover:text-white" aria-label="Previous line">
                <SkipBack size={19} />
              </button>
              <button type="button" onClick={() => setIsPlaying((p) => !p)} className="touch-target text-white transition-transform hover:scale-110" aria-label={isPlaying ? 'Pause' : 'Play'}>
                {isPlaying ? <Pause size={24} /> : <Play size={24} />}
              </button>
              <button type="button" onClick={nextLine} className="touch-target text-white/70 transition-colors hover:text-white" aria-label="Next line">
                <SkipForward size={19} />
              </button>
              <button type="button" onClick={fullRestart} className="touch-target text-white/70 transition-colors hover:text-white" aria-label="Restart">
                <RotateCcw size={17} />
              </button>
              <div className="mx-1 h-6 w-px bg-white/15" />
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => stepBpm(-0.5)}
                  className="flex h-7 w-6 items-center justify-center rounded-md text-white/60 transition-colors hover:bg-white/10 hover:text-white active:bg-white/20"
                  aria-label="Decrease tempo by 0.5 BPM"
                >
                  <Minus size={14} />
                </button>
                <input
                  type="number"
                  step="0.5"
                  inputMode="decimal"
                  value={bpm}
                  onChange={(e) => setBpm(e.target.value)}
                  onBlur={onBpmBlur}
                  className="w-11 bg-transparent text-center font-mono text-sm tabular-nums text-white focus:outline-none"
                  aria-label="Beats per minute"
                  title="Tempo ♩ = 95 BPM, from the official Come Over sheet music (B minor, 4/4). Fine-tune with − / +, by typing a decimal, or ↑ / ↓ (hold Shift for 0.1) to match the recording."
                />
                <button
                  type="button"
                  onClick={() => stepBpm(0.5)}
                  className="flex h-7 w-6 items-center justify-center rounded-md text-white/60 transition-colors hover:bg-white/10 hover:text-white active:bg-white/20"
                  aria-label="Increase tempo by 0.5 BPM"
                >
                  <Plus size={14} />
                </button>
                <span className="ml-0.5 text-[10px] font-medium uppercase tracking-wide text-white/40">bpm</span>
              </div>
            </div>
          </div>
        </div>

        {/* --- Rhythm export sheet --- */}
        {showExport && (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
            onClick={() => setShowExport(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-3.5 text-left shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-semibold text-white">리듬 내보내기</span>
                <button type="button" onClick={() => setShowExport(false)} className="text-white/60 hover:text-white" aria-label="Close">
                  <X size={16} />
                </button>
              </div>
              <p className="mb-2 text-[11px] leading-snug text-white/55">
                이 내용을 <code className="text-amber-200/80">src/data/rhythmEdits.js</code> 에 붙여넣으면 영구 저장됩니다. (또는 저에게 그대로 붙여주세요.)
              </p>
              <textarea
                readOnly
                value={editsToModule(edits)}
                onFocus={(e) => e.target.select()}
                className="no-scrollbar h-44 w-full resize-none rounded-md bg-black/50 p-2 font-mono text-[10px] leading-relaxed text-white/85 focus:outline-none"
              />
              <div className="mt-2.5 flex gap-2">
                <button type="button" onClick={copyExport} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-500/20 py-2 text-[12px] font-semibold text-amber-100 hover:bg-amber-500/30">
                  <Copy size={13} /> 복사
                </button>
                <button type="button" onClick={downloadExport} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/10 py-2 text-[12px] font-semibold text-white/85 hover:bg-white/20">
                  <Download size={13} /> 다운로드
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
