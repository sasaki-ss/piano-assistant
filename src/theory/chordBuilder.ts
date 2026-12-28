import { findChord, type ChordDefinition } from './chords';

export const CHORD_BASES = ['major', 'minor', 'dim', 'aug', 'sus2', 'sus4'] as const;
export type ChordBase = (typeof CHORD_BASES)[number];

export const CHORD_TOGGLES = ['flat5th', '7th', 'maj7th', '9th', '6th'] as const;
export type ChordToggle = (typeof CHORD_TOGGLES)[number];

export type Seventh = 'none' | '7th' | 'maj7th';

/** 基本和音と、オン/オフで重ねる音の組み合わせ */
export interface ChordRecipe {
  readonly base: ChordBase;
  readonly flat5: boolean;
  readonly seventh: Seventh;
  readonly ninth: boolean;
  readonly sixth: boolean;
}

function recipe(base: ChordBase, extra: Partial<Omit<ChordRecipe, 'base'>> = {}): ChordRecipe {
  return { base, flat5: false, seventh: 'none', ninth: false, sixth: false, ...extra };
}

/** 作れる組み合わせの一覧。同じコードに複数の組み合わせがあるときは先に書いた方が代表 */
const RECIPES: readonly (readonly [ChordRecipe, string])[] = [
  [recipe('major'), 'major'],
  [recipe('minor'), 'minor'],
  [recipe('dim'), 'dim'],
  [recipe('aug'), 'aug'],
  [recipe('sus2'), 'sus2'],
  [recipe('sus4'), 'sus4'],
  [recipe('major', { seventh: '7th' }), '7'],
  [recipe('major', { seventh: 'maj7th' }), 'maj7'],
  [recipe('minor', { seventh: '7th' }), 'm7'],
  // dim に足す 7 だけは短 7 度ではなく減 7 度（半音低い音）
  [recipe('dim', { seventh: '7th' }), 'dim7'],
  [recipe('minor', { flat5: true, seventh: '7th' }), 'm7b5'],
  [recipe('minor', { seventh: 'maj7th' }), 'mMaj7'],
  [recipe('major', { seventh: '7th', ninth: true }), '9'],
  [recipe('major', { seventh: 'maj7th', ninth: true }), 'maj9'],
  [recipe('minor', { seventh: '7th', ninth: true }), 'm9'],
  [recipe('major', { ninth: true }), 'add9'],
  [recipe('minor', { ninth: true }), 'madd9'],
  [recipe('major', { sixth: true }), '6'],
  [recipe('minor', { sixth: true }), 'm6'],
  [recipe('minor', { flat5: true }), 'dim'],
];

function sameRecipe(a: ChordRecipe, b: ChordRecipe): boolean {
  return (
    a.base === b.base && a.flat5 === b.flat5 && a.seventh === b.seventh && a.ninth === b.ninth && a.sixth === b.sixth
  );
}

export function resolveChord(r: ChordRecipe): ChordDefinition | undefined {
  const entry = RECIPES.find(([candidate]) => sameRecipe(candidate, r));
  return entry ? findChord(entry[1]) : undefined;
}

export function recipeOf(chordId: string): ChordRecipe {
  const entry = RECIPES.find(([, id]) => id === chordId);
  if (!entry) throw new Error(`no recipe for chord: ${chordId}`);
  return entry[0];
}

export function baseChord(base: ChordBase): ChordDefinition {
  const chord = resolveChord(recipe(base));
  if (!chord) throw new Error(`no chord for base: ${base}`);
  return chord;
}

export function isToggleOn(r: ChordRecipe, toggle: ChordToggle): boolean {
  switch (toggle) {
    case 'flat5th':
      return r.flat5;
    case '7th':
    case 'maj7th':
      return r.seventh === toggle;
    case '9th':
      return r.ninth;
    case '6th':
      return r.sixth;
  }
}

function flip(r: ChordRecipe, toggle: ChordToggle): ChordRecipe {
  switch (toggle) {
    case 'flat5th':
      return { ...r, flat5: !r.flat5 };
    case '7th':
    case 'maj7th':
      return { ...r, seventh: r.seventh === toggle ? 'none' : toggle };
    case '9th':
      return { ...r, ninth: !r.ninth };
    case '6th':
      return { ...r, sixth: !r.sixth };
  }
}

const STRIP_ORDER: readonly ((r: ChordRecipe) => ChordRecipe)[] = [
  (r) => ({ ...r, ninth: false }),
  (r) => ({ ...r, sixth: false }),
  (r) => ({ ...r, flat5: false }),
  (r) => ({ ...r, seventh: 'none' }),
];

/** 作れない組み合わせなら 9 → 6 → ♭5 → 7 の順に外す。基本和音だけなら必ず作れる */
function settle(r: ChordRecipe): ChordRecipe {
  let candidate = r;
  for (const strip of [(x: ChordRecipe) => x, ...STRIP_ORDER]) {
    candidate = strip(candidate);
    if (resolveChord(candidate)) return candidate;
  }
  return candidate;
}

/** トグルを押した後の組み合わせ。点ける操作で作れないコードになるなら押せない（undefined） */
export function pressToggle(r: ChordRecipe, toggle: ChordToggle): ChordRecipe | undefined {
  const next = flip(r, toggle);
  if (resolveChord(next)) return next;
  return isToggleOn(r, toggle) ? settle(next) : undefined;
}

export function pressBase(r: ChordRecipe, base: ChordBase): ChordRecipe {
  return settle({ ...r, base });
}
