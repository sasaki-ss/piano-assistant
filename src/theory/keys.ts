import { chordKeyOffsets, spellChord, type ChordDefinition } from './chords';
import { pitchClass } from './notes';
import { spellScale, type ScaleDefinition } from './scales';
import { chooseChordRoot, chooseTonic, directionOf, keyLabel, keySignatureDirection } from './spelling';

/** C から 2 オクターブ上の E まで。ルート B の 9th（+14 半音）まで収まる */
export const KEYBOARD_KEY_COUNT = 29;

export type ScaleKeyRole = 'tonic' | 'tone' | 'none';

export interface ScaleKey {
  label: string;
  role: ScaleKeyRole;
}

export interface ChordKey {
  label: string;
  pressed: boolean;
}

function offsets(keyCount: number): number[] {
  return Array.from({ length: keyCount }, (_, i) => i);
}

/** 鍵盤の左端の C を 0 とした各鍵盤の表示。スケールはどのオクターブでも同じ音を光らせる */
export function scaleKeys(keyPitchClass: number, scale: ScaleDefinition, keyCount = KEYBOARD_KEY_COUNT): ScaleKey[] {
  const tonic = chooseTonic(keyPitchClass, scale.mode);
  const toneByPitchClass = new Map(spellScale(tonic, scale).map((n) => [pitchClass(n), n]));
  const direction = keySignatureDirection(tonic, scale.mode);
  return offsets(keyCount).map((offset) => {
    const pc = offset % 12;
    const tone = toneByPitchClass.get(pc);
    const role: ScaleKeyRole = !tone ? 'none' : pc === keyPitchClass ? 'tonic' : 'tone';
    return { label: keyLabel(pc, tone, direction), role };
  });
}

/** 押さえる鍵盤だけを構成音の綴りで書く。同じ音でも押さえない鍵盤は向きに合わせる */
export function chordKeys(rootPitchClass: number, chord: ChordDefinition, keyCount = KEYBOARD_KEY_COUNT): ChordKey[] {
  const notes = spellChord(chooseChordRoot(rootPitchClass, chord), chord);
  const toneByOffset = new Map(chordKeyOffsets(rootPitchClass, chord).map((offset, i) => [offset, notes[i]]));
  const direction = directionOf(notes);
  return offsets(keyCount).map((offset) => {
    const tone = toneByOffset.get(offset);
    return { label: keyLabel(offset % 12, tone, direction), pressed: tone !== undefined };
  });
}
