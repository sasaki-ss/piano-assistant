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
  type ChordRecipe,
  type ChordToggle,
} from '../theory/chordBuilder';
import { chordName } from '../theory/chords';
import { KEYBOARD_RANGE, degreeChord, degreeRoot, scaleTones } from '../theory/keys';
import { formatNote } from '../theory/notes';
import type { ScaleDefinition } from '../theory/scales';
import { el } from './dom';
import { renderKeyboard } from './keyboard';

const TOGGLE_LABELS: Readonly<Record<ChordToggle, string>> = {
  flat5th: '♭5',
  '7th': '7',
  maj7th: 'maj7',
  '9th': '9',
  '6th': '6',
};

const SCALE_DEGREE_COUNT = 7;

export interface ChordView {
  element: HTMLElement;
  /** スケールビューで選んでいるキーとスケール。ルートはその何度の音かで覚える */
  setScale: (keyPitchClass: number, scale: ScaleDefinition) => void;
}

interface ChordState {
  degree: number;
  recipe: ChordRecipe;
  scale?: { keyPitchClass: number; definition: ScaleDefinition };
}

export function createChordView(): ChordView {
  const state: ChordState = { degree: 0, recipe: recipeOf('major') };

  const section = el('section', 'view view--chord');
  const header = el('div', 'view__header');
  const current = el('p', 'chord-current');
  header.append(el('h2', 'view__title', 'コード'), current);

  const rootButtons: HTMLButtonElement[] = [];
  const rootRow = el('div', 'preset-group__buttons');
  for (let degree = 0; degree < SCALE_DEGREE_COUNT; degree++) {
    const button = el('button', 'preset');
    button.type = 'button';
    button.addEventListener('click', () => {
      state.degree = degree;
      render();
    });
    rootButtons.push(button);
    rootRow.append(button);
  }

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

  const rootGroup = el('div', 'preset-group');
  rootGroup.append(el('span', 'preset-group__label', 'ルート'), rootRow);
  const baseGroup = el('div', 'preset-group');
  baseGroup.append(el('span', 'preset-group__label', '基本和音'), baseRow);
  const toggleGroup = el('div', 'preset-group');
  toggleGroup.append(el('span', 'preset-group__label', '追加・変化'), toggleRow);
  const presets = el('div', 'presets');
  presets.append(rootGroup, baseGroup, toggleGroup);

  const keyboardHost = el('div', 'keyboard');
  section.append(header, presets, keyboardHost);

  function render(): void {
    // スケールビューから最初のスケールが届くまでは描かない
    if (!state.scale) return;
    const { keyPitchClass, definition: scale } = state.scale;

    scaleTones(keyPitchClass, scale).forEach((tone, degree) => {
      rootButtons[degree].textContent = formatNote(tone);
      rootButtons[degree].setAttribute('aria-pressed', String(degree === state.degree));
    });
    for (const [base, button] of baseButtons) {
      const chord = baseChord(base);
      button.textContent = chordName(degreeRoot(keyPitchClass, scale, state.degree, chord), chord);
      button.setAttribute('aria-pressed', String(state.recipe.base === base));
    }
    for (const [toggle, button] of toggleButtons) {
      button.setAttribute('aria-pressed', String(isToggleOn(state.recipe, toggle)));
      button.disabled = pressToggle(state.recipe, toggle) === undefined;
    }

    const chord = resolveChord(state.recipe);
    if (!chord) throw new Error('作れない組み合わせの状態になった');
    const { root, notes, keys } = degreeChord(keyPitchClass, scale, state.degree, chord);
    const name = chordName(root, chord);
    const toneText = notes.map(formatNote).join('・');
    const keyByOffset = new Map(keys.map((key) => [key.offset, key]));

    current.replaceChildren(el('strong', 'chord-current__name', name), el('span', 'chord-current__tones', toneText));

    keyboardHost.replaceChildren(
      renderKeyboard({
        range: KEYBOARD_RANGE,
        ariaLabel: `${name}: ${toneText}`,
        keyAt: (offset) => {
          const key = keyByOffset.get(offset);
          return { label: key?.label ?? '', highlight: key?.pressed ? 'normal' : 'none' };
        },
      }),
    );
  }

  return {
    element: section,
    setScale: (keyPitchClass, definition) => {
      state.scale = { keyPitchClass, definition };
      render();
    },
  };
}
