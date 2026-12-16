import { CHORDS, chordKeyOffsets, spellChord, type ChordDefinition } from './chords';
import { isBlackKey, pitchClass, type SpelledNote } from './notes';
import { SCALES, spellScale, type ScaleDefinition } from './scales';
import { chooseTonic, chordRootFromScaleTone, directionOf, keyLabel, toneLabel } from './spelling';

/** 鍵盤の範囲。offset は一番低い C を 0 とした半音数で、両端は白鍵 */
export interface KeyRange {
  readonly first: number;
  readonly last: number;
}

export type ScaleKeyRole = 'tonic' | 'tone' | 'none';

export interface ScaleKey {
  offset: number;
  label: string;
  role: ScaleKeyRole;
}

export interface ChordKey {
  offset: number;
  label: string;
  pressed: boolean;
}

export interface DegreeChord {
  root: SpelledNote;
  notes: SpelledNote[];
  keys: ChordKey[];
}

const HIGHEST_KEY = 11;
const HIGHEST_SCALE_DEGREE = Math.max(...SCALES.flatMap((s) => s.intervals));
const HIGHEST_CHORD_TONE = Math.max(...CHORDS.flatMap((c) => c.tones.map((t) => t.semitones)));

const whiteAtOrAbove = (offset: number) => (isBlackKey(offset) ? offset + 1 : offset);

export function rangeOffsets({ first, last }: KeyRange): number[] {
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

export function whiteKeyCount(range: KeyRange): number {
  return rangeOffsets(range).filter((offset) => !isBlackKey(offset)).length;
}

/** スケールとコードで共通の鍵盤。C から、一番高いキーの一番高い度数に 9th まで積んでも収まる所まで */
export const KEYBOARD_RANGE: KeyRange = {
  first: 0,
  last: whiteAtOrAbove(HIGHEST_KEY + HIGHEST_SCALE_DEGREE + HIGHEST_CHORD_TONE),
};

export function scaleTones(keyPitchClass: number, scale: ScaleDefinition): SpelledNote[] {
  return spellScale(chooseTonic(keyPitchClass, scale.mode), scale);
}

/** 一番低いオクターブの主音から 1 オクターブ上の主音までの構成音だけを光らせ、音名もそこにだけ出す */
export function scaleKeys(keyPitchClass: number, scale: ScaleDefinition): ScaleKey[] {
  const toneByPitchClass = new Map(scaleTones(keyPitchClass, scale).map((n) => [pitchClass(n), n]));
  return rangeOffsets(KEYBOARD_RANGE).map((offset) => {
    const pc = offset % 12;
    const inOctave = offset >= keyPitchClass && offset <= keyPitchClass + 12;
    const tone = inOctave ? toneByPitchClass.get(pc) : undefined;
    if (!tone) return { offset, label: '', role: 'none' };
    return { offset, label: toneLabel(pc, tone), role: pc === keyPitchClass ? 'tonic' : 'tone' };
  });
}

/** degree は 0 始まり（0 が 1 度） */
export function degreeRoot(keyPitchClass: number, scale: ScaleDefinition, degree: number, chord: ChordDefinition): SpelledNote {
  const tone = scaleTones(keyPitchClass, scale)[degree];
  if (!tone) throw new RangeError(`スケールに ${degree + 1} 度の音がない`);
  return chordRootFromScaleTone(tone, chord);
}

/** ルートはスケールの鍵盤でのその度数の位置に置き、構成音を上へ積む。押さえない鍵盤の黒鍵は構成音の向きに合わせる */
export function degreeChord(keyPitchClass: number, scale: ScaleDefinition, degree: number, chord: ChordDefinition): DegreeChord {
  const root = degreeRoot(keyPitchClass, scale, degree, chord);
  const notes = spellChord(root, chord);
  const rootOffset = keyPitchClass + scale.intervals[degree];
  const toneByOffset = new Map(chordKeyOffsets(rootOffset, chord).map((offset, i) => [offset, notes[i]]));
  const direction = directionOf(notes);
  const keys = rangeOffsets(KEYBOARD_RANGE).map((offset) => {
    const tone = toneByOffset.get(offset);
    return { offset, label: keyLabel(offset % 12, tone, direction), pressed: tone !== undefined };
  });
  return { root, notes, keys };
}
