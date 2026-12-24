import { AUG_MAJ7, CHORDS, type ChordDefinition } from './chords';
import { mod, pitchClass, type SpelledNote } from './notes';

export interface DiatonicChord {
  root: SpelledNote;
  triad: ChordDefinition;
  seventh: ChordDefinition;
}

const CANDIDATES: readonly ChordDefinition[] = [...CHORDS, AUG_MAJ7];
const STACKED_DEGREES = [1, 3, 5, 7] as const;

/** 度数が 1・3・5（・7）の種類だけを候補にするので、半音数が重なっても sus・6・add9 は選ばれない */
function findStackedThirds(semitones: readonly number[]): ChordDefinition {
  const chord = CANDIDATES.find(
    (c) =>
      c.tones.length === semitones.length &&
      c.tones.every((t, i) => t.degree === STACKED_DEGREES[i] && t.semitones === semitones[i]),
  );
  if (!chord) throw new Error(`no stacked-thirds chord for semitones: ${semitones.join(',')}`);
  return chord;
}

/** スケールの 7 音それぞれをルートにして、スケールの音を 3 度ずつ積んだ 3 和音とセブンス */
export function diatonicChords(scaleTones: readonly SpelledNote[]): DiatonicChord[] {
  return scaleTones.map((root, i) => {
    const semitones = [0, 2, 4, 6].map((step) =>
      mod(pitchClass(scaleTones[(i + step) % scaleTones.length]) - pitchClass(root), 12),
    );
    return { root, triad: findStackedThirds(semitones.slice(0, 3)), seventh: findStackedThirds(semitones) };
  });
}
