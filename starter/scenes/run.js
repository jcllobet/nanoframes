import { palette } from '../edit/brand.js';

export function mount(host, { props }) {
  for (const [key, value] of Object.entries(palette)) host.style.setProperty(`--${key}`, value);
  for (const [tag, text] of [['header', 'FIELD NOTES / ENCODING'], ['strong', props.symbols], ['span', props.label]]) {
    const element = document.createElement(tag);
    element.textContent = text;
    host.append(element);
  }
  return () => {};
}
