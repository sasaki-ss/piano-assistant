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
    ['major', ['7'], '7'],
    ['major', ['maj7'], 'maj7'],
    ['minor', ['7'], 'm7'],
    ['minor', ['maj7'], 'mMaj7'],
    ['dim', ['7'], 'dim7'],
    ['minor', ['flat5'], 'dim'],
    ['minor', ['flat5', '7'], 'm7b5'],
    ['minor', ['7', 'flat5'], 'm7b5'],
    ['major', ['ninth'], 'add9'],
    ['minor', ['ninth'], 'madd9'],
    ['minor', ['ninth', '7'], 'm9'],
    ['major', ['7', 'ninth'], '9'],
    ['major', ['ninth', '7'], '9'],
    ['major', ['maj7', 'ninth'], 'maj9'],
    ['minor', ['7', 'ninth'], 'm9'],
    ['major', ['sixth'], '6'],
    ['minor', ['sixth'], 'm6'],
  ] as const)('%s + %j = %s', (base, toggles, expected) => {
    expect(chordIdOf(build(base, toggles))).toBe(expected);
  });

  it.each([
    ['major', ['flat5']],
    ['major', ['7', 'sixth']],
    ['minor', ['ninth', 'maj7']],
    ['minor', ['ninth', 'flat5']],
    ['dim', ['ninth']],
    ['aug', ['ninth']],
    ['sus4', ['ninth']],
    ['dim', ['flat5']],
    ['dim', ['maj7']],
    ['aug', ['7']],
    ['sus4', ['7']],
    ['sus2', ['ninth']],
    ['major', ['sixth', 'ninth']],
    ['minor', ['flat5', '7', 'ninth']],
  ] as const)('一覧にない組み合わせは押せない: %s + %j', (base, toggles) => {
    expect(build(base, toggles)).toBeUndefined();
  });

  it('7 と maj7 はどちらか一方だけ点く', () => {
    const r = build('major', ['7', 'maj7']);
    expect(r && isToggleOn(r, 'maj7')).toBe(true);
    expect(r && isToggleOn(r, '7')).toBe(false);
    expect(chordIdOf(r)).toBe('maj7');
  });

  it('点いているトグルは消せる。作れない組み合わせになるなら 9 → 6 → ♭5 → 7 の順に外す', () => {
    expect(chordIdOf(build('minor', ['7', 'ninth', '7']))).toBe('madd9');
    expect(chordIdOf(build('minor', ['flat5', '7', '7']))).toBe('dim');
    expect(chordIdOf(build('major', ['maj7', 'ninth', 'maj7']))).toBe('add9');
    expect(chordIdOf(build('major', ['sixth', 'sixth']))).toBe('major');
  });

  it('基本和音を替えたとき、作れる組み合わせならトグルを残し、作れなければ順に外す', () => {
    const press = (from: ChordRecipe | undefined, base: ChordBase) => (from ? chordIdOf(pressBase(from, base)) : undefined);
    expect(press(build('minor', ['7']), 'major')).toBe('7');
    expect(press(build('minor', ['sixth']), 'major')).toBe('6');
    expect(press(build('minor', ['flat5', '7']), 'major')).toBe('7');
    expect(press(build('major', ['ninth']), 'minor')).toBe('madd9');
    expect(press(build('minor', ['ninth']), 'sus4')).toBe('sus4');
    expect(press(build('major', ['7', 'ninth']), 'dim')).toBe('dim7');
    expect(press(build('major', ['7']), 'sus4')).toBe('sus4');
    expect(press(build('major', ['maj7', 'ninth']), 'aug')).toBe('aug');
  });

  it('最初の状態から押せるボタンだけで すべての種類にたどり着け、途中で作れない状態にならない', () => {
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
