/* One scroll, one film: from the air to the front door, through every room and out to the lake. Nothing needs to be tapped. */
import { Reel, Camera } from './reel.js'
const $ = s => document.querySelector(s), [info, track, rests] = await Promise.all(['journey', 'track', 'rest-journey'].map(n => fetch(`media/${n}.json`).then(r => r.json())))
const F = info.frames, END = F + 190, at = Object.fromEntries(info.starts), app = $('#app'), plane = $('#plane'), still = $('#still'), scrub = $('#scrub'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const LINE = { drop: 16, fly: 130, near: 350, card: [408, 552], inside: 592, out: at.terrace, ask: F - 70, home: F + 62 }
const ROOMS = [[0, 'The hall', 'Ground floor'], [690, 'The table', 'Ground floor'], [722, 'The living room', 'Ground floor'], [852, 'The fire', 'Ground floor'], [at.kitchen, 'The kitchen', 'Ground floor'], [at.landing, 'The landing', 'Second floor'], [at.bedroom4, 'The upper bedroom', 'Second floor'], [at.bedroom, 'The main bedroom', 'Ground floor, the wing'], [at.bathroom, 'The bath', 'Ground floor, the wing'], [at.terrace, 'The terrace side', 'Towards the lake'], [at.lake, 'The lake', 'From the terrace']]
/* ---------- the 16:9 picture covers the window; narrow screens follow what matters ---------- */
const LOOK = [[560, 50], [640, 50], [720, 52], [800, 62], [900, 50], [at.kitchen, 55], [at.landing, 56], [at.bedroom4, 60], [at.bedroom, 45], [at.bathroom, 48], [at.terrace, 58], [at.terrace + 170, 46], [at.lake, 62], [F, 54]]
const lerp = (a, b, t) => a + (b - a) * t, ease = t => (t = Math.min(1, Math.max(0, t)), t * t * (3 - 2 * t))
function house(f) { const k = Math.min(track.length - 1.001, f / 4), i = Math.floor(k); return [lerp(track[i][0], track[i + 1][0], k - i), lerp(track[i][1], track[i + 1][1], k - i)] }
function centre(f) { if (f < 480) return house(f)[0]; if (f < 560) return lerp(house(480)[0], 50, (f - 480) / 80); let i = 1; while (i < LOOK.length - 1 && f > LOOK[i][0]) i++; const [a, x] = LOOK[i - 1], [b, y] = LOOK[i]; return lerp(x, y, ease((f - b + 60) / 60 > 0 && b - a > 90 ? (f - b + 60) / 60 : b - a > 90 ? 0 : (f - a) / (b - a))) }
function layout(f) {
  const W = innerWidth, H = innerHeight, r = 16 / 9, w = Math.max(W, H * r), h = w / r
  plane.style.width = w + 'px'; plane.style.height = h + 'px'; const x = Math.min(0, Math.max(W - w, W / 2 - w * (W / H < 1 ? centre(f) : 50) / 100)); plane.style.transform = `translate3d(${x}px,${(H - h) / 2}px,0)`
}
/* ---------- overlays, each tied to a stretch of the film ---------- */
const marker = Object.assign(document.createElement('div'), { className: 'mk', id: 'm6', innerHTML: '<b><span class="dot"></span>Aurelith <em>lamps on</em></b><i></i>' }); $('#markers').append(marker)
const ui = { hero: $('#hero'), street: $('#street'), inside: $('#inside') }, pin = $('#pin'), tag = $('#tag'), flag = (e, c, on) => { if (e.classList.contains(c) !== on) e.classList.toggle(c, on) }
let dropped = null, room = -1, arrow = ' <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h10M8.5 3.5 13 8l-4.5 4.5"/></svg>'
function drop(on) {
  if (dropped === on) return; dropped = on; const b = $('#cBtn'); b.className = 'btn ' + (on ? 'solid' : 'ghost'); b.innerHTML = on ? 'Fly down to the house' + arrow : '<span>Scroll to drop your pin</span>'; b.style.cursor = 'pointer';
  [pin, tag, $('#pin .ring')].forEach(e => e.getAnimations().forEach(a => a.cancel())); pin.style.opacity = tag.style.opacity = on ? 1 : 0; if (!on || reduce) return
  pin.animate([{ opacity: 0, transform: 'translateY(calc(var(--u)*-70))' }, { opacity: 1, transform: 'none', offset: .62 }, { transform: 'translateY(calc(var(--u)*-9))', offset: .82 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.33,0,.67,1)' })
  $('#pin .ring').animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.35)', opacity: .9, offset: .55 }, { transform: 'none', opacity: 1 }], { duration: 560, delay: 180, fill: 'backwards' })
  tag.animate([{ opacity: 0, transform: 'translate(-50%,calc(var(--u)*8)) scale(.92)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 260, delay: 380, fill: 'backwards', easing: 'cubic-bezier(.22,1,.36,1)' })
}
function stage(f) {
  const L = LINE, asking = f >= L.ask && f < L.home, home = f >= L.home, inside = f >= L.inside && f < L.ask, card = f >= L.card[0] && f < L.card[1]
  flag(ui.hero, 'hide', f > L.fly); flag(ui.street, 'hide', f <= L.fly || f > L.card[1] + 20); flag(ui.inside, 'hide', !inside); drop(f >= L.drop)
  const [x, y] = house(f); $('#pinA').style.left = marker.style.left = x + '%'; $('#pinA').style.top = marker.style.top = y + '%'
  pin.parentNode.style.opacity = f < L.near ? 1 : 0; pin.parentNode.style.transition = marker.style.transition = 'opacity .3s'; marker.style.opacity = f >= L.near && f < L.card[0] - 12 ? 1 : 0; marker.style.pointerEvents = 'none'
  flag($('#houseCard'), 'show', card); flag($('#goBtn'), 'off', f > L.card[0] - 30)
  let r = 0; while (r + 1 < ROOMS.length && f >= ROOMS[r + 1][0]) r++
  if (r !== room) { room = r; $('#pillName').textContent = ROOMS[r][1]; $('#pillSub').textContent = ROOMS[r][2]; $('#floor').textContent = 'Aurelith · ' + ROOMS[r][2] }
  flag($('#question'), 'show', asking); flag($('#summary'), 'show', home); flag($('#scene'), 'blur', home)
}
const reel = new Reel(scrub, { base: 'media/', name: 'journey', ...info, rests, fire: true, calm: reduce, night: __night('journey'), small: Math.min(innerWidth, innerHeight) < 600, onready: () => { reel.canvas.classList.add('on'); still.classList.remove('on') } })
let pos = 0; const paint = p => { pos = p; layout(p); stage(p); reel.seek(Math.min(F - 1, p)) }, cam = new Camera(reel, paint, 120)
window.__reel = p => { const t = p * (END - 1); if (Math.abs(t - cam.pos) > 420) cam.pos = t - Math.sign(t - cam.pos) * 30; cam.go(t) }
window.__at = f => f / (END - 1); window.__rest = () => reel.rest(); window.__wake = () => reel.wake()
window.__tour = window.__state = () => ({ pos: Math.round(pos), exact: pos, target: cam.target, shown: reel.shown, sharp: reel.sharp.has(Math.round(pos)), fire: reel.burning && !reel.fv.paused, cached: reel.cache.size, parts: reel.parts.filter(p => p && !p.wait).length, room: ROOMS[room]?.[1], codec: reel.codec })
addEventListener('themechange', () => reel.look(__night('journey')))
const go = f => parent.__go?.('journey', null, f)
$('#cBtn').onclick = () => go(pos < LINE.drop ? 60 : 500); $('#goBtn').onclick = () => go(500); $('#enter').onclick = () => go(720); $('#yes').onclick = () => go(END); $('#no').onclick = () => go(500); $('#again').onclick = () => go(0); $('#hcX').style.display = 'none'
addEventListener('resize', () => { layout(pos); reel.drawn = ''; reel.draw() }); paint(0)
const ready = () => app.classList.add('ready'); still.decode().then(ready, ready); setTimeout(ready, 1400); window.__ready = 1
if (parent === window) { document.documentElement.style.cssText = document.body.style.cssText = 'height:auto;overflow:visible'; document.body.style.height = END * 6.5 + innerHeight + 'px'; addEventListener('scroll', () => __reel(scrollY / (document.body.scrollHeight - innerHeight))) }
