import { Button, Description, Input, Label, ScrollShadow, Separator, TextArea } from '@heroui/react';
import { Icon, el, press, useMirror, useVB, useWatch } from './bridge.jsx';

// Left sidebar: the director agent (prompt, quick lines, prompt writer, conversation, notes)
export default function Agent({ onClose }) {
  const V = useVB();
  useWatch(['p-dir']);
  const [ask, setAsk] = useMirror('ask');
  const [idea, setIdea] = useMirror('idea');
  const [notes, setNotesRaw] = useMirror('notes');
  const setNotes = (v) => {
    setNotesRaw(v);
    el('notes')?.dispatchEvent(new Event('input', { bubbles: true }));
  };

  const mic = el('mic');
  const canSpeak = mic && !mic.classList.contains('hide');
  const listening = mic?.classList.contains('on');
  const write = el('write');
  const chips = [...(el('chips')?.querySelectorAll('.chip') || [])];
  const state = el('dirState')?.textContent || '';
  const log = (V.S.log || []).slice().reverse();

  const action = () => {
    el('ask').value = ask;
    press('#go');
  };

  return (
    <div className="flex h-full w-[340px] flex-col border-r border-separator bg-surface">
      <div className="flex items-center gap-2 px-5 pb-2 pt-4">
        <div className="flex size-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
          <Icon n="spark" />
        </div>
        <h2 className="flex-1 text-base font-semibold">Ask the agent</h2>
        <Button isIconOnly size="sm" variant="ghost" aria-label="Close the agent" onPress={onClose}>
          <Icon n="close" />
        </Button>
      </div>
      <ScrollShadow className="flex-1 overflow-y-auto px-5 pb-5">
        <p className="mb-3 text-sm text-muted">Tell your actors and cameras what to do, like a film director.</p>

        <TextArea
          aria-label="Direction"
          fullWidth
          rows={4}
          placeholder="Mara walks to the window, stops and waves. Cam A follows her."
          value={ask}
          onChange={(e) => setAsk(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) action();
          }}
        />
        <div className="mt-3 flex items-center gap-2">
          <Button variant="primary" onPress={action} isDisabled={!ask.trim()}>
            <Icon n="clap" />
            Action
          </Button>
          {canSpeak && (
            <Button variant={listening ? 'danger-soft' : 'secondary'} onPress={() => press('#mic')}>
              <Icon n="mic" />
              {listening ? 'Stop' : 'Speak'}
            </Button>
          )}
        </div>
        {state && <p className="mt-2 text-xs text-muted">{state}</p>}

        {chips.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {chips.map((c, i) => (
              <Button key={i} size="sm" variant="tertiary" onPress={() => setAsk(c.textContent)}>
                {c.textContent}
              </Button>
            ))}
          </div>
        )}

        <Separator className="my-5" />

        <div className="flex flex-col gap-2">
          <Label>Let the agent write the prompt</Label>
          <Description>Describe a rough idea. The agent writes a full shot direction you can edit, then press Action.</Description>
          <Input
            aria-label="Idea"
            fullWidth
            placeholder="A tense goodbye in the bedroom at night"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
          />
          <div>
            <Button variant="secondary" isDisabled={write?.disabled} onPress={() => press('#write')}>
              <Icon n="spark" />
              {write?.lastChild?.textContent || 'Write the prompt'}
            </Button>
          </div>
        </div>

        {log.length > 0 && (
          <>
            <Separator className="my-5" />
            <Label>Conversation</Label>
            <div className="mt-2 flex flex-col gap-2">
              {log.map((l, i) => (
                <div
                  key={i}
                  className={
                    'max-w-[90%] rounded-2xl px-3 py-2 text-sm ' +
                    (l.c === 'u' ? 'self-end bg-accent text-accent-foreground' : 'self-start bg-default text-foreground')
                  }
                >
                  {l.t}
                </div>
              ))}
            </div>
          </>
        )}

        <Separator className="my-5" />
        <div className="flex flex-col gap-2">
          <Label>Notes</Label>
          <TextArea
            aria-label="Notes"
            fullWidth
            rows={3}
            placeholder="Shot ideas, wardrobe, lines to remember…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </ScrollShadow>
    </div>
  );
}
