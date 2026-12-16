import { spellInterval, type SpelledNote } from './notes';

export type Mode = 'major' | 'minor';

export interface ScaleDefinition {
  id: string;
  name: string;
  /** 主音からの半音数。i 番目が (i + 1) 度 */
  intervals: readonly number[];
  /** 調号（♯ 系か ♭ 系か）と主音の名前を決めるときに基準にする調 */
  mode: Mode;
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11] as const;
const NATURAL_MINOR = [0, 2, 3, 5, 7, 8, 10] as const;

/** 調号の基準になる音階。ハーモニック・メロディックマイナーの調号はナチュラルマイナーと同じ */
export const SIGNATURE_INTERVALS: Record<Mode, readonly number[]> = {
  major: MAJOR,
  minor: NATURAL_MINOR,
};

export const SCALES: readonly ScaleDefinition[] = [
  { id: 'major', name: 'メジャー', intervals: MAJOR, mode: 'major' },
  { id: 'natural-minor', name: 'ナチュラルマイナー', intervals: NATURAL_MINOR, mode: 'minor' },
  { id: 'harmonic-minor', name: 'ハーモニックマイナー', intervals: [0, 2, 3, 5, 7, 8, 11], mode: 'minor' },
  // 上行形のみ
  { id: 'melodic-minor', name: 'メロディックマイナー', intervals: [0, 2, 3, 5, 7, 9, 11], mode: 'minor' },
];

export function findScale(id: string): ScaleDefinition {
  const scale = SCALES.find((s) => s.id === id);
  if (!scale) throw new Error(`unknown scale: ${id}`);
  return scale;
}

export function spellDegrees(tonic: SpelledNote, intervals: readonly number[]): SpelledNote[] {
  return intervals.map((semitones, i) => spellInterval(tonic, semitones, i + 1));
}

export function spellScale(tonic: SpelledNote, scale: ScaleDefinition): SpelledNote[] {
  return spellDegrees(tonic, scale.intervals);
}
