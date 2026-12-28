import { describe, expect, it } from 'vitest';
import { CHORDS, chordKeyOffsets, chordName, findChord, spellChord } from '../src/theory/chords';
import {
  KEYBOARD_RANGE,
  degreeChord,
  degreeRoot,
  rangeOffsets,
  scaleKeys,
  scaleTones,
  whiteKeyCount,
} from '../src/theory/keys';
import { LETTERS, formatNote, isBlackKey, mod, note, pitchClass, type SpelledNote } from '../src/theory/notes';
import { SCALES, findScale, spellScale } from '../src/theory/scales';
import {
  PITCH_CLASSES,
  chooseChordRoot,
  chooseTonic,
  chordRootFromScaleTone,
  directionOf,
  keyLabel,
  pitchClassOptionLabel,
  toneLabel,
} from '../src/theory/spelling';

const names = (notes: readonly SpelledNote[]) => notes.map(formatNote);

describe('コード：要件書の表示例', () => {
  it.each([
    ['major', note('C'), 'C', ['C', 'E', 'G']],
    ['minor', note('C'), 'Cm', ['C', 'E♭', 'G']],
    ['maj7', note('C'), 'Cmaj7', ['C', 'E', 'G', 'B']],
    ['m6', note('F'), 'Fm6', ['F', 'A♭', 'C', 'D']],
  ] as const)('%s / %s', (id, root, name, expected) => {
    const chord = findChord(id);
    expect(chordName(root, chord)).toBe(name);
    expect(names(spellChord(root, chord))).toEqual(expected);
  });
});

describe('コード：ルート C の全タイプ', () => {
  const expected: Record<string, string[]> = {
    major: ['C', 'E', 'G'],
    minor: ['C', 'E♭', 'G'],
    dim: ['C', 'E♭', 'G♭'],
    aug: ['C', 'E', 'G♯'],
    '7': ['C', 'E', 'G', 'B♭'],
    maj7: ['C', 'E', 'G', 'B'],
    m7: ['C', 'E♭', 'G', 'B♭'],
    dim7: ['C', 'E♭', 'G♭', 'B♭♭'],
    m7b5: ['C', 'E♭', 'G♭', 'B♭'],
    mMaj7: ['C', 'E♭', 'G', 'B'],
    '9': ['C', 'E', 'G', 'B♭', 'D'],
    maj9: ['C', 'E', 'G', 'B', 'D'],
    m9: ['C', 'E♭', 'G', 'B♭', 'D'],
    add9: ['C', 'E', 'G', 'D'],
    madd9: ['C', 'E♭', 'G', 'D'],
    sus2: ['C', 'D', 'G'],
    sus4: ['C', 'F', 'G'],
    '6': ['C', 'E', 'G', 'A'],
    m6: ['C', 'E♭', 'G', 'A'],
  };

  it('要件書の 18 タイプと、後から足した madd9 がそろっている', () => {
    expect(CHORDS.map((c) => c.id).sort()).toEqual(Object.keys(expected).sort());
  });

  it.each(CHORDS.map((c) => [c.id, c] as const))('%s', (id, chord) => {
    expect(names(spellChord(note('C'), chord))).toEqual(expected[id]);
  });

  it('コード名はタイプ表の表記どおり（m7b5 は ♭ で書く）', () => {
    expect(CHORDS.map((c) => chordName(note('C'), c))).toEqual([
      'C', 'Cm', 'Cdim', 'Caug',
      'C7', 'Cmaj7', 'Cm7', 'Cdim7', 'Cm7♭5', 'CmMaj7',
      'C9', 'Cmaj9', 'Cm9', 'Cadd9', 'Cm(add9)',
      'Csus2', 'Csus4',
      'C6', 'Cm6',
    ]);
  });
});

describe('コード：押さえる鍵盤の位置', () => {
  it('9th はルートの 1 オクターブ上（+14 半音）に置く', () => {
    expect(chordKeyOffsets(0, findChord('9'))).toEqual([0, 4, 7, 10, 14]);
    expect(chordKeyOffsets(5, findChord('add9'))).toEqual([5, 9, 12, 19]);
    expect(chordKeyOffsets(0, findChord('madd9'))).toEqual([0, 3, 7, 14]);
    expect(chordKeyOffsets(11, findChord('maj9'))).toEqual([11, 15, 18, 22, 25]);
  });

  it('構成音の綴りと鍵盤の位置が同じ音を指す', () => {
    for (const pc of PITCH_CLASSES) {
      for (const chord of CHORDS) {
        const notes = spellChord(chooseChordRoot(pc, chord), chord);
        const offsets = chordKeyOffsets(pc, chord);
        notes.forEach((n, i) => expect(pitchClass(n)).toBe(mod(offsets[i], 12)));
      }
    }
  });
});

