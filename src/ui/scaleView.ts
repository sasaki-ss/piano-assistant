import { chordName } from '../theory/chords';
import { diatonicChords } from '../theory/diatonic';
import { KEYBOARD_RANGE, scaleKeys, scaleTones, type ScaleKeyRole } from '../theory/keys';
import { formatNote } from '../theory/notes';
import { SCALES, findScale, type ScaleDefinition } from '../theory/scales';
import { PITCH_CLASSES, pitchClassOptionLabel } from '../theory/spelling';
import { el, selectField } from './dom';
import { renderKeyboard, type KeyHighlight } from './keyboard';

const HIGHLIGHT_BY_ROLE: Readonly<Record<ScaleKeyRole, KeyHighlight>> = {
  tonic: 'strong',
  tone: 'normal',
  none: 'none',
};

function legendItem(highlight: KeyHighlight, text: string): HTMLLIElement {
  const item = el('li', 'legend__item');
  item.append(el('span', `legend__swatch legend__swatch--${highlight}`), text);
  return item;
}

/** onScaleChange は表示を更新するたびに、選ばれているキーとスケールを受け取る */
export function createScaleView(onScaleChange: (keyPitchClass: number, scale: ScaleDefinition) => void): HTMLElement {
  const state = { keyPitchClass: 0, scaleId: SCALES[0].id };

  const section = el('section', 'view view--scale');
  const header = el('div', 'view__header');
  const legend = el('ul', 'legend');
  legend.append(legendItem('strong', 'ルート音'), legendItem('normal', 'スケールの音'));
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
    legend,
  );
  const keyboardHost = el('div', 'keyboard');
  const degreeList = el('ol', 'degrees');
  section.append(header, keyboardHost, degreeList);

  function render(): void {
    const scale = findScale(state.scaleId);
    const notes = scaleTones(state.keyPitchClass, scale);
    const keys = new Map(scaleKeys(state.keyPitchClass, scale).map((key) => [key.offset, key]));

    keyboardHost.replaceChildren(
      renderKeyboard({
        range: KEYBOARD_RANGE,
        ariaLabel: `${formatNote(notes[0])} ${scale.name}: ${notes.map(formatNote).join('・')}`,
        keyAt: (offset) => {
          const key = keys.get(offset);
          return { label: key?.label ?? '', highlight: key ? HIGHLIGHT_BY_ROLE[key.role] : 'none' };
        },
      }),
    );

    degreeList.replaceChildren(
      ...diatonicChords(notes).map((chord, i) => {
        const item = el('li', i === 0 ? 'degree degree--tonic' : 'degree');
        item.append(
          el('span', 'degree__number', `${i + 1}度`),
          el('span', 'degree__name', chordName(chord.root, chord.triad)),
          el('span', 'degree__seventh', chordName(chord.root, chord.seventh)),
        );
        return item;
      }),
    );
    onScaleChange(state.keyPitchClass, scale);
  }

  render();
  return section;
}
