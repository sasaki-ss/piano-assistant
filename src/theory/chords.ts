import { formatNote, spellInterval, type SpelledNote } from './notes';
import type { Mode } from './scales';

export const CHORD_CATEGORIES = ['基本和音', 'セブンス', 'ナインス', 'サスペンデッド', 'シックス'] as const;
export type ChordCategory = (typeof CHORD_CATEGORIES)[number];

export interface ChordTone {
  /** ルートからの半音数。オクターブを超える音（9th = 14）もそのまま持つ */
  semitones: number;
  /** ルートを 1 とした度数。音名のアルファベットを決める */
  degree: number;
}

export interface ChordDefinition {
  id: string;
  category: ChordCategory;
  /** コード名でルート音名の後ろに付く文字 */
  suffix: string;
  tones: readonly ChordTone[];
}

function tones(...pairs: [semitones: number, degree: number][]): ChordTone[] {
  return pairs.map(([semitones, degree]) => ({ semitones, degree }));
}

export const CHORDS: readonly ChordDefinition[] = [
  { id: 'major', category: '基本和音', suffix: '', tones: tones([0, 1], [4, 3], [7, 5]) },
  { id: 'minor', category: '基本和音', suffix: 'm', tones: tones([0, 1], [3, 3], [7, 5]) },
  { id: 'dim', category: '基本和音', suffix: 'dim', tones: tones([0, 1], [3, 3], [6, 5]) },
  { id: 'aug', category: '基本和音', suffix: 'aug', tones: tones([0, 1], [4, 3], [8, 5]) },
  { id: '7', category: 'セブンス', suffix: '7', tones: tones([0, 1], [4, 3], [7, 5], [10, 7]) },
  { id: 'maj7', category: 'セブンス', suffix: 'maj7', tones: tones([0, 1], [4, 3], [7, 5], [11, 7]) },
  { id: 'm7', category: 'セブンス', suffix: 'm7', tones: tones([0, 1], [3, 3], [7, 5], [10, 7]) },
  { id: 'dim7', category: 'セブンス', suffix: 'dim7', tones: tones([0, 1], [3, 3], [6, 5], [9, 7]) },
  { id: 'm7b5', category: 'セブンス', suffix: 'm7b5', tones: tones([0, 1], [3, 3], [6, 5], [10, 7]) },
  { id: 'mMaj7', category: 'セブンス', suffix: 'mMaj7', tones: tones([0, 1], [3, 3], [7, 5], [11, 7]) },
  { id: '9', category: 'ナインス', suffix: '9', tones: tones([0, 1], [4, 3], [7, 5], [10, 7], [14, 9]) },
  { id: 'maj9', category: 'ナインス', suffix: 'maj9', tones: tones([0, 1], [4, 3], [7, 5], [11, 7], [14, 9]) },
  { id: 'm9', category: 'ナインス', suffix: 'm9', tones: tones([0, 1], [3, 3], [7, 5], [10, 7], [14, 9]) },
  { id: 'add9', category: 'ナインス', suffix: 'add9', tones: tones([0, 1], [4, 3], [7, 5], [14, 9]) },
  { id: 'sus2', category: 'サスペンデッド', suffix: 'sus2', tones: tones([0, 1], [2, 2], [7, 5]) },
  { id: 'sus4', category: 'サスペンデッド', suffix: 'sus4', tones: tones([0, 1], [5, 4], [7, 5]) },
  { id: '6', category: 'シックス', suffix: '6', tones: tones([0, 1], [4, 3], [7, 5], [9, 6]) },
  { id: 'm6', category: 'シックス', suffix: 'm6', tones: tones([0, 1], [3, 3], [7, 5], [9, 6]) },
];

export function findChord(id: string): ChordDefinition {
  const chord = CHORDS.find((c) => c.id === id);
  if (!chord) throw new Error(`unknown chord: ${id}`);
  return chord;
}

export function spellChord(root: SpelledNote, chord: ChordDefinition): SpelledNote[] {
  return chord.tones.map((t) => spellInterval(root, t.semitones, t.degree));
}

export function chordName(root: SpelledNote, chord: ChordDefinition): string {
  return formatNote(root) + chord.suffix;
}

/** 短 3 度を含めば minor、それ以外（長 3 度・3 度なし）は major */
export function chordMode(chord: ChordDefinition): Mode {
  return chord.tones.some((t) => t.degree === 3 && t.semitones === 3) ? 'minor' : 'major';
}

/** 基本形の押鍵位置。ルート直下の C を 0 とした半音数 */
export function chordKeyOffsets(rootPitchClass: number, chord: ChordDefinition): number[] {
  return chord.tones.map((t) => rootPitchClass + t.semitones);
}