describe('コード：異名同音のルートの名前', () => {
  it.each([
    [1, 'major', 'D♭'],
    [1, 'minor', 'C♯m'],
    [1, 'dim7', 'C♯dim7'],
    [1, 'aug', 'D♭aug'],
    [1, '7', 'D♭7'],
    [1, 'mMaj7', 'C♯mMaj7'],
    [3, 'minor', 'E♭m'],
    [3, 'dim', 'D♯dim'],
    [3, 'dim7', 'D♯dim7'],
    [6, 'major', 'F♯'],
    [8, 'major', 'A♭'],
    [8, 'minor', 'G♯m'],
    [10, 'major', 'B♭'],
  ] as const)('鍵盤 %i の %s は %s', (pc, id, expected) => {
    const chord = findChord(id);
    expect(chordName(chooseChordRoot(pc, chord), chord)).toBe(expected);
  });
});

describe('スケール：主音の名前', () => {
  it('メジャー系', () => {
    expect(PITCH_CLASSES.map((pc) => formatNote(chooseTonic(pc, 'major')))).toEqual(
      ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'],
    );
  });

  it('マイナー系', () => {
    expect(PITCH_CLASSES.map((pc) => formatNote(chooseTonic(pc, 'minor')))).toEqual(
      ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'],
    );
  });
});

describe('スケール：4 種 × 12 キーの構成音', () => {
  const cases = SCALES.flatMap((scale) => PITCH_CLASSES.map((pc) => [scale, pc] as const));

  it.each(cases)('%o / 鍵盤 %i', (scale, pc) => {
    const tonic = chooseTonic(pc, scale.mode);
    const notes = spellScale(tonic, scale);
    const start = LETTERS.indexOf(tonic.letter);
    expect(notes.map((n) => n.letter)).toEqual(LETTERS.map((_, i) => LETTERS[(start + i) % 7]));
    expect(notes.map(pitchClass)).toEqual(scale.intervals.map((s) => mod(pc + s, 12)));
  });

  it.each([
    ['major', 0, ['C', 'D', 'E', 'F', 'G', 'A', 'B']],
    ['major', 6, ['F♯', 'G♯', 'A♯', 'B', 'C♯', 'D♯', 'E♯']],
    ['major', 1, ['D♭', 'E♭', 'F', 'G♭', 'A♭', 'B♭', 'C']],
    ['natural-minor', 9, ['A', 'B', 'C', 'D', 'E', 'F', 'G']],
    ['natural-minor', 1, ['C♯', 'D♯', 'E', 'F♯', 'G♯', 'A', 'B']],
    ['harmonic-minor', 8, ['G♯', 'A♯', 'B', 'C♯', 'D♯', 'E', 'F♯♯']],
    ['harmonic-minor', 2, ['D', 'E', 'F', 'G', 'A', 'B♭', 'C♯']],
    ['harmonic-minor', 3, ['E♭', 'F', 'G♭', 'A♭', 'B♭', 'C♭', 'D']],
    ['melodic-minor', 9, ['A', 'B', 'C', 'D', 'E', 'F♯', 'G♯']],
  ] as const)('%s / 鍵盤 %i', (id, pc, expected) => {
    const scale = findScale(id);
    expect(names(spellScale(chooseTonic(pc, scale.mode), scale))).toEqual(expected);
  });
});

