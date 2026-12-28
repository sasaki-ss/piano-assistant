// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const BLACK = new Set([1, 3, 6, 8, 10]);
const OFFSETS = Array.from({ length: 37 }, (_, offset) => offset);

beforeEach(async () => {
  document.body.innerHTML = '<main id="app"></main>';
  vi.resetModules();
  await import('../src/main');
});

function view(name: 'scale' | 'chord'): HTMLElement {
  const element = document.querySelector<HTMLElement>(`.view--${name}`);
  if (!element) throw new Error(`no view: ${name}`);
  return element;
}

function choose(label: 'キー' | 'スケール', optionText: string): void {
  const field = [...view('scale').querySelectorAll('label')].find((l) => l.querySelector('span')?.textContent === label);
  const select = field?.querySelector('select');
  const option = [...(select?.options ?? [])].find((o) => o.textContent === optionText);
  if (!select || !option) throw new Error(`no option: ${label} ${optionText}`);
  select.value = option.value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

function buttons(group: 'ルート' | '基本和音' | '追加・変化'): HTMLButtonElement[] {
  const element = [...view('chord').querySelectorAll('.preset-group')].find(
    (g) => g.querySelector('.preset-group__label')?.textContent === group,
  );
  return [...(element?.querySelectorAll('button') ?? [])];
}

function press(group: Parameters<typeof buttons>[0], text: string): void {
  const button = buttons(group).find((b) => b.textContent === text);
  if (!button) throw new Error(`no button: ${group} ${text}`);
  button.click();
}

const texts = (elements: Iterable<Element>) => [...elements].map((e) => e.textContent);
const selected = (group: Parameters<typeof buttons>[0]) =>
  texts(buttons(group).filter((b) => b.getAttribute('aria-pressed') === 'true'));
const enabledToggles = () => texts(buttons('追加・変化').filter((b) => !b.disabled));

/** 光っている鍵。offset は一番左の C を 0 とした半音数で、白鍵・黒鍵それぞれの左からの順番で決める */
function litKeys(name: 'scale' | 'chord'): [offset: number, label: string | null][] {
  const left = (key: Element) => Number(key.querySelector('rect')?.getAttribute('x'));
  return (['white', 'black'] as const)
    .flatMap((color) => {
      const offsets = OFFSETS.filter((o) => BLACK.has(o % 12) === (color === 'black'));
      const keys = [...view(name).querySelectorAll(`.key--${color}`)].sort((a, b) => left(a) - left(b));
      expect(keys).toHaveLength(offsets.length);
      return keys.map((key, i) => ({ key, offset: offsets[i] }));
    })
    .filter(({ key }) => !key.classList.contains('key--none'))
    .sort((a, b) => a.offset - b.offset)
    .map(({ key, offset }) => [offset, key.textContent]);
}

function expectChord(name: string, tones: string, keys: [number, string][]): void {
  expect(view('chord').querySelector('.chord-current__name')?.textContent).toBe(name);
  expect(view('chord').querySelector('.chord-current__tones')?.textContent).toBe(tones);
  expect(litKeys('chord')).toEqual(keys);
}

describe('画面：最初の表示', () => {
  it('C メジャーと C を表示し、作れないトグルは押せない', () => {
    expect(texts(buttons('ルート'))).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
    expectChord('C', 'C・E・G', [[0, 'C'], [4, 'E'], [7, 'G']]);
    expect(selected('追加・変化')).toEqual([]);
    expect(enabledToggles()).toEqual(['7', 'maj7', '9', '6']);
  });
});

describe('画面：キーとスケールの変更', () => {
  it('スケールの鍵盤・ダイアトニックコード・コード側のルートがそろって変わる', () => {
    choose('キー', 'F');
    expect(litKeys('scale')).toEqual([
      [5, 'F'], [7, 'G'], [9, 'A'], [10, 'B♭'], [12, 'C'], [14, 'D'], [16, 'E'], [17, 'F'],
    ]);
    expect(texts(view('scale').querySelectorAll('.key--strong'))).toEqual(['F', 'F']);
    expect(texts(view('scale').querySelectorAll('.degree__name'))).toEqual(['F', 'Gm', 'Am', 'B♭', 'C', 'Dm', 'Edim']);
    expect(texts(view('scale').querySelectorAll('.degree__seventh'))).toEqual([
      'Fmaj7', 'Gm7', 'Am7', 'B♭maj7', 'C7', 'Dm7', 'Em7♭5',
    ]);
    expect(texts(buttons('ルート'))).toEqual(['F', 'G', 'A', 'B♭', 'C', 'D', 'E']);
    expectChord('F', 'F・A・C', [[5, 'F'], [9, 'A'], [12, 'C']]);
  });

  it('選んだ度数・基本和音・トグルは残り、新しいスケールの音で組み直す', () => {
    press('ルート', 'A');
    press('基本和音', 'Am');
    press('追加・変化', '7');
    expectChord('Am7', 'A・C・E・G', [[9, 'A'], [12, 'C'], [16, 'E'], [19, 'G']]);

    choose('スケール', 'ナチュラルマイナー');
    expect(selected('ルート')).toEqual(['A♭']);
    expect(selected('基本和音')).toEqual(['A♭m']);
    expect(selected('追加・変化')).toEqual(['7']);
    expectChord('A♭m7', 'A♭・C♭・E♭・G♭', [[8, 'A♭'], [11, 'B'], [15, 'E♭'], [18, 'G♭']]);
  });
});

describe('画面：基本和音とトグル', () => {
  it('9 度はルートの 1 オクターブ上で光り、選択と押せるボタンもコードに合う', () => {
    press('基本和音', 'Cm');
    press('追加・変化', '9');
    expectChord('Cm(add9)', 'C・E♭・G・D', [[0, 'C'], [3, 'E♭'], [7, 'G'], [14, 'D']]);
    expect(selected('基本和音')).toEqual(['Cm']);
    expect(selected('追加・変化')).toEqual(['9']);
    expect(enabledToggles()).toEqual(['7', '9']);
  });

  it('7 と maj7 は片方だけ選ばれる', () => {
    press('追加・変化', '7');
    press('追加・変化', 'maj7');
    expect(selected('追加・変化')).toEqual(['maj7']);
    expectChord('Cmaj7', 'C・E・G・B', [[0, 'C'], [4, 'E'], [7, 'G'], [11, 'B']]);
  });

  it('基本和音を替えて作れなくなったトグルは、選択も外れて押せなくなる', () => {
    press('追加・変化', '7');
    press('追加・変化', '9');
    press('基本和音', 'Csus4');
    expect(selected('基本和音')).toEqual(['Csus4']);
    expect(selected('追加・変化')).toEqual([]);
    expect(enabledToggles()).toEqual([]);
    expectChord('Csus4', 'C・F・G', [[0, 'C'], [5, 'F'], [7, 'G']]);
  });
});
