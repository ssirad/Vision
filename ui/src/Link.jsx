// Phone ↔ PC link. The PC shows a QR code; the phone opens it (or types the code) and connects peer to peer.
// Every take recorded or room scanned on the phone is then sent to the PC and added to its scene.
// Only the pairing handshake goes through the free PeerJS broker; the takes travel directly between the devices.
import { useEffect, useState } from 'react';
import Peer from 'peerjs';
import QRCode from 'qrcode';
import { Button, Chip, Input, Label, Modal } from '@heroui/react';
import { Icon, vb } from './bridge.jsx';

const PREFIX = 'vision-link-';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 6 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');
const pairUrl = (code) => `${location.origin}${location.pathname}?pair=${code}`;
const toast = (m) => vb()?.toast?.(m);

// one link per page, kept alive when the dialog closes
const link = { role: null, peer: null, conn: null, code: '', status: 'idle', received: 0, sent: 0, subs: new Set() };
const emit = () => link.subs.forEach((f) => f({ ...link }));
const set = (patch) => { Object.assign(link, patch); emit(); };

function stop() {
  try { link.peer?.destroy(); } catch {}
  set({ role: null, peer: null, conn: null, status: 'idle', code: '' });
}

// PC: wait for the phone
function host() {
  if (link.role === 'host' && link.peer && !link.peer.destroyed) return;
  stop();
  const code = newCode();
  const peer = new Peer(PREFIX + code);
  set({ role: 'host', peer, code, status: 'waiting', received: 0 });
  peer.on('connection', (conn) => {
    conn.on('open', () => { set({ conn, status: 'connected' }); toast('Phone connected'); });
    conn.on('data', (d) => {
      if (d?.type !== 'objects') return;
      const made = vb()?.importObjects(d.list, d.fps) || [];
      if (made.length) {
        set({ received: link.received + 1 });
        const people = made.filter((o) => o.kind === 'person').length;
        toast(people ? `Take from the phone added: ${made.map((o) => o.name).join(', ')}` : `Room from the phone added: ${made.length} objects`);
        conn.send({ type: 'ack', n: made.length });
      }
    });
    conn.on('close', () => { if (link.conn === conn) set({ conn: null, status: 'waiting' }); toast('Phone disconnected'); });
  });
  peer.on('error', (e) => set({ status: e.type === 'unavailable-id' ? 'error' : link.status, error: e.message }));
  peer.on('disconnected', () => { try { peer.reconnect(); } catch {} });
}

// phone: connect to the PC with its code
function join(code) {
  code = code.trim().toUpperCase();
  if (!code) return;
  stop();
  const peer = new Peer();
  set({ role: 'guest', peer, code, status: 'connecting', sent: 0, error: '' });
  peer.on('open', () => {
    const conn = peer.connect(PREFIX + code, { reliable: true });
    conn.on('open', () => { set({ conn, status: 'connected' }); toast('Connected to the PC. Your takes will appear there.'); });
    conn.on('data', (d) => { if (d?.type === 'ack') toast('Sent to the PC'); });
    conn.on('close', () => { set({ conn: null, status: 'lost' }); toast('The PC disconnected'); });
  });
  peer.on('error', (e) => set({ status: 'error', error: e.type === 'peer-unavailable' ? 'No PC with this code. Check the code shown on the PC.' : e.message }));
}

// phone: forward every take or room scan
addEventListener('vb-made', (e) => {
  if (link.role !== 'guest' || !link.conn?.open || !e.detail?.list?.length) return;
  link.conn.send({ type: 'objects', fps: e.detail.fps, list: e.detail.list });
  set({ sent: link.sent + 1 });
});

function useLink() {
  const [s, setS] = useState({ ...link });
  useEffect(() => { link.subs.add(setS); return () => link.subs.delete(setS); }, []);
  return s;
}

