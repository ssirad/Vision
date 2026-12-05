// HeroUI interface for the computer layout: top bar, agent sidebar (left), Selected panel (right), Scene settings.
// The phone layout and the 3D engine stay in index.html.
import './ui.css';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import { UNSAFE_PortalProvider } from 'react-aria';
import Header from './Header.jsx';
import Agent from './Agent.jsx';
import Selected from './Selected.jsx';
import Scene from './Scene.jsx';
import Link from './Link.jsx';

const KEY = 'vision-agent';

function App({ slots }) {
  const [agent, setAgent] = useState(() => {
    try { return localStorage.getItem(KEY) !== '0'; } catch { return true; }
  });
  const [scene, setScene] = useState(false);
  const showAgent = (on) => {
    setAgent(on);
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {}
  };
  useEffect(() => {
    const open = () => showAgent(true);
    addEventListener('vb-agent', open);
    return () => removeEventListener('vb-agent', open);
  }, []);
  // the 3D view changes size when the sidebar opens or closes
  useEffect(() => { dispatchEvent(new Event('resize')); }, [agent]);

  return (
    <>
      {createPortal(<Header agentOpen={agent} onAgent={() => showAgent(!agent)} onScene={() => setScene(true)} />, slots.header)}
      {agent && createPortal(<Agent onClose={() => showAgent(false)} />, slots.agent)}
      {createPortal(<Selected />, slots.side)}
      <Scene open={scene} onOpenChange={setScene} />
      <Link />
    </>
  );
}

function boot() {
  const app = document.getElementById('app');
  const slot = (id) => {
    const d = document.createElement('div');
    d.id = id;
    d.className = 'rx';
    app.append(d);
    return d;
  };
  const slots = { agent: slot('rx-agent'), header: slot('rx-header'), side: slot('rx-side') };
  const portal = document.createElement('div');
  portal.className = 'rx';
  portal.id = 'rx-portal';
  document.body.append(portal);
  const host = document.createElement('div');
  host.hidden = true;
  document.body.append(host);
  document.documentElement.classList.add('rx');
  createRoot(host).render(
    <UNSAFE_PortalProvider getContainer={() => portal}>
      <App slots={slots} />
    </UNSAFE_PortalProvider>
  );
}

if (window.VB) boot();
else addEventListener('vb-ready', boot, { once: true });
