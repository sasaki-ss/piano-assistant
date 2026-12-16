import { CHORDS, CHORD_CATEGORIES, chordName, findChord, spellChord } from '../theory/chords';
import { KEYBOARD_KEY_COUNT, chordKeys } from '../theory/keys';
import { formatNote } from '../theory/notes';
import { PITCH_CLASSES, chooseChordRoot, pitchClassOptionLabel } from '../theory/spelling';
import { el, selectField } from './dom';
import { renderKeyboard } from './keyboard';

export function createChordView(): HTMLElement {
  const state = { rootPitchClass: 0, chordId: CHORDS[0].id };

  const section = el('section', 'view view--chord');
  const header = el('div', 'view__header');
  const current = el('p', 'chord-current');
  header.append(
    el('h2', 'view__title', 'コード'),
    selectField(
      'ルート',
      PITCH_CLASSES.map((pc) => ({ value: String(pc), label: pitchClassOptionLabel(pc) })),
      String(state.rootPitchClass),
      (value) => {
        state.rootPitchClass = Number(value);
        render();
      },
    ),
    current,
  );

  const presets = el('div', 'presets');
  const buttons = new Map<string, HTMLButtonElement>();
  for (const category of CHORD_CATEGORIES) {
    const group = el('div', 'preset-group');
    const row = el('div', 'preset-group__buttons');
    for (const chord of CHORDS.filter((c) => c.category === category)) {
      const button = el('button', 'preset');
      button.type = 'button';
      button.addEventListener('click', () => {
        state.chordId = chord.id;
        render();
      });
      buttons.set(chord.id, button);
      row.append(button);
    }
    group.append(el('span', 'preset-group__label', category), row);
    presets.append(group);
  }

  const keyboardHost = el('div', 'keyboard');
  section.append(header, presets, keyboardHost);

  function render(): void {
    for (const chord of CHORDS) {
      const button = buttons.get(chord.id);
      if (!button) continue;
      button.textContent = chordName(chooseChordRoot(state.rootPitchClass, chord), chord);
      button.setAttribute('aria-pressed', String(chord.id === state.chordId));
    }

    const chord = findChord(state.chordId);
    const root = chooseChordRoot(state.rootPitchClass, chord);
    const name = chordName(root, chord);
    const toneText = spellChord(root, chord).map(formatNote).join('・');
    const keys = chordKeys(state.rootPitchClass, chord, KEYBOARD_KEY_COUNT);

    current.replaceChildren(el('strong', 'chord-current__name', name), el('span', 'chord-current__tones', toneText));

    keyboardHost.replaceChildren(
      renderKeyboard({
        keyCount: keys.length,
        ariaLabel: `${name}: ${toneText}`,
        keyAt: (offset) => ({ label: keys[offset].label, highlight: keys[offset].pressed ? 'normal' : 'none' }),
      }),
    );
  }

  render();
  return section;
}
