import { isBlackKey } from '../theory/notes';

const WHITE_WIDTH = 24;
const WHITE_HEIGHT = 104;
const BLACK_WIDTH = 14;
const LONG_LABEL_PADDING = 3;
const BLACK_HEIGHT = 66;
const STROKE_MARGIN = 1;

const WHITE_INDEX: Readonly<Record<number, number>> = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };
/** 黒鍵の中心（白鍵何本分か）。実際のピアノと同じく C〜E を 5 等分、F〜B を 7 等分した位置 */
const BLACK_CENTER: Readonly<Record<number, number>> = { 1: 0.9, 3: 2.1, 6: 3.857, 8: 5, 10: 6.143 };

export type KeyHighlight = 'none' | 'normal' | 'strong';

export interface KeyView {
  label: string;
  highlight: KeyHighlight;
}

export interface KeyboardProps {
  keyCount: number;
  ariaLabel: string;
  /** offset は鍵盤の左端の C を 0 とした半音数 */
  keyAt: (offset: number) => KeyView;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) {
    element.setAttribute(name, String(value));
  }
  return element;
}

function drawKey(offset: number, view: KeyView): SVGGElement {
  const pc = offset % 12;
  const black = isBlackKey(pc);
  const octaveLeft = Math.floor(offset / 12) * 7 * WHITE_WIDTH;
  const width = black ? BLACK_WIDTH : WHITE_WIDTH;
  const height = black ? BLACK_HEIGHT : WHITE_HEIGHT;
  const x = black
    ? octaveLeft + BLACK_CENTER[pc] * WHITE_WIDTH - BLACK_WIDTH / 2
    : octaveLeft + WHITE_INDEX[pc] * WHITE_WIDTH;

  const group = svgEl('g', { class: `key key--${black ? 'black' : 'white'} key--${view.highlight}` });
  group.append(svgEl('rect', { x, y: 0, width, height, rx: black ? 1.5 : 2 }));
  const label = svgEl('text', { x: x + width / 2, y: height - (black ? 6 : 8), class: 'key__label' });
  // 「C♭♭」のような 3 文字の音名は黒鍵に収まらないので、鍵の幅に合わせて横に詰める
  if ([...view.label].length > 2) {
    label.setAttribute('textLength', String(width - LONG_LABEL_PADDING));
    label.setAttribute('lengthAdjust', 'spacingAndGlyphs');
  }
  label.textContent = view.label;
  group.append(label);
  return group;
}

export function renderKeyboard({ keyCount, ariaLabel, keyAt }: KeyboardProps): SVGSVGElement {
  const offsets = Array.from({ length: keyCount }, (_, i) => i);
  const whiteOffsets = offsets.filter((o) => !isBlackKey(o));
  const blackOffsets = offsets.filter((o) => isBlackKey(o));
  const width = whiteOffsets.length * WHITE_WIDTH;

  const svg = svgEl('svg', {
    viewBox: `${-STROKE_MARGIN} ${-STROKE_MARGIN} ${width + STROKE_MARGIN * 2} ${WHITE_HEIGHT + STROKE_MARGIN * 2}`,
    role: 'img',
    'aria-label': ariaLabel,
    class: 'keyboard__svg',
  });
  // 黒鍵を白鍵の上に重ねるため、白鍵を先に描く
  for (const offset of [...whiteOffsets, ...blackOffsets]) {
    svg.append(drawKey(offset, keyAt(offset)));
  }
  return svg;
}
