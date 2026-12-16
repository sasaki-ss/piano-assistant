export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
export type Letter = (typeof LETTERS)[number];

const NATURAL_PITCH_CLASS: Record<Letter, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const BLACK_PITCH_CLASSES = new Set([1, 3, 6, 8, 10]);

/** 綴られた音名。accidental は ♯ 1 つを +1、♭ 1 つを -1 とした変化量 */
export interface SpelledNote {
  letter: Letter;
  accidental: number;
}

export function note(letter: Letter, accidental = 0): SpelledNote {
  return { letter, accidental };
}

export function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

/** C を 0 とした 0〜11 の音の高さ（オクターブ違いは同じ値） */
export function pitchClass(n: SpelledNote): number {
  return mod(NATURAL_PITCH_CLASS[n.letter] + n.accidental, 12);
}

export function isBlackKey(pc: number): boolean {
  return BLACK_PITCH_CLASSES.has(mod(pc, 12));
}

/** 白鍵の幹音名。黒鍵には幹音名が無いので undefined */
export function naturalLetterOf(pc: number): Letter | undefined {
  return LETTERS.find((letter) => NATURAL_PITCH_CLASS[letter] === mod(pc, 12));
}

/** アルファベットは度数から、変化記号は半音数との差から決まる */
export function spellInterval(root: SpelledNote, semitones: number, degree: number): SpelledNote {
  const letter = LETTERS[mod(LETTERS.indexOf(root.letter) + degree - 1, 7)];
  const target = mod(pitchClass(root) + semitones, 12);
  const accidental = mod(target - NATURAL_PITCH_CLASS[letter] + 6, 12) - 6;
  return { letter, accidental };
}

export function formatNote(n: SpelledNote): string {
  const symbol = n.accidental > 0 ? '♯' : '♭';
  return n.letter + symbol.repeat(Math.abs(n.accidental));
}
