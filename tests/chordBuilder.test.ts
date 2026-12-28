import { describe, expect, it } from 'vitest';
import {
  CHORD_BASES,
  CHORD_TOGGLES,
  isToggleOn,
  pressBase,
  pressToggle,
  recipeOf,
  resolveChord,
  type ChordBase,
  type ChordRecipe,
  type ChordToggle,
} from '../src/theory/chordBuilder';
import { CHORDS } from '../src/theory/chords';

const INITIAL = recipeOf('major');

/** 最初の状態から基本和音を押し、トグルを順に押した結果。押せないボタンがあれば undefined */
function build(base: ChordBase, toggles: readonly ChordToggle[]): ChordRecipe | undefined {
  let r: ChordRecipe | undefined = pressBase(INITIAL, base);
  for (const toggle of toggles) {
    if (!r) return undefined;
    r = pressToggle(r, toggle);
  }
  return r;
}

const chordIdOf = (r: ChordRecipe | undefined) => (r ? resolveChord(r)?.id : undefined);

describe('コードの組み立て：基本和音＋トグル', () => {
  it('すべての種類に組み合わせがあり、その組み合わせから元のコードに戻る', () => {
    for (const chord of CHORDS) {
      expect(resolveChord(recipeOf(chord.id))?.id).toBe(chord.id);
    }
  });

  it.each([
    ['major', [], 'major'],
    ['minor', [], 'minor'],
    ['dim', [], 'dim'],
    ['aug', [], 'aug'],
    ['sus2', [], 'sus2'],
    ['sus4', [], 'sus4'],
    ['major', ['7th'], '7'],
    ['major', ['maj7th'], 'maj7'],
    ['minor', ['7th'], 'm7'],
    ['minor', ['maj7th'], 'mMaj7'],
    ['dim', ['7th'], 'dim7'],
    ['minor', ['flat5th'], 'dim'],
    ['minor', ['flat5th', '7th'], 'm7b5'],
    ['minor', ['7th', 'flat5th'], 'm7b5'],
    ['major', ['9th'], 'add9'],
    ['minor', ['9th'], 'madd9'],
    ['minor', ['9th', '7th'], 'm9'],
    ['major', ['7th', '9th'], '9'],
    ['major', ['9th', '7th'], '9'],
    ['major', ['maj7th', '9th'], 'maj9'],
    ['minor', ['7th', '9th'], 'm9'],
    ['major', ['6th'], '6'],
    ['minor', ['6th'], 'm6'],
  ] as const)('%s + %j = %s', (base, toggles, expected) => {
    expect(chordIdOf(build(base, toggles))).toBe(expected);
  });

  it.each([
    ['major', ['flat5th']],
    ['major', ['7th', '6th']],
    ['minor', ['9th', 'maj7th']],
    ['minor', ['9th', 'flat5th']],
    ['dim', ['9th']],
    ['aug', ['9th']],
    ['sus4', ['9th']],
    ['dim', ['flat5th']],
    ['dim', ['maj7th']],
    ['aug', ['7th']],
    ['sus4', ['7th']],
    ['sus2', ['9th']],
    ['major', ['6th', '9th']],
    ['minor', ['flat5th', '7th', '9th']],
  ] as const)('一覧にない組み合わせは押せない: %s + %j', (base, toggles) => {
    expect(build(base, toggles)).toBeUndefined();
  });

  it('7 と maj7 はどちらか一方だけ点く', () => {
    const r = build('major', ['7th', 'maj7th']);
    expect(r && isToggleOn(r, 'maj7th')).toBe(true);
    expect(r && isToggleOn(r, '7th')).toBe(false);
    expect(chordIdOf(r)).toBe('maj7');
  });

  it('点いているトグルは消せる。作れない組み合わせになるなら 9 → 6 → ♭5 → 7 の順に外す', () => {
    expect(chordIdOf(build('minor', ['7th', '9th', '7th']))).toBe('madd9');
    expect(chordIdOf(build('minor', ['flat5th', '7th', '7th']))).toBe('dim');
    expect(chordIdOf(build('major', ['maj7th', '9th', 'maj7th']))).toBe('add9');
    expect(chordIdOf(build('major', ['6th', '6th']))).toBe('major');
  });

  it('基本和音を替えたとき、作れる組み合わせならトグルを残し、作れなければ順に外す', () => {
    const press = (from: ChordRecipe | undefined, base: ChordBase) => (from ? chordIdOf(pressBase(from, base)) : undefined);
    expect(press(build('minor', ['7th']), 'major')).toBe('7');
    expect(press(build('minor', ['6th']), 'major')).toBe('6');
    expect(press(build('minor', ['flat5th', '7th']), 'major')).toBe('7');
    expect(press(build('major', ['9th']), 'minor')).toBe('madd9');
    expect(press(build('minor', ['9th']), 'sus4')).toBe('sus4');
    expect(press(build('major', ['7th', '9th']), 'dim')).toBe('dim7');
    expect(press(build('major', ['7th']), 'sus4')).toBe('sus4');
    expect(press(build('major', ['maj7th', '9th']), 'aug')).toBe('aug');
  });

  it('最初の状態から押せるボタンだけですべての種類にたどり着け、途中で作れない状態にならない', () => {
    const key = (r: ChordRecipe) => JSON.stringify(r);
    const seen = new Map<string, ChordRecipe>([[key(INITIAL), INITIAL]]);
    const queue: ChordRecipe[] = [INITIAL];
    while (queue.length > 0) {
      const r = queue.shift() as ChordRecipe;
      const nexts = [
        ...CHORD_BASES.map((base) => pressBase(r, base)),
        ...CHORD_TOGGLES.map((toggle) => pressToggle(r, toggle)),
      ];
      for (const next of nexts) {
        if (!next || seen.has(key(next))) continue;
        expect(resolveChord(next)).toBeDefined();
        seen.set(key(next), next);
        queue.push(next);
      }
    }
    const reached = new Set([...seen.values()].map((r) => resolveChord(r)?.id));
    expect([...reached].sort()).toEqual(CHORDS.map((c) => c.id).sort());
  });
});
