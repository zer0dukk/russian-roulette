// The room: two browsers on one Supabase Realtime broadcast channel, spoken to directly (no library, no database, nothing is stored).
// NET.open(code) -> { send(obj), close(), on: { msg, up, down } }. ?net=local uses BroadcastChannel instead: two tabs of one browser, for tests.
const NET = (() => {
  const URL_ = 'wss://ygrxzkjxiaaiozcyoier.supabase.co/realtime/v1/websocket?vsn=1.0.0&apikey=sb_publishable_FlnIpnt_manWubDtkGKp7A_lh2PgiYX';
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no I, O, 0, 1
  const code = () => { const u = crypto.getRandomValues(new Uint32Array(5)); return [...u].map(v => ABC[v % ABC.length]).join(''); };
  const clean = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  function local(room) {
    const c = new BroadcastChannel('rr-' + room), o = { on: {}, ok: true, send: m => { if (o.ok) c.postMessage(m); }, close: () => { o.ok = false; c.close(); } };
    c.onmessage = e => o.on.msg && o.on.msg(e.data); setTimeout(() => o.on.up && o.on.up(), 30);
    o.cut = v => { o.ok = !v; }; return o;
  }
  function live(room) {
    const topic = 'realtime:rr-' + room, o = { on: {}, ok: false }; let ws = null, ref = 0, dead = false, tries = 0, beat = 0, heard = 0, joinRef = '', wait = [], again = 0;
    const put = (t, event, payload) => { ref++; ws.send(JSON.stringify({ topic: t, event, payload, ref: String(ref), join_ref: joinRef })); };
    const lost = () => { clearInterval(beat); const was = o.ok; o.ok = false; const w = ws; ws = null; if (w) { w.onclose = w.onmessage = w.onopen = w.onerror = null; try { w.close(); } catch (_) { } } if (dead) return; if (was || tries === 1) o.on.down && o.on.down(); clearTimeout(again); again = setTimeout(join, Math.min(8000, 500 * 2 ** tries++)); };
    const join = () => {
      if (dead || ws) return; try { ws = new WebSocket(URL_); } catch (_) { return lost(); } heard = Date.now();
      ws.onopen = () => { joinRef = String(ref + 1); put(topic, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, private: false } }); };
      ws.onmessage = e => {
        heard = Date.now(); let m; try { m = JSON.parse(e.data); } catch (_) { return; }
        if (m.topic !== topic) return;
        if (m.event === 'phx_reply' && m.ref === joinRef) { if (m.payload.status !== 'ok') { console.warn('join refused', m.payload); return lost(); } o.ok = true; tries = 0; for (const w of wait.splice(0)) o.send(w); o.on.up && o.on.up(); }
        else if (m.event === 'broadcast' && m.payload && m.payload.event === 'm') o.on.msg && o.on.msg(m.payload.payload);
        else if (m.event === 'phx_error' || m.event === 'phx_close') lost();
      };
      ws.onclose = ws.onerror = lost; clearInterval(beat);
      let k = 0; beat = setInterval(() => { if (!ws) return; if (Date.now() - heard > 40000 || !o.ok && Date.now() - heard > 12000) return lost(); if (++k % 4 === 0 && ws.readyState === 1) put('phoenix', 'heartbeat', {}); }, 5000);
    };
    o.send = m => { if (o.ok && ws && ws.readyState === 1) put(topic, 'broadcast', { type: 'broadcast', event: 'm', payload: m }); else if (m.k === 'act' && wait.length < 4) wait.push(m); };
    o.close = () => { dead = true; if (ws && o.ok) { try { put(topic, 'phx_leave', {}); } catch (_) { } } clearTimeout(again); setTimeout(lost, 150); };
    o.cut = () => ws && lost();   // test hook
    const wake = () => { if (!dead && !document.hidden) { if (!ws) { clearTimeout(again); tries = 0; join(); } else if (Date.now() - heard > 25000) { tries = 0; lost(); } } };
    addEventListener('online', wake); document.addEventListener('visibilitychange', wake);
    join(); return o;
  }
  const isLocal = new URLSearchParams(location.search).get('net') === 'local';
  return { code, clean, open: room => (isLocal ? local : live)(room) };
})();