function HostBody({ s }) {
  const [qr, setQr] = useState('');
  useEffect(() => { host(); }, []);
  useEffect(() => {
    if (s.code) QRCode.toDataURL(pairUrl(s.code), { margin: 1, width: 240 }).then(setQr);
  }, [s.code]);
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {s.status === 'connected' ? (
        <>
          <Chip color="success" variant="soft">Phone connected</Chip>
          <p className="text-sm text-muted">Record a take or scan the room on the phone: it appears here by itself.{s.received ? ` Received so far: ${s.received}.` : ''}</p>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">Scan this with the phone camera. Vision opens on the phone already connected.</p>
          {qr ? <img src={qr} alt="QR code to connect the phone" width="240" height="240" className="rounded-xl border border-separator" /> : <div className="size-[240px]" />}
          <p className="text-sm text-muted">Or on the phone open Scan › Connect to PC and type</p>
          <p className="font-mono text-3xl font-semibold tracking-[.3em]">{s.code}</p>
          {s.status === 'error' && <p className="text-sm text-danger">{s.error || 'Could not start the link. Check the internet connection.'}</p>}
          {s.status === 'waiting' && <p className="text-xs text-muted">Waiting for the phone… Both need internet.</p>}
        </>
      )}
    </div>
  );
}

function GuestBody({ s, close }) {
  const [code, setCode] = useState(s.code || '');
  const busy = s.status === 'connecting';
  if (s.status === 'connected') {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <Chip color="success" variant="soft">Connected to the PC</Chip>
        <p className="text-sm text-muted">Record the performer or scan the room here; each take is sent to the PC.{s.sent ? ` Sent: ${s.sent}.` : ''}</p>
        <div className="flex gap-2">
          <Button variant="secondary" onPress={close}>Done</Button>
          <Button variant="danger-soft" onPress={stop}>Disconnect</Button>
        </div>
      </div>
    );
  }
  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); join(code); }}>
      <p className="text-sm text-muted">On the PC press Connect phone, then scan the QR code, or type the code here.</p>
      <div className="flex flex-col gap-1">
        <Label htmlFor="pairCode">Code shown on the PC</Label>
        <Input id="pairCode" autoCapitalize="characters" autoComplete="off" maxLength={6} placeholder="ABC123" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="font-mono tracking-[.3em]" />
      </div>
      {(s.status === 'error' || s.status === 'lost') && <p className="text-sm text-danger">{s.error || 'The connection was lost. Connect again.'}</p>}
      <Button type="submit" variant="primary" isDisabled={code.trim().length < 6 || busy}>{busy ? 'Connecting…' : 'Connect'}</Button>
    </form>
  );
}

export default function Link() {
  const s = useLink();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('host');

  useEffect(() => {
    // the PC opens the QR dialog, a phone opens the code entry
    const show = (e) => { setMode(e.detail === 'host' || (e.detail !== 'guest' && vb()?.desk) ? 'host' : 'guest'); setOpen(true); };
    addEventListener('vb-link', show);
    // opened from the QR code: connect straight away
    const q = new URLSearchParams(location.search).get('pair');
    if (q) {
      history.replaceState(null, '', location.pathname);
      join(q);
      setMode('guest');
      setOpen(true);
    }
    return () => removeEventListener('vb-link', show);
  }, []);

  // label of the Connect button in the phone's Scan panel
  useEffect(() => {
    const t = document.getElementById('linkPCt');
    if (t) t.textContent = s.role === 'guest' && s.status === 'connected' ? 'Connected to PC' : s.role === 'host' && s.status === 'connected' ? 'Phone connected' : vb()?.desk ? 'Connect phone' : 'Connect to PC';
  }, [s.status, s.role]);

  return (
    <>
      {s.role === 'guest' && s.status === 'connected' && (
        <div className="fixed left-1/2 top-[calc(58px+env(safe-area-inset-top))] z-[60] -translate-x-1/2">
          <Chip color="success" variant="primary" size="sm"><Icon n="share" /> Linked to PC</Chip>
        </div>
      )}
      <Modal.Backdrop isOpen={open} onOpenChange={setOpen}>
        <Modal.Container size="sm" placement="center">
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>{mode === 'host' ? 'Connect your phone' : 'Connect to the PC'}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="pb-4">
              {mode === 'host' ? <HostBody s={s} /> : <GuestBody s={s} close={() => setOpen(false)} />}
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}

export const linkState = () => ({ ...link });