describe('鍵盤の音名', () => {
  it('コードは構成音に ♭ があれば ♭ 向き', () => {
    expect(directionOf(spellChord(note('C'), findChord('minor')))).toBe('flat');
    expect(directionOf(spellChord(note('C'), findChord('major')))).toBe('sharp');
  });

  it('白鍵は綴りに関係なく幹音名', () => {
    expect(toneLabel(5, note('E', 1))).toBe('F');
    expect(toneLabel(1, note('D', -1))).toBe('D♭');
    expect(keyLabel(5, note('E', 1), 'sharp')).toBe('F');
    expect(keyLabel(9, note('B', -2), 'flat')).toBe('A');
    expect(keyLabel(0, undefined, 'flat')).toBe('C');
  });

  it('光っている黒鍵は構成音の綴り、光っていない黒鍵は向きに合わせる', () => {
    expect(keyLabel(1, note('C', 1), 'flat')).toBe('C♯');
    expect(keyLabel(1, undefined, 'flat')).toBe('D♭');
    expect(keyLabel(1, undefined, 'sharp')).toBe('C♯');
  });

  it('G メジャーの 7 度の F♯dim7：押さえない上の F♯ は、♭ 向きに合わせて G♭ と書く', () => {
    const keys = new Map(degreeChord(7, findScale('major'), 6, findChord('dim7')).keys.map((k) => [k.offset, k]));
    expect(keys.get(18)).toEqual({ offset: 18, label: 'F♯', pressed: true });
    expect(keys.get(27)).toEqual({ offset: 27, label: 'E♭', pressed: true });
    expect(keys.get(30)).toEqual({ offset: 30, label: 'G♭', pressed: false });
  });

  it('選択肢の名前は異名同音を併記する', () => {
    expect(pitchClassOptionLabel(0)).toBe('C');
    expect(pitchClassOptionLabel(1)).toBe('C♯/D♭');
    expect(pitchClassOptionLabel(10)).toBe('A♯/B♭');
  });
});

describe('鍵盤の範囲', () => {
  it('スケールとコードで共通。C から 3 オクターブ上の C まで（白鍵 22 本）', () => {
    expect(KEYBOARD_RANGE).toEqual({ first: 0, last: 36 });
    expect(whiteKeyCount(KEYBOARD_RANGE)).toBe(22);
  });

  it('どのキーでも、主音から 1 オクターブ上の主音までが鍵盤に収まる', () => {
    for (const pc of PITCH_CLASSES) {
      expect(pc).toBeGreaterThanOrEqual(KEYBOARD_RANGE.first);
      expect(pc + 12).toBeLessThanOrEqual(KEYBOARD_RANGE.last);
    }
  });

  it('F スケールの C・D・E のコードは F より上で押さえる', () => {
    const fMajor = findScale('major');
    const pressedOf = (degree: number) =>
      degreeChord(5, fMajor, degree, findChord('major')).keys.filter((k) => k.pressed).map((k) => k.offset);
    expect(pressedOf(0)).toEqual([5, 9, 12]);
    expect(pressedOf(4)).toEqual([12, 16, 19]);
    expect(pressedOf(5)).toEqual([14, 18, 21]);
    expect(pressedOf(6)).toEqual([16, 20, 23]);
  });
});

describe('鍵盤の音名と光り方：全組合せを約束の規則と突き合わせる', () => {
  const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const unlitName = (pc: number, flat: boolean) => (flat ? FLAT_NAMES : SHARP_NAMES)[pc];

  it('コード：ルートはスケールの鍵盤のその度数の位置。押さえる鍵盤だけ光り、黒鍵は押さえていれば構成音の綴り、それ以外は構成音に ♭ があれば ♭', () => {
    for (const scale of SCALES) {
      for (const keyPc of PITCH_CLASSES) {
        const scaleOffsets = new Set(scaleKeys(keyPc, scale).filter((k) => k.role !== 'none').map((k) => k.offset));
        const range = KEYBOARD_RANGE;
        for (let degree = 0; degree < 7; degree++) {
          for (const chord of CHORDS) {
            const { root, notes, keys } = degreeChord(keyPc, scale, degree, chord);
            const rootOffset = keyPc + scale.intervals[degree];
            const where = `${scale.id} ${keyPc} ${degree + 1}度 ${chord.id}`;
            expect(scaleOffsets.has(rootOffset), where).toBe(true);
            expect(mod(rootOffset, 12), where).toBe(pitchClass(root));
            const pressed = new Map(chordKeyOffsets(rootOffset, chord).map((o, i) => [o, formatNote(notes[i])]));
            const flat = notes.some((n) => n.accidental < 0);
            expect(keys.map((k) => k.offset), where).toEqual(rangeOffsets(range));
            expect([...pressed.keys()].every((o) => o <= range.last), where).toBe(true);
            for (const key of keys) {
              const keyPc = key.offset % 12;
              const expected = isBlackKey(keyPc) ? (pressed.get(key.offset) ?? unlitName(keyPc, flat)) : SHARP_NAMES[keyPc];
              expect({ where, ...key }).toEqual({ where, offset: key.offset, label: expected, pressed: pressed.has(key.offset) });
            }
          }
        }
      }
    }
  });

  it('スケール：主音から 1 オクターブ上の主音までの構成音だけ光り、両端の主音は別扱い。音名は光る鍵盤だけに出し、黒鍵は構成音の綴り', () => {
    for (const scale of SCALES) {
      for (const pc of PITCH_CLASSES) {
        const tones = new Map(scaleTones(pc, scale).map((n) => [pitchClass(n), formatNote(n)]));
        const keys = scaleKeys(pc, scale);
        expect(keys.map((k) => k.offset)).toEqual(rangeOffsets(KEYBOARD_RANGE));
        for (const key of keys) {
          const keyPc = key.offset % 12;
          const inOctave = key.offset >= pc && key.offset <= pc + 12;
          const tone = inOctave ? tones.get(keyPc) : undefined;
          const expectedLabel = tone === undefined ? '' : isBlackKey(keyPc) ? tone : SHARP_NAMES[keyPc];
          const expectedRole = tone === undefined ? 'none' : keyPc === pc ? 'tonic' : 'tone';
          expect(key).toEqual({ offset: key.offset, label: expectedLabel, role: expectedRole });
        }
      }
    }
  });
});

