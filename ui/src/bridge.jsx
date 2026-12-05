// Link between the HeroUI interface and the app engine in index.html.
// Reading: window.VB (state) and the 'vb' event (something changed).
// Writing: the engine's own controls, which stay in the page (hidden on the computer layout),
// so every change goes through exactly the same code as before.
import { useEffect, useState } from 'react';
import { ListBox, Label, Select } from '@heroui/react';

export const vb = () => window.VB;
export const el = (id) => document.getElementById(id);

export function setVal(id, v, type = 'change') {
  const e = el(id);
  if (!e) return;
  e.value = v;
  e.dispatchEvent(new Event(type, { bubbles: true }));
}
export function setChecked(id, v) {
  const e = el(id);
  if (!e) return;
  e.checked = v;
  e.dispatchEvent(new Event('change', { bubbles: true }));
}
export function press(target) {
  const e = typeof target === 'string' ? document.querySelector(target) : target;
  if (e) e.click();
}

// re-render when the engine reports a change
export function useVB() {
  const [, set] = useState(0);
  useEffect(() => {
    const f = () => set((x) => x + 1);
    addEventListener('vb', f);
    return () => removeEventListener('vb', f);
  }, []);
  return window.VB;
}

// re-render when a part of the classic interface changes (labels, hidden buttons, chips…)
export function useWatch(ids) {
  const [, set] = useState(0);
  useEffect(() => {
    const f = () => set((x) => x + 1);
    const mo = new MutationObserver(f);
    for (const id of ids) {
      const e = el(id);
      if (e) mo.observe(e, { attributes: true, childList: true, characterData: true, subtree: true });
    }
    return () => mo.disconnect();
  }, [ids.join()]);
}

// keep a text value in step with an engine field the engine itself may rewrite (dictation, writing, clearing)
export function useMirror(id) {
  const [v, setV] = useState(() => el(id)?.value || '');
  useEffect(() => {
    const t = setInterval(() => {
      const e = el(id);
      if (e && e.value !== v) setV(e.value);
    }, 200);
    return () => clearInterval(t);
  }, [id, v]);
  const update = (nv) => {
    setV(nv);
    const e = el(id);
    if (e) e.value = nv;
  };
  return [v, update];
}

export const Icon = ({ n, className = '' }) => (
  <span className={'rx-icon ' + className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: window.VB.svg(n) }} />
);

// HeroUI Select with a plain list of options ({id,label})
export function Pick({ label, value, onChange, options, className = '', ariaLabel }) {
  return (
    <Select
      className={className}
      value={value}
      onChange={(k) => k != null && onChange(String(k))}
      aria-label={label ? undefined : ariaLabel}
      fullWidth
    >
      {label && <Label>{label}</Label>}
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {options.map((o) => (
            <ListBox.Item key={o.id} id={o.id} textValue={o.label}>
              {o.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
