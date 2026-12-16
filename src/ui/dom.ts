export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export interface SelectOption {
  value: string;
  label: string;
}

export function selectField(
  label: string,
  options: readonly SelectOption[],
  selected: string,
  onChange: (value: string) => void,
): HTMLLabelElement {
  const field = el('label', 'field');
  const select = el('select', 'field__select');
  for (const option of options) {
    select.append(new Option(option.label, option.value));
  }
  select.value = selected;
  select.addEventListener('change', () => onChange(select.value));
  field.append(el('span', 'field__label', label), select);
  return field;
}
