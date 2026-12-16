import { KEYBOARD_KEY_COUNT, scaleKeys, type ScaleKeyRole } from '../theory/keys';
import { formatNote, type SpelledNote } from '../theory/notes';
import { SCALES, findScale, spellScale } from '../theory/scales';
import { PITCH_CLASSES, chooseTonic, pitchClassOptionLabel } from '../theory/spelling';
import { el, selectField } from './dom';
import { renderKeyboard, type KeyHighlight } from './keyboard';

const HIGHLIGHT_BY_ROLE: Readonly<Record<ScaleKeyRole, KeyHighlight>> = {
  tonic: 'strong',
  tone: 'normal',
  none: 'none',
};

/** onScaleChange は表示を更新するたびに、そのスケールの構成音（1 度から順）を受け取る */
export function createScaleView(onScaleChange: (tones: readonly SpelledNote[]) => void): HTMLElement {
  const state = { keyPitchClass: 0, scaleId: SCALES[0].id };

  const section = el('section', 'view view--scale');
  const header = el('div', 'view__header');
  header.append(
    el('h2', 'view__title', 'スケール'),
    selectField(
      'キー',
      PITCH_CLASSES.map((pc) => ({ value: String(pc), label: pitchClassOptionLabel(pc) })),
      String(state.keyPitchClass),
      (value) => {
        state.keyPitchClass = Number(value);
        render();
      },
    ),
    selectField(
      'スケール',
      SCALES.map((s) => ({ value: s.id, label: s.name })),
      state.scaleId,
      (value) => {
        state.scaleId = value;
        render();
      },
    ),
  );
  const keyboardHost = el('div', 'keyboard');
  const degreeList = el('ol', 'degrees');
  section.append(header, keyboardHost, degreeList);

  function render(): void {
    const scale = findScale(state.scaleId);
    const tonic = chooseTonic(state.keyPitchClass, scale.mode);
    const notes = spellScale(tonic, scale);
    const keys = scaleKeys(state.keyPitchClass, scale, KEYBOARD_KEY_COUNT);

    keyboardHost.replaceChildren(
      renderKeyboard({
        keyCount: keys.length,
        ariaLabel: `${formatNote(tonic)} ${scale.name}: ${notes.map(formatNote).join('・')}`,
        keyAt: (offset) => ({ label: keys[offset].label, highlight: HIGHLIGHT_BY_ROLE[keys[offset].role] }),
      }),
    );

    degreeList.replaceChildren(
      ...notes.map((n, i) => {
        const item = el('li', i === 0 ? 'degree degree--tonic' : 'degree');
        item.append(el('span', 'degree__number', `${i + 1}度`), el('span', 'degree__name', formatNote(n)));
        return item;
      }),
    );
    onScaleChange(notes);
  }

  render();
  return section;
}
