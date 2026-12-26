import { today } from './rng.js';
import { animate, portrait } from './draw.js';
import * as K from './khaya.js';

const app = document.getElementById('app');
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const [k, v] of Object.entries(props)) if (k.includes('-')) e.setAttribute(k, v); e.append(...kids.filter((x) => x != null)); return e; };
const seed = () => Math.floor(Math.random() * 1e9);
const best = { get: (k) => { try { return Number(localStorage.getItem('masti:' + k)) || 0; } catch { return 0; } }, set: (k, v) => { try { if (v > best.get(k)) localStorage.setItem('masti:' + k, v); } catch { /* private mode */ } } };

let ctx;
const beep = (f, len = 0.08, type = 'square', to = f, at = 0) => { try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len); } catch { /* no sound */ } };
const good = () => [523, 659, 784].forEach((f, i) => beep(f, 0.1, 'square', f, i * 0.07)), bad = () => beep(220, 0.3, 'sawtooth', 80), tap = () => beep(600, 0.04);

let stop = () => {};
function screen(id, status) {
  const right = el('span', { className: 'px' }, status ?? ''), body = el('section', { className: 'game' }, el('div', { className: 'bar' }, el('h1', {}, 'Kaun Khaya?'), right));
  app.replaceChildren(body); scrollTo(0, 0); return { body, right };
}
const phone = () => innerWidth < 560;
function scene(id, get, w = phone() ? 160 : 240, h = 84) { const c = el('canvas', { className: 'scene', 'aria-hidden': 'true' }); requestAnimationFrame(() => animate(c, id, w, h, get)); return c; }
const speech = () => { const who = el('b'), text = el('span'), box = el('div', { className: 'say', role: 'status' }, who, text); return { box, say(n, t) { who.textContent = n; text.textContent = t; } }; };
async function share(btn, text) { try { await navigator.clipboard.writeText(`${text} ${location.href}`); btn.textContent = 'Copied!'; } catch { btn.textContent = 'Copy blocked'; } }
function ending(body, { title, lines, again, result }) {
  const s = el('button', { onclick: () => share(s, result) }, 'Copy result'), a = el('button', { className: 'go', onclick: again }, 'Play again');
  body.append(el('div', { className: 'end' }, el('h2', {}, title), ...lines.map((x) => el('p', {}, x)), el('div', { className: 'row' }, a, s))); a.focus({ preventScroll: true }); body.lastChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function khaya(daily = true, streak = 0) {
  const c = K.newCase(daily ? today() : seed()), heard = [], cleared = new Set(); let who = null, mood = 'calm', over = false;
  const { body, right } = screen('khaya'), sp = speech(), left = () => K.BUDGET - heard.length, asks = el('div', { className: 'opts' }), notes = el('div', { className: 'notes' });
  const faces = el('div', { className: 'people' }), accuse = el('button', { className: 'go', disabled: true }, 'Pick a person first');
  const show = () => { right.textContent = `${left()} question${left() === 1 ? '' : 's'} left`; };
  const btn = Object.fromEntries(K.IDS.map((id) => [id, el('button', { 'aria-pressed': 'false', onclick: () => { if (over) return; tap(); who = id; mood = 'calm'; draw(); } }, portrait(id), K.PEOPLE[id].name)]));
  faces.append(...Object.values(btn));
  function draw() {
    for (const id of K.IDS) btn[id].setAttribute('aria-pressed', id === who);
    accuse.disabled = !who; accuse.textContent = who ? `${K.PEOPLE[who].name} ate it!` : 'Pick a person first';
    asks.replaceChildren(...(who ? Object.entries(K.ASKS).map(([k, q]) => { const s = K.slot(c, who, k); return el('button', { disabled: heard.includes(s) || !left(), onclick: () => { tap(); heard.push(s); mood = 'talk'; setTimeout(() => { if (mood === 'talk') mood = 'calm'; }, 1500); sp.say(K.PEOPLE[who].name, K.words(s)); notes.append(el('p', {}, el('b', {}, K.PEOPLE[who].name + ': '), K.words(s))); show(); draw(); } }, q); }) : []));
  }
  accuse.onclick = () => {
    over = true; const ok = who === c.thief, n = ok ? streak + 1 : 0; ok ? good() : bad(); best.set('khaya', n); mood = ok ? 'shock' : 'angry'; asks.remove(); accuse.remove(); for (const b of Object.values(btn)) b.disabled = true;
    btn[c.thief].classList.add('wrong'); if (!ok) sp.say(K.PEOPLE[who].name, 'Me? I was telling you the truth the whole time!'); else sp.say(K.PEOPLE[c.thief].name, 'It was only one! Fine, it was the last one!');
    const lies = c.say.filter((s) => s.by === c.thief && s.kind === 'where')[0];
    ending(body, { title: ok ? 'Case closed!' : 'Wrong person!', lines: [`${K.PEOPLE[c.thief].name} ate the gulab jamun, then said “${K.words(lies)}”`, ok ? `You used ${heard.length} questions. A sharp detective needs about ${c.quickest}.` : 'Look for two people whose stories cannot both be true.'], again: () => khaya(false, n), result: ok ? `Kaun Khaya? I caught the gulab jamun thief in ${heard.length} questions.` : 'Kaun Khaya? The gulab jamun thief fooled me. Can you catch them?' });
  };
  sp.say(daily ? 'Today\'s case' : 'New case', 'Someone ate the last gulab jamun in the kitchen. The thief lies about everything. Everyone else tells the truth.');
  body.append(scene('khaya', () => ({ who, mood })), sp.box, faces, asks, accuse, notes); show(); draw();
}

khaya();
