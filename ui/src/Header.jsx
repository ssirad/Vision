import { useEffect, useState } from 'react';
import { Button, Input, Separator, Tooltip } from '@heroui/react';
import { Icon, el, press, setVal, useVB, useWatch } from './bridge.jsx';

function Tip({ text, children }) {
  return (
    <Tooltip delay={400}>
      <Tooltip.Trigger>{children}</Tooltip.Trigger>
      <Tooltip.Content>{text}</Tooltip.Content>
    </Tooltip>
  );
}

export default function Header({ agentOpen, onAgent, onScene }) {
  const V = useVB();
  useWatch(['undo', 'redo', 'hInstall']);
  const [title, setTitle] = useState(V.S.title);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!editing) setTitle(V.S.title);
  });
  const commit = () => {
    setEditing(false);
    if (title.trim() && title !== V.S.title) setVal('title', title.trim());
  };
  const install = el('hInstall');
  const showInstall = install && !install.classList.contains('hide');

  return (
    <div className="flex h-[60px] items-center gap-2 overflow-hidden border-b border-separator bg-surface px-4">
      {!agentOpen && (
        <Tip text="Open the agent">
          <Button isIconOnly variant="ghost" aria-label="Open the agent" onPress={onAgent}>
            <Icon n="spark" />
          </Button>
        </Tip>
      )}
      <div className="flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground">
        <Icon n="clap" />
      </div>
      <span className="text-lg font-semibold tracking-tight">Vision</span>
      <Separator orientation="vertical" className="mx-2 h-6" />
      <Input
        aria-label="Scene title"
        className="w-40 min-w-0 2xl:w-64"
        variant="secondary"
        value={title}
        onFocus={() => setEditing(true)}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <div className="flex-1" />
      <Tip text="Undo (Ctrl+Z)">
        <Button isIconOnly variant="ghost" aria-label="Undo" isDisabled={el('undo')?.disabled} onPress={() => press('#undo')}>
          <Icon n="undo" />
        </Button>
      </Tip>
      <Tip text="Redo (Ctrl+Shift+Z)">
        <Button isIconOnly variant="ghost" aria-label="Redo" isDisabled={el('redo')?.disabled} onPress={() => press('#redo')}>
          <Icon n="redo" />
        </Button>
      </Tip>
      <Separator orientation="vertical" className="mx-1 h-6" />
      <Button aria-label="Agent" variant={agentOpen ? 'secondary' : 'ghost'} onPress={onAgent}>
        <Icon n="spark" />
        <span className="max-[1500px]:hidden">Agent</span>
      </Button>
      <Button aria-label="Sounds" variant="ghost" onPress={() => press('#hSnd')}>
        <Icon n="mic" />
        <span className="max-[1500px]:hidden">Sounds</span>
      </Button>
      <Button aria-label="Record webcam" variant="ghost" onPress={() => press('#hWebcam')}>
        <Icon n="rec" />
        <span className="max-[1500px]:hidden">Record webcam</span>
      </Button>
      <Button aria-label="Scan" variant="ghost" onPress={() => press('#hScan')}>
        <Icon n="scan" />
        <span className="max-[1500px]:hidden">Scan</span>
      </Button>
      <Button aria-label="Connect phone" variant="ghost" onPress={() => dispatchEvent(new CustomEvent('vb-link', { detail: 'host' }))}>
        <Icon n="share" />
        <span className="max-[1500px]:hidden">Connect phone</span>
      </Button>
      {showInstall && (
        <Button variant="ghost" onPress={() => press('#hInstall')}>
          <Icon n="save" />
          {install.lastChild.textContent}
        </Button>
      )}
      <Button aria-label="Scene" variant="secondary" onPress={onScene}>
        <Icon n="sliders" />
        <span className="max-[1500px]:hidden">Scene</span>
      </Button>
      <Button variant="primary" className="shrink-0" onPress={() => press('#hRec')}>
        <Icon n="video" />
        Export video
      </Button>
    </div>
  );
}
