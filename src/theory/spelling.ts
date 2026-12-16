// 異名同音（C♯ と D♭ など）をどちらで書くかの決まり。表記の見た目調整はこのファイルで行う
import { chordMode, spellChord, type ChordDefinition } from './chords';
import { formatNote, isBlackKey, naturalLetterOf, note, pitchClass, type SpelledNote } from './notes';
import { SIGNATURE_INTERVALS, spellDegrees, type Mode } from './scales';

/** 鍵盤の 12 音それぞれについて、主音・ルートとして使う名前の候補 */
const CANDIDATES: readonly (readonly SpelledNote[])[] = [
  [note('C')],
  [note('C', 1), note('D', -1)],
  [note('D')],
  [note('D', 1), note('E', -1)],
  [note('E')],
  [note('F')],
  [note('F', 1), note('G', -1)],
  [note('G')],
  [note('G', 1), note('A', -1)],
  [note('A')],
  [note('A', 1), note('B', -1)],
  [note('B')],
];

/** 調の候補の読みにくさが同じになったときに使う名前（E♭ マイナー / D♯ マイナー、F♯ メジャー / G♭ メジャー） */
const KEY_TIE_BREAK: Readonly<Record<number, SpelledNote>> = {
  1: note('D', -1),
  3: note('E', -1),
  6: note('F', 1),
  8: note('A', -1),
  10: note('B', -1),
};

export type AccidentalDirection = 'sharp' | 'flat';

export const PITCH_CLASSES: readonly number[] = CANDIDATES.map((_, pc) => pc);

/** キー・ルートの選択肢に出す名前（例: "C♯/D♭"） */
export function pitchClassOptionLabel(pc: number): string {
  return CANDIDATES[pc].map(formatNote).join('/');
}

/** ダブル♯/♭ と、白鍵に変化記号が付く綴り（E♯・B♯・C♭・F♭）は読みにくいので重くする */
function noteCost(n: SpelledNote): number {
  const size = Math.abs(n.accidental);
  if (size >= 2) return size + 1;
  if (size === 1 && !isBlackKey(pitchClass(n))) return 1.5;
  return size;
}

function spellingCost(notes: readonly SpelledNote[]): number {
  return notes.reduce((sum, n) => sum + noteCost(n), 0);
}

/** 候補の中から、綴った結果が読みやすい方を選ぶ */
function chooseCandidate(
  pc: number,
  spell: (candidate: SpelledNote) => SpelledNote[],
  tieBreak: () => SpelledNote,
): SpelledNote {
  const candidates = CANDIDATES[pc];
  if (candidates.length === 1) return candidates[0];
  const [a, b] = candidates;
  const costA = spellingCost(spell(a));
  const costB = spellingCost(spell(b));
  if (costA < costB) return a;
  if (costB < costA) return b;
  return tieBreak();
}

/** 主音の名前。調号（メジャー / ナチュラルマイナー）の ♯・♭ が少ない方を選ぶ */
export function chooseTonic(pc: number, mode: Mode): SpelledNote {
  return chooseCandidate(
    pc,
    (tonic) => spellDegrees(tonic, SIGNATURE_INTERVALS[mode]),
    () => KEY_TIE_BREAK[pc],
  );
}

/** コードのルートの名前。構成音の ♯・♭ が少ない方を選び、同じならその 3 度に合う調の名前を使う */
export function chooseChordRoot(pc: number, chord: ChordDefinition): SpelledNote {
  return chooseCandidate(
    pc,
    (root) => spellChord(root, chord),
    () => chooseTonic(pc, chordMode(chord)),
  );
}

export function directionOf(notes: readonly SpelledNote[]): AccidentalDirection {
  return notes.some((n) => n.accidental < 0) ? 'flat' : 'sharp';
}

/** スケールの構成音をルートにするときはスケールと同じ綴り。ただし三重 ♯・♭ が出るコードとスケール外の音は読みやすい方 */
export function chordRootIn(pc: number, chord: ChordDefinition, scaleTones: readonly SpelledNote[]): SpelledNote {
  const inScale = scaleTones.find((n) => pitchClass(n) === pc);
  if (inScale && spellChord(inScale, chord).every((n) => Math.abs(n.accidental) <= 2)) return inScale;
  return chooseChordRoot(pc, chord);
}

/** 白鍵は常に幹音名、黒鍵は構成音の綴り */
export function toneLabel(pc: number, tone: SpelledNote): string {
  return naturalLetterOf(pc) ?? formatNote(tone);
}

/** 構成音でない黒鍵は向きに合わせて ♯ か ♭ */
export function keyLabel(pc: number, tone: SpelledNote | undefined, direction: AccidentalDirection): string {
  if (tone) return toneLabel(pc, tone);
  const natural = naturalLetterOf(pc);
  if (natural) return natural;
  const [sharp, flat] = CANDIDATES[pc];
  return formatNote(direction === 'flat' ? flat : sharp);
}
