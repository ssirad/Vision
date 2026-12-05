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
    <div className="flex h-[60px] items-center gap-2 border-b border-separator bg-surface px-4">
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
        className="w-64"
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
      <Button variant={agentOpen ? 'secondary' : 'ghost'} onPress={onAgent}>
        <Icon n="spark" />
        Agent
      </Button>
      <Button variant="ghost" onPress={() => press('#hSnd')}>
        <Icon n="mic" />
        Sounds
      </Button>
      <Button variant="ghost" onPress={() => press('#hWebcam')}>
        <Icon n="rec" />
        Record webcam
      </Button>
      <Button variant="ghost" onPress={() => press('#hScan')}>
        <Icon n="scan" />
        Scan
      </Button>
      {showInstall && (
        <Button variant="ghost" onPress={() => press('#hInstall')}>
          <Icon n="save" />
          {install.lastChild.textContent}
        </Button>
      )}
      <Button variant="secondary" onPress={onScene}>
        <Icon n="sliders" />
        Scene
      </Button>
      <Button variant="primary" onPress={() => press('#hRec')}>
        <Icon n="video" />
        Export video
      </Button>
    </div>
  );
}
