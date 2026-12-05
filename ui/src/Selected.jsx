import { useEffect, useState } from 'react';
import { Button, ButtonGroup, Chip, Description, Input, Label, ListBox, NumberField, ScrollShadow, Separator } from '@heroui/react';
import { Icon, Pick, el, press, setVal, useVB } from './bridge.jsx';

const r2 = (v) => Math.round(v * 100) / 100;

function Num({ label, id, value, step = 0.1, min, compact }) {
  return (
    <NumberField
      value={r2(value)}
      step={step}
      minValue={min}
      formatOptions={{ maximumFractionDigits: 2 }}
      onChange={(v) => Number.isFinite(v) && setVal(id, String(v))}
      fullWidth
    >
      <Label>{label}</Label>
      <NumberField.Group>
        {!compact && <NumberField.DecrementButton />}
        <NumberField.Input />
        {!compact && <NumberField.IncrementButton />}
      </NumberField.Group>
    </NumberField>
  );
}

function Section({ title, extra, children }) {
  return (
    <div className="mt-5">
      <div className="mb-2 flex items-center gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
        {extra}
      </div>
      {children}
    </div>
  );
}

function TextCommit({ id, value, label, placeholder }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return (
    <Input
      aria-label={label}
      fullWidth
      placeholder={placeholder}
      value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => v !== value && setVal(id, v)}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  );
}

function SpaceList({ V }) {
  const rows = V.rows();
  if (!rows.length)
    return <Description>The space is empty. Use the left bar to add people, cameras, set pieces and marks.</Description>;
  return (
    <ListBox
      aria-label="In the space"
      selectionMode="single"
      selectedKeys={V.sel ? [V.sel.id] : []}
      onAction={(k) => V.select(String(k))}
    >
      {rows.map((o) => (
        <ListBox.Item key={o.id} id={o.id} textValue={o.name}>
          <span className="size-3 flex-none rounded" style={{ background: V.evalObj(o).c }} />
          <span className="flex-1 truncate">{o.name}</span>
          <span className="text-xs text-muted">{V.KIND[o.kind].label}</span>
        </ListBox.Item>
      ))}
    </ListBox>
  );
}

