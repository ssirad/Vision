import { useEffect, useState } from 'react';
import { Button, Description, Input, Label, Modal, NumberField, Separator, Switch } from '@heroui/react';
import { Icon, Pick, el, press, setChecked, setVal, useVB, useWatch } from './bridge.jsx';

function Toggle({ id, label }) {
  const [on, setOn] = useState(!!el(id)?.checked);
  useVB();
  useEffect(() => setOn(!!el(id)?.checked));
  return (
    <Switch
      className="flex flex-row items-center gap-2"
      isSelected={on}
      onChange={(v) => {
        setOn(v);
        setChecked(id, v);
      }}
    >
      <Switch.Control>
        <Switch.Thumb />
      </Switch.Control>
      <Switch.Content>
        <Label>{label}</Label>
      </Switch.Content>
    </Switch>
  );
}

function Group({ title, children, note }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      {note && <Description>{note}</Description>}
      {children}
    </section>
  );
}

// a text field mirrored to an engine input, saved with that section's Save button
function Field({ id, label, type = 'text', placeholder }) {
  const [v, setV] = useState(() => el(id)?.value || '');
  return (
    <div className="flex flex-1 flex-col gap-1">
      {label && <Label>{label}</Label>}
      <Input
        aria-label={label || placeholder}
        type={type}
        fullWidth
        autoComplete="off"
        placeholder={placeholder}
        value={v}
        onChange={(e) => {
          setV(e.target.value);
          el(id).value = e.target.value;
        }}
      />
    </div>
  );
}

export default function Scene({ open, onOpenChange }) {
  const V = useVB();
  useWatch(['aiBox', 'xrNote', 'xrRow', 'spk']);
  const ai = el('aiBox') && !el('aiBox').classList.contains('hide');
  const xrButtons = [...(el('xrRow')?.querySelectorAll('[data-xr]') || [])];
  const run = (sel) => {
    onOpenChange(false);
    setTimeout(() => press(sel), 50);
  };

  return (
    <Modal.Backdrop isOpen={open} onOpenChange={onOpenChange}>
      <Modal.Container size="lg" scroll="inside">
        <Modal.Dialog>
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>Scene</Modal.Heading>
          </Modal.Header>
          <Modal.Body>
            <div className="flex flex-col gap-6 pb-2">
              <Group title="Scene">
                <div className="flex gap-3">
                  <NumberField
                    value={Math.round(V.secs(V.S.end) * 10) / 10}
                    minValue={1}
                    maxValue={120}
                    step={1}
                    onChange={(v) => Number.isFinite(v) && setVal('len', String(v))}
                    fullWidth
                  >
                    <Label>Length (seconds)</Label>
                    <NumberField.Group>
                      <NumberField.DecrementButton />
                      <NumberField.Input />
                      <NumberField.IncrementButton />
                    </NumberField.Group>
                  </NumberField>
                  <Pick
                    label="Frame rate"
                    value={String(V.S.fps)}
                    onChange={(v) => setVal('fps', v)}
                    options={[{ id: '24', label: '24 fps' }, { id: '30', label: '30 fps' }]}
                  />
                </div>
                <div className="flex flex-wrap gap-5">
                  <Toggle id="optRoom" label="Room walls" />
                  <Toggle id="optLab" label="Labels" />
                  <Toggle id="optFr" label="Camera cones" />
                </div>
              </Group>

              <Separator />
              <Group title="Export" note="Record video plays the scene once from the current view and saves it.">
                <div className="flex flex-wrap gap-2">
                  <Button variant="primary" onPress={() => run('#exV')}>
                    <Icon n="video" />
                    Record video
                  </Button>
                  <Button variant="secondary" onPress={() => press('#exJ')}>
                    <Icon n="save" />
                    Save project
                  </Button>
                  <Button variant="secondary" onPress={() => press('#imJ')}>
                    <Icon n="open" />
                    Open project
                  </Button>
                </div>
              </Group>

              {ai && (
                <>
                  <Separator />
                  <Group
                    title="AI director"
                    note="Paste an Anthropic API key to let Claude direct your scenes. It is stored only in this browser and sent only to api.anthropic.com."
                  >
                    <div className="flex items-end gap-2">
                      <Field id="apiKey" type="password" placeholder="sk-ant-…" />
                      <Button variant="secondary" onPress={() => press('#apiSave')}>Save</Button>
                    </div>
                    <Pick
                      label="Model"
                      value={el('apiModel')?.value || 'claude-sonnet-5-5'}
                      onChange={(v) => setVal('apiModel', v)}
                      options={[...el('apiModel').options].map((o) => ({ id: o.value, label: o.textContent }))}
                    />
                  </Group>
                  <Separator />
                  <Group
                    title="Voices (ElevenLabs)"
                    note="Paste an ElevenLabs API key so actors speak their lines with ElevenLabs voices. Without it the device voice is used."
                  >
                    <Field id="elKey" type="password" placeholder="ElevenLabs API key" />
                    <div className="flex gap-2">
                      <Field id="elVoice" label="Default voice ID" placeholder="JBFqnCBsd6RMkjVDRZzb" />
                      <Field id="elModel" label="Model" placeholder="eleven_multilingual_v2" />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button variant="primary" onPress={() => press('#elSave')}>Save voices</Button>
                      <Button variant="secondary" onPress={() => press('#elTest')}>Test voice</Button>
                    </div>
                    <Toggle id="spk" label="Speak the director's replies" />
                  </Group>
                </>
              )}

              <Separator />
              <Group title="Glasses and headsets" note={el('xrNote')?.textContent}>
                {xrButtons.length > 0 && (
                  <div className="flex gap-2">
                    {xrButtons.map((b, i) => (
                      <Button key={i} variant={i ? 'secondary' : 'primary'} onPress={() => run(b)}>
                        {b.textContent}
                      </Button>
                    ))}
                  </div>
                )}
              </Group>

              <Separator />
              <Group title="Start over">
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onPress={() => press('#resetUI')}>Reset panel positions</Button>
                  <Button variant="secondary" onPress={() => run('#demo')}>Load demo scene</Button>
                  <Button variant="danger-soft" onPress={() => run('#clear')}>Empty scene</Button>
                </div>
              </Group>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
