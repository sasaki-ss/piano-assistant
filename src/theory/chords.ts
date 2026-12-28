import { formatNote, spellInterval, type SpelledNote } from './notes';
import type { Mode } from './scales';

export interface ChordTone {
  /** ルートからの半音数。オクターブを超える音（9th = 14）もそのまま持つ */
  semitones: number;
  /** ルートを 1 とした度数。音名のアルファベットを決める */
  degree: number;
}

export interface ChordDefinition {
  id: string;
  /** コード名でルート音名の後ろに付く文字 */
  suffix: string;
  tones: readonly ChordTone[];
}

function tones(...pairs: [semitones: number, degree: number][]): ChordTone[] {
  return pairs.map(([semitones, degree]) => ({ semitones, degree }));
}

export const CHORDS: readonly ChordDefinition[] = [
  { id: 'major', suffix: '', tones: tones([0, 1], [4, 3], [7, 5]) },
  { id: 'minor', suffix: 'm', tones: tones([0, 1], [3, 3], [7, 5]) },
  { id: 'dim', suffix: 'dim', tones: tones([0, 1], [3, 3], [6, 5]) },
  { id: 'aug', suffix: 'aug', tones: tones([0, 1], [4, 3], [8, 5]) },
  { id: '7', suffix: '7', tones: tones([0, 1], [4, 3], [7, 5], [10, 7]) },
  { id: 'maj7', suffix: 'maj7', tones: tones([0, 1], [4, 3], [7, 5], [11, 7]) },
  { id: 'm7', suffix: 'm7', tones: tones([0, 1], [3, 3], [7, 5], [10, 7]) },
  { id: 'dim7', suffix: 'dim7', tones: tones([0, 1], [3, 3], [6, 5], [9, 7]) },
  { id: 'm7b5', suffix: 'm7♭5', tones: tones([0, 1], [3, 3], [6, 5], [10, 7]) },
  { id: 'mMaj7', suffix: 'mMaj7', tones: tones([0, 1], [3, 3], [7, 5], [11, 7]) },
  { id: '9', suffix: '9', tones: tones([0, 1], [4, 3], [7, 5], [10, 7], [14, 9]) },
  { id: 'maj9', suffix: 'maj9', tones: tones([0, 1], [4, 3], [7, 5], [11, 7], [14, 9]) },
  { id: 'm9', suffix: 'm9', tones: tones([0, 1], [3, 3], [7, 5], [10, 7], [14, 9]) },
  { id: 'add9', suffix: 'add9', tones: tones([0, 1], [4, 3], [7, 5], [14, 9]) },
  { id: 'madd9', suffix: 'm(add9)', tones: tones([0, 1], [3, 3], [7, 5], [14, 9]) },
  { id: 'sus2', suffix: 'sus2', tones: tones([0, 1], [2, 2], [7, 5]) },
  { id: 'sus4', suffix: 'sus4', tones: tones([0, 1], [5, 4], [7, 5]) },
  { id: '6', suffix: '6', tones: tones([0, 1], [4, 3], [7, 5], [9, 6]) },
  { id: 'm6', suffix: 'm6', tones: tones([0, 1], [3, 3], [7, 5], [9, 6]) },
];

/** aug に長 7 度を足した和音。ハーモニック・メロディックマイナーの 3 度のダイアトニックコードにだけ出るので、コード側の一覧（CHORDS）には入れない */
export const AUG_MAJ7: ChordDefinition = {
  id: 'augMaj7',
  suffix: 'augMaj7',
  tones: tones([0, 1], [4, 3], [8, 5], [11, 7]),
};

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

/** 基本形の押鍵位置。ルートの位置に各構成音の半音数を足す */
export function chordKeyOffsets(rootOffset: number, chord: ChordDefinition): number[] {
  return chord.tones.map((t) => rootOffset + t.semitones);
}