export default function Selected() {
  const V = useVB();
  const o = V.sel;
  const [line, setLine] = useState('');
  const [act, setAct] = useState('walk');
  const [dur, setDur] = useState('2');

  if (!o)
    return (
      <Shell>
        <Description className="mb-4">Nothing selected. Tap something in the space, or pick it below.</Description>
        <Section title="In the space">
          <SpaceList V={V} />
        </Section>
      </Shell>
    );

  const st = V.evalObj(o);
  const isP = o.kind === 'person', isC = o.kind === 'camera', isSet = V.KIND[o.kind].cat === 'set';
  const secs = (f) => V.secs(f).toFixed(1);
  const voices = V.STANDALONE
    ? [{ id: '__auto', label: `Automatic (${V.EL_V[V.hash(o.id) % V.EL_V.length][0]})` }, ...V.EL_V.map((v) => ({ id: v[1], label: `${v[0]}, ${v[2]}` }))]
    : [{ id: '__auto', label: 'Automatic' }, ...V.VOICES.map((v) => ({ id: v, label: v }))];
  if (o.voice && !voices.some((v) => v.id === o.voice)) voices.push({ id: o.voice, label: 'Custom ' + o.voice });

  return (
    <Shell>
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <TextCommit id="oName" value={o.name} label="Name" />
        </div>
        <input
          type="color"
          aria-label="Colour"
          className="h-9 w-11 cursor-pointer rounded-lg"
          value={st.c.length === 7 ? st.c : '#888888'}
          onChange={(e) => setVal('oCol', e.target.value)}
        />
      </div>
      <div className="mt-1">
        <Chip size="sm" variant="soft">{V.KIND[o.kind].label}</Chip>
      </div>

      <Section title="Position">
        <div className="flex gap-2">
          <Num label="X (m)" compact id="oX" value={st.p[0]} />
          <Num label="Z (m)" compact id="oZ" value={st.p[2]} />
          <Num label="Height" compact id="oY" value={st.p[1]} />
        </div>
      </Section>

      <Section title="Turn" extra={<Chip size="sm">{Math.round(st.r[1])}°</Chip>}>
        <ButtonGroup fullWidth size="sm" variant="tertiary">
          {[-90, -15, 15, 90].map((d) => (
            <Button key={d} onPress={() => press(`#p-obj [data-turn="${d}"]`)}>
              {d > 0 ? '+' : ''}
              {d}°
            </Button>
          ))}
        </ButtonGroup>
      </Section>

      {isSet && (
        <Section title="Size">
          <div className="flex gap-2">
            <Num label="Width ×" compact id="oSx" value={st.s[0]} min={0.1} />
            <Num label="Height ×" compact id="oSy" value={st.s[1]} min={0.1} />
            <Num label="Depth ×" compact id="oSz" value={st.s[2]} min={0.1} />
          </div>
        </Section>
      )}
      {isP && (
        <Section title="Scale">
          <Num label="Scale" id="oSu" value={st.s[0]} step={0.05} min={0.3} />
        </Section>
      )}

      {isC && (
        <Section title="Lens">
          <div className="flex flex-col gap-2">
            <Pick
              ariaLabel="Lens"
              value={String(o.lens)}
              onChange={(v) => setVal('oLens', v)}
              options={[14, 18, 24, 35, 50, 85, 135].map((m) => ({ id: String(m), label: m + ' mm' }))}
            />
            <Pick
              ariaLabel="Follow"
              value={o.look || '__none'}
              onChange={(v) => setVal('oLook', v === '__none' ? '' : v)}
              options={[
                { id: '__none', label: 'No follow' },
                ...V.S.objects.filter((x) => x !== o && x.kind !== 'camera').map((x) => ({ id: x.id, label: 'Follow ' + x.name })),
              ]}
            />
            <Button variant="secondary" onPress={() => press('#oThru')}>
              <Icon n="cam" />
              Look through
            </Button>
          </div>
        </Section>
      )}

      {isP && (
        <Section title="Lines">
          <div className="flex flex-col gap-1">
            {(o.lines || []).map((l, i) => (
              <div key={i} className="flex items-center gap-1 rounded-xl bg-default px-3 py-1 text-sm">
                <span className="flex-1">
                  {secs(l.f)} s · “{l.text}”
                </span>
                <Button isIconOnly size="sm" variant="ghost" aria-label="Play line" onPress={() => press(`#p-obj [data-say="${i}"]`)}>
                  <Icon n="play" />
                </Button>
                <Button isIconOnly size="sm" variant="ghost" aria-label="Remove line" onPress={() => press(`#p-obj [data-delline="${i}"]`)}>
                  <Icon n="close" />
                </Button>
              </div>
            ))}
            {!(o.lines || []).length && <Description>No lines yet.</Description>}
          </div>
          <div className="mt-2 flex gap-2">
            <Input aria-label="New line" fullWidth placeholder="What they say at the playhead" value={line} onChange={(e) => setLine(e.target.value)} />
            <Button
              variant="secondary"
              isDisabled={!line.trim()}
              onPress={() => {
                el('lNew').value = line;
                press('#lAdd');
                setLine('');
              }}
            >
              Add
            </Button>
          </div>
          <div className="mt-2">
            <Pick label="Voice" value={o.voice || '__auto'} onChange={(v) => setVal('oVoice', v === '__auto' ? '' : v)} options={voices} />
          </div>
        </Section>
      )}

      {isP && (
        <Section title="Actions">
          <div className="flex flex-col gap-1">
            {(o.acts || []).map((a, i) => (
              <div key={i} className="flex items-center gap-1 rounded-xl bg-default px-3 py-1 text-sm">
                <span className="flex-1">
                  {a.a === 'mocap' ? 'Captured motion' : a.a[0].toUpperCase() + a.a.slice(1)} · {secs(a.f0)}–{secs(a.f1)} s
                </span>
                <Button isIconOnly size="sm" variant="ghost" aria-label="Remove action" onPress={() => press(`#p-obj [data-delact="${i}"]`)}>
                  <Icon n="close" />
                </Button>
              </div>
            ))}
            {!(o.acts || []).length && <Description>No actions yet. The actor stands idle.</Description>}
          </div>
          <div className="mt-2 flex gap-2">
            <Pick
              ariaLabel="Action"
              className="flex-1"
              value={act}
              onChange={setAct}
              options={V.ACTIONS.filter((a) => a !== 'idle').map((a) => ({ id: a, label: a[0].toUpperCase() + a.slice(1) }))}
            />
            <Pick ariaLabel="Length" className="w-24" value={dur} onChange={setDur} options={[1, 2, 3, 4, 6].map((s) => ({ id: String(s), label: s + ' s' }))} />
          </div>
          <Button
            className="mt-2"
            fullWidth
            variant="secondary"
            onPress={() => {
              el('aNew').value = act;
              el('aDur').value = dur;
              press('#aAdd');
            }}
          >
            Add at playhead
          </Button>
        </Section>
      )}

      <Section title="Motion" extra={<Chip size="sm">{o.keys.length} keys</Chip>}>
        <Pick
          ariaLabel="Motion"
          value={o.ease || 'smooth'}
          onChange={(v) => setVal('oEase', v)}
          options={[
            { id: 'smooth', label: 'Smooth moves' },
            { id: 'linear', label: 'Constant speed' },
            { id: 'step', label: 'Jump cut' },
          ]}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onPress={() => press('#oDup')}>Duplicate</Button>
          <Button size="sm" variant="secondary" onPress={() => press('#oClr')}>Clear animation</Button>
          <Button size="sm" variant="danger-soft" onPress={() => press('#oDel')}>Delete</Button>
        </div>
      </Section>

      <Separator className="my-5" />
      <Section title="In the space">
        <SpaceList V={V} />
      </Section>
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl bg-surface shadow-sm">
      <h2 className="px-5 pb-1 pt-4 text-base font-semibold">Selected</h2>
      <ScrollShadow className="flex-1 overflow-y-auto px-5 pb-5">{children}</ScrollShadow>
    </div>
  );
}
