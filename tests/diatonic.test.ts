import { describe, expect, it } from 'vitest';
import { AUG_MAJ7, CHORDS, chordName, spellChord } from '../src/theory/chords';
import { diatonicChords } from '../src/theory/diatonic';
import { scaleTones } from '../src/theory/keys';
import { formatNote, note } from '../src/theory/notes';
import { SCALES, findScale } from '../src/theory/scales';
import { PITCH_CLASSES } from '../src/theory/spelling';

function chordNames(scaleId: string, keyPitchClass: number) {
  const chords = diatonicChords(scaleTones(keyPitchClass, findScale(scaleId)));
  return {
    triads: chords.map((c) => chordName(c.root, c.triad)),
    sevenths: chords.map((c) => chordName(c.root, c.seventh)),
  };
}

describe('ダイアトニックコード：C を主音にした 4 スケール', () => {
  it.each([
    [
      'major',
      ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'],
      ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7♭5'],
    ],
    [
      'natural-minor',
      ['Cm', 'Ddim', 'E♭', 'Fm', 'Gm', 'A♭', 'B♭'],
      ['Cm7', 'Dm7♭5', 'E♭maj7', 'Fm7', 'Gm7', 'A♭maj7', 'B♭7'],
    ],
    [
      'harmonic-minor',
      ['Cm', 'Ddim', 'E♭aug', 'Fm', 'G', 'A♭', 'Bdim'],
      ['CmMaj7', 'Dm7♭5', 'E♭augMaj7', 'Fm7', 'G7', 'A♭maj7', 'Bdim7'],
    ],
    [
      'melodic-minor',
      ['Cm', 'Dm', 'E♭aug', 'F', 'G', 'Adim', 'Bdim'],
      ['CmMaj7', 'Dm7', 'E♭augMaj7', 'F7', 'G7', 'Am7♭5', 'Bm7♭5'],
    ],
  ] as const)('%s', (scaleId, triads, sevenths) => {
    expect(chordNames(scaleId, 0)).toEqual({ triads, sevenths });
  });
});

describe('ダイアトニックコード：♯・♭ の多いキー', () => {
  it.each([
    [
      'major',
      5,
      ['F', 'Gm', 'Am', 'B♭', 'C', 'Dm', 'Edim'],
      ['Fmaj7', 'Gm7', 'Am7', 'B♭maj7', 'C7', 'Dm7', 'Em7♭5'],
    ],
    [
      'major',
      6,
      ['F♯', 'G♯m', 'A♯m', 'B', 'C♯', 'D♯m', 'E♯dim'],
      ['F♯maj7', 'G♯m7', 'A♯m7', 'Bmaj7', 'C♯7', 'D♯m7', 'E♯m7♭5'],
    ],
    [
      'natural-minor',
      3,
      ['E♭m', 'Fdim', 'G♭', 'A♭m', 'B♭m', 'C♭', 'D♭'],
      ['E♭m7', 'Fm7♭5', 'G♭maj7', 'A♭m7', 'B♭m7', 'C♭maj7', 'D♭7'],
    ],
    [
      'harmonic-minor',
      8,
      ['G♯m', 'A♯dim', 'Baug', 'C♯m', 'D♯', 'E', 'F♯♯dim'],
      ['G♯mMaj7', 'A♯m7♭5', 'BaugMaj7', 'C♯m7', 'D♯7', 'Emaj7', 'F♯♯dim7'],
    ],
  ] as const)('%s / 鍵盤 %i', (scaleId, keyPitchClass, triads, sevenths) => {
    expect(chordNames(scaleId, keyPitchClass)).toEqual({ triads, sevenths });
  });
});

describe('ダイアトニックコード：全スケール・全キー', () => {
  const cases = SCALES.flatMap((scale) => PITCH_CLASSES.map((pc) => [scale.id, pc, scale] as const));

  it.each(cases)('%s / 鍵盤 %i：構成音はスケールの音を 3 度ずつ積んだもので、綴りもスケールと同じ', (_id, pc, scale) => {
    const tones = scaleTones(pc, scale);
    const chords = diatonicChords(tones);
    expect(chords).toHaveLength(7);
    chords.forEach((chord, i) => {
      const stacked = [0, 2, 4, 6].map((step) => formatNote(tones[(i + step) % 7]));
      expect(formatNote(chord.root)).toBe(stacked[0]);
      expect(spellChord(chord.root, chord.triad).map(formatNote)).toEqual(stacked.slice(0, 3));
      expect(spellChord(chord.root, chord.seventh).map(formatNote)).toEqual(stacked);
    });
  });

  it('コード側の一覧（CHORDS）に無いのは augMaj7 だけで、ハーモニック・メロディックマイナーの 3 度のセブンスにだけ出る', () => {
    const outside = SCALES.flatMap((scale) =>
      PITCH_CLASSES.flatMap((pc) =>
        diatonicChords(scaleTones(pc, scale)).flatMap((chord, i) =>
          [chord.triad, chord.seventh]
            .filter((c) => !CHORDS.includes(c))
            .map((c) => `${scale.id} ${i + 1}度 ${c.id}`),
        ),
      ),
    );
    const expected = ['harmonic-minor', 'melodic-minor'].flatMap((id) =>
      PITCH_CLASSES.map(() => `${id} 3度 augMaj7`),
    );
    expect(outside).toEqual(expected);
  });

  it('augMaj7 は aug に長 7 度を足した和音', () => {
    const root = note('E', -1);
    expect(spellChord(root, AUG_MAJ7).map(formatNote)).toEqual(['E♭', 'G', 'B', 'D']);
    expect(chordName(root, AUG_MAJ7)).toBe('E♭augMaj7');
  });
});
