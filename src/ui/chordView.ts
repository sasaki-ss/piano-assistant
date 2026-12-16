import {
  CHORD_BASES,
  CHORD_TOGGLES,
  baseChord,
  isToggleOn,
  pressBase,
  pressToggle,
  recipeOf,
  resolveChord,
  type ChordBase,
  type ChordToggle,
} from '../theory/chordBuilder';
import { chordName, spellChord } from '../theory/chords';
import { KEYBOARD_KEY_COUNT, chordKeys } from '../theory/keys';
import { formatNote } from '../theory/notes';
import { PITCH_CLASSES, chooseChordRoot, pitchClassOptionLabel } from '../theory/spelling';
import { el, selectField } from './dom';
import { renderKeyboard } from './keyboard';

const TOGGLE_LABELS: Readonly<Record<ChordToggle, string>> = {
  flat5: '♭5',
  '7': '7',
  maj7: 'maj7',
  ninth: '9',
  sixth: '6',
};

export function createChordView(): HTMLElement {
  const state = { rootPitchClass: 0, recipe: recipeOf('major') };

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

  const baseButtons = new Map<ChordBase, HTMLButtonElement>();
  const baseRow = el('div', 'preset-group__buttons');
  for (const base of CHORD_BASES) {
    const button = el('button', 'preset');
    button.type = 'button';
    button.addEventListener('click', () => {
      state.recipe = pressBase(state.recipe, base);
      render();
    });
    baseButtons.set(base, button);
    baseRow.append(button);
  }

  const toggleButtons = new Map<ChordToggle, HTMLButtonElement>();
  const toggleRow = el('div', 'preset-group__buttons');
  for (const toggle of CHORD_TOGGLES) {
    const button = el('button', 'preset preset--toggle', TOGGLE_LABELS[toggle]);
    button.type = 'button';
    button.addEventListener('click', () => {
      const next = pressToggle(state.recipe, toggle);
      if (!next) return;
      state.recipe = next;
      render();
    });
    toggleButtons.set(toggle, button);
    toggleRow.append(button);
  }

  const baseGroup = el('div', 'preset-group');
  baseGroup.append(el('span', 'preset-group__label', '基本和音'), baseRow);
  const toggleGroup = el('div', 'preset-group');
  toggleGroup.append(el('span', 'preset-group__label', '追加・変化'), toggleRow);
  const presets = el('div', 'presets');
  presets.append(baseGroup, toggleGroup);

  const keyboardHost = el('div', 'keyboard');
  section.append(header, presets, keyboardHost);

  function render(): void {
    for (const [base, button] of baseButtons) {
      const chord = baseChord(base);
      button.textContent = chordName(chooseChordRoot(state.rootPitchClass, chord), chord);
      button.setAttribute('aria-pressed', String(state.recipe.base === base));
    }
    for (const [toggle, button] of toggleButtons) {
      button.setAttribute('aria-pressed', String(isToggleOn(state.recipe, toggle)));
      button.disabled = pressToggle(state.recipe, toggle) === undefined;
    }

    const chord = resolveChord(state.recipe);
    if (!chord) throw new Error('作れない組み合わせの状態になった');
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