describe('コードのルートはスケールの音と同じ綴り', () => {
  it.each([
    ['D♭ メジャーの 4 度は G♭', 'major', 1, 3, 'major', 'G♭', ['G♭', 'B♭', 'D♭']],
    ['F♯ メジャーの 7 度は E♯', 'major', 6, 6, 'dim', 'E♯dim', ['E♯', 'G♯', 'B']],
    ['G メジャーの 7 度は F♯', 'major', 7, 6, 'm7b5', 'F♯m7♭5', ['F♯', 'A', 'C', 'E']],
    ['C マイナーの 6 度は A♭', 'natural-minor', 0, 5, 'maj7', 'A♭maj7', ['A♭', 'C', 'E♭', 'G']],
    ['三重 ♭ が出るときは今までの規則（E♭ マイナーの C♭ に dim7 → Bdim7）', 'natural-minor', 3, 5, 'dim7', 'Bdim7', ['B', 'D', 'F', 'A♭']],
    ['三重 ♭ が出なければスケールの綴り（E♭ マイナーの C♭ → C♭）', 'natural-minor', 3, 5, 'major', 'C♭', ['C♭', 'E♭', 'G♭']],
  ] as const)('%s', (_, scaleId, keyPc, degree, chordId, name, expected) => {
    const chord = findChord(chordId);
    const root = degreeRoot(keyPc, findScale(scaleId), degree, chord);
    expect(chordName(root, chord)).toBe(name);
    expect(names(spellChord(root, chord))).toEqual(expected);
  });

  it('E♯dim の鍵盤：白鍵の E♯ は F と書いて光らせる', () => {
    const keys = new Map(degreeChord(6, findScale('major'), 6, findChord('dim')).keys.map((k) => [k.offset, k]));
    expect(keys.get(17)).toEqual({ offset: 17, label: 'F', pressed: true });
    expect(keys.get(20)).toEqual({ offset: 20, label: 'G♯', pressed: true });
    expect(keys.get(23)).toEqual({ offset: 23, label: 'B', pressed: true });
  });

  it('全スケール・全キー・全度数・全コード：音の高さは保ち、綴りはスケールと同じ。三重 ♯・♭ が出るときだけ今までの規則', () => {
    const withinDouble = (notes: readonly SpelledNote[]) => notes.every((n) => Math.abs(n.accidental) <= 2);
    for (const scale of SCALES) {
      for (const keyPc of PITCH_CLASSES) {
        scaleTones(keyPc, scale).forEach((tone, degree) => {
          for (const chord of CHORDS) {
            const root = degreeRoot(keyPc, scale, degree, chord);
            const expected = withinDouble(spellChord(tone, chord)) ? tone : chooseChordRoot(pitchClass(tone), chord);
            const where = `${scale.id} ${keyPc} ${degree + 1}度 ${chord.id}`;
            expect(formatNote(root), where).toBe(formatNote(expected));
            expect(pitchClass(root), where).toBe(pitchClass(tone));
            expect(withinDouble(spellChord(root, chord)), where).toBe(true);
          }
        });
      }
    }
  });

  it('スケールの綴りから外れるのは三重 ♯・♭ を避けるときだけ', () => {
    const tone = note('C', -1);
    expect(chordRootFromScaleTone(tone, findChord('major'))).toEqual(tone);
    expect(formatNote(chordRootFromScaleTone(tone, findChord('dim7')))).toBe('B');
  });
});
