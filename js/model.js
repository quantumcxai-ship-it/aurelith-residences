/* The house as a model on the table. It stands still until someone takes hold of it: drag to turn, pinch, + and - to come closer, drag to move while close.
   Every 3 degrees is a rendered picture; while turning a small film of them plays, at rest the sharp picture takes over.
   Until that film can be shown (or if it never can) the sharp pictures follow the hand themselves; if not even they arrive, the drawn plan is shown. */
import { Reel } from './reel.js'
const N = 120, D2R = Math.PI / 180, C = [[5, 3.7, 4.2], [5, 3.7, 6], [5, 3.7, 7]], TILT = [33, 33, 50], SHIFT = [-.05, -.03, 0], DIST = 57, FOC = 1 / Math.tan(20.5 * D2R), ease = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v))
/* where a point of the house is in the picture (0..1) */
export function project([x, y, z], floor, turn) {
  const a = turn * 3 * D2R, t = TILT[floor] * D2R, [cx, cy, cz] = C[floor], n = [Math.sin(a) * Math.sin(t), -Math.cos(a) * Math.sin(t), Math.cos(t)], r = [Math.cos(a), Math.sin(a), 0], u = [n[1] * r[2] - n[2] * r[1], n[2] * r[0] - n[0] * r[2], n[0] * r[1] - n[1] * r[0]], p = [x - cx, y - cy, z - cz], dot = (v, w) => v[0] * w[0] + v[1] * w[1] + v[2] * w[2], k = FOC / (DIST - dot(p, n))
  return [.5 + dot(p, r) * k / 2, .5 - dot(p, u) * k / 2 + SHIFT[floor]]
}
export class Model {
  constructor(box, { base = 'media/', onmove } = {}) {
    this.box = box; this.base = base; this.onmove = onmove; this.v = { turn: 0, z: 1, x: 0, y: 0 }; this.floor = -1; this.reels = []; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.sheet = box.querySelector('.sheet'); this.canvas = [0, 1, 2].map(() => this.sheet.appendChild(Object.assign(document.createElement('canvas'), { hidden: true, style: 'opacity:0' }))); this.sharp = this.sheet.appendChild(Object.assign(new Image(), { className: 'sharp', fetchPriority: 'high', alt: '', draggable: false })); this.pin = this.sheet.appendChild(Object.assign(document.createElement('div'), { className: 'mpin', hidden: true }))
    this.from = () => base + (document.documentElement.dataset.theme === 'light' ? 'light/' : ''); addEventListener('themechange', () => { this.reels.forEach(r => r?.look(this.from())); this.settle(); this.wait() }); // on white by day, on deep blue by night
    this.sharp.addEventListener('load', () => { this.drawing(false); if (!this.live && this.moving) this.follow() }); this.small = Math.min(innerWidth, innerHeight) < 600; this.ptr = new Map(); this.listen(); new ResizeObserver(() => this.paint()).observe(box)
  }
  show(f) {
    if (f === this.floor) return; this.floor = f; this.canvas.forEach((c, i) => { (this.reels[i]?.canvas || c).hidden = i !== f }); this.hide()
    this.reels[f] ??= new Reel(this.canvas[f], { base: this.base, from: this.from(), name: 'turn' + f, frames: N, seg: N, small: this.small, w: this.small ? 720 : 1080, h: this.small ? 720 : 1080, blend: true, onready: () => { this.reels[f].canvas.style.opacity = 1; if (this.floor === f) this.drawing(false); if (this.floor === f && this.sharp.getAttribute('src') !== this.face()) this.hide() } }); this.paint(); this.settle(); this.wait()
  }
  /* can the film of this floor be seen? Only then may the sharp picture go */
  get live() { const r = this.reels[this.floor]; return !!r && !!r.on && r.shown >= 0 && !r.stale }
  hide() { if (this.live) this.sharp.classList.remove('on') }
  /* the picture in the new colours is slow to come: the drawing stands in, never a dark house on a white page */
  wait() { clearTimeout(this.tint); this.tint = setTimeout(() => this.cover(), 1200) }
  cover() { if (this.live || this.sharp.complete && this.sharp.naturalWidth && this.sharp.getAttribute('src') === this.face()) return; this.sharp.classList.remove('on'); this.reels.forEach(r => { if (r?.stale) { r.ghost?.remove(); r.ghost = null; r.canvas.style.opacity = 0 } }); this.drawing(true) }
  face() { const t = Math.round(this.v.turn / 2) * 2; return `${this.from()}turn/${this.floor}-${String(((t % N) + N) % N).padStart(3, '0')}.webp` }
  follow() { const src = this.face(); if (this.sharp.complete && this.sharp.getAttribute('src') !== src) { this.sharp.src = src; this.sharp.classList.add('on') } }
  /* the last resort: the plan as a drawing */
  drawing(on) {
    if (!on) { clearTimeout(this.late); this.late = 0; if (this.plan) this.plan.hidden = true; return }
    if (!this.plan) { const d = document.querySelector('.mini .plan'); if (!d) return; this.plan = document.createElement('div'); this.plan.className = 'drawn'; this.plan.style.cssText = 'position:absolute;inset:22%;color:#fff;text-align:center;font:500 13px/1.5 var(--f-ui);pointer-events:none'; const g = d.cloneNode(true); g.classList.remove('m-wait'); g.style.cssText = 'width:100%;height:100%;opacity:.85'; this.plan.append(g, Object.assign(document.createElement('p'), { textContent: 'Plan of the ground floor. The model is on its way.' })); this.sheet.append(this.plan) }
    const light = document.documentElement.dataset.theme === 'light'; this.plan.style.color = light ? '#1b2433' : '#fff'; this.plan.firstChild.setAttribute('stroke', 'currentColor'); this.plan.hidden = false
  }
  size() { return this.sheet.offsetWidth }
  limit() { const m = Math.max(0, this.size() * (this.v.z - .62) / 2); this.v.x = clamp(this.v.x, -m, m); this.v.y = clamp(this.v.y, -m, m) }
  paint() {
    if (this.floor < 0) return; const v = this.v, t = ((v.turn % N) + N) % N; this.limit(); this.sheet.style.transform = `translate(-50%,-50%) translate(${v.x}px,${v.y}px) scale(${v.z})`
    this.reels[this.floor].seek(Math.min(N - 1, t)); if (this.moving) this.live ? this.hide() : this.follow(); if (this.spot) { const [x, y] = project(this.spot, this.floor, t); this.pin.style.left = x * 100 + '%'; this.pin.style.top = y * 100 + '%'; this.pin.style.scale = 1 / v.z } this.onmove?.(v)
  }
  /* at rest: the nearest sharp picture */
  settle() {
    clearTimeout(this.rest); this.rest = setTimeout(() => {
      this.moving = false; const t = Math.round(this.v.turn / 2) * 2, f = this.floor, n = ((t % N) + N) % N, src = `${this.from()}turn/${f}-${String(n).padStart(3, '0')}.webp`, done = () => { if (this.floor === f && this.v.turn === t && this.sharp.getAttribute('src') === src) { this.sharp.classList.add('on'); this.drawing(false); this.tries = 0 } },
        fail = () => { if (this.sharp.getAttribute('src') !== src || this.sharp.naturalWidth) return; if (!this.live) this.drawing(true); this.sharp.removeAttribute('src'); this.sharp.classList.remove('on'); clearTimeout(this.again); this.again = setTimeout(() => this.settle(), Math.min(20000, 1000 * 2 ** (this.tries = (this.tries || 0) + 1))) }
      if (this.v.turn !== t) this.v.turn = t, this.paint(); if (this.sharp.getAttribute('src') !== src) { this.hide(); this.sharp.src = src } if (!this.sharp.naturalWidth && !this.live) this.late ||= setTimeout(() => this.live || this.drawing(true), 5000); this.sharp.decode().then(done, fail)
    }, 140)
  }
  turned() { this.moving = true; const r = this.reels[this.floor]; if (r) r.wanted = true; this.hide(); if (!this.live) this.follow(); this.box.dataset.used = 1 }
  /* glide to a view: {turn, z} and optionally a point of the house to put in the middle */
  to(view, ms = 900) {
    cancelAnimationFrame(this.raf); const a = { ...this.v }, turn = view.turn ?? a.turn, d = view.turn == null ? 0 : ((turn - a.turn) % N + N * 1.5) % N - N / 2, z = view.z ?? 1; let x = view.x ?? 0, y = view.y ?? 0
    if (view.at) { const [px, py] = project(view.at, this.floor, turn); x = (.5 - px) * this.size() * z; y = (.5 - py) * this.size() * z }
    if (Math.abs(d) > .01) this.turned(); const t0 = performance.now(), run = now => { const k = this.calm ? 1 : Math.min(1, (now - t0) / ms), e = ease(Math.max(0, k)); this.v = { turn: a.turn + d * e, z: a.z + (z - a.z) * e, x: a.x + (x - a.x) * e, y: a.y + (y - a.y) * e }; this.paint(); if (k < 1) this.raf = requestAnimationFrame(run); else this.settle() }; this.raf = requestAnimationFrame(run)
  }
  mark(at, name) { this.spot = at; this.pin.hidden = !at; if (at) { this.pin.innerHTML = `<b></b><i></i>`; this.pin.firstChild.textContent = name } this.paint() }
  zoom(k, cx, cy) { // towards a point of the window
    const v = this.v, r = this.box.getBoundingClientRect(), s = getComputedStyle(this.sheet), ox = (cx ?? r.left + parseFloat(s.left)) - r.left - parseFloat(s.left), oy = (cy ?? r.top + parseFloat(s.top)) - r.top - parseFloat(s.top), z = clamp(v.z * k, .8, 4), q = z / v.z; v.x = ox - (ox - v.x) * q; v.y = oy - (oy - v.y) * q; v.z = z; this.box.dataset.used = 1; this.box.classList.toggle('near', z > 1.05); this.paint(); this.settle()
  }
  step(k) { const r = { ...this.v }; this.box.dataset.used = 1; this.to({ turn: r.turn, z: clamp(r.z * k, .8, 4), x: r.x * (clamp(r.z * k, .8, 4) / r.z), y: r.y * (clamp(r.z * k, .8, 4) / r.z) }, 320); this.box.classList.toggle('near', r.z * k > 1.05) }
  turn(n) { this.to({ turn: Math.round(this.v.turn / 2) * 2 + n, z: this.v.z, x: this.v.x, y: this.v.y }, 700) }
  listen() {
    const b = this.box, p = this.ptr
    b.addEventListener('pointerdown', e => { if (e.button > 2) return; cancelAnimationFrame(this.raf); clearTimeout(this.rest); p.set(e.pointerId, [e.clientX, e.clientY]); try { b.setPointerCapture(e.pointerId) } catch { } this.pan = e.button > 0 || e.shiftKey; this.speed = 0; b.classList.add('held') })
    b.addEventListener('pointermove', e => {
      const q = p.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]
      if (p.size === 2) { const o = [...p].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(q[0] - o[0], q[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); this.v.x += dx / 2; this.v.y += dy / 2; if (d0 > 8) this.zoom(d1 / d0, (e.clientX + o[0]) / 2, (e.clientY + o[1]) / 2) }
      else if (this.pan || this.v.z > 1.05) { const y = this.v.y += dy; this.v.x += dx; this.paint(); const left = y - this.v.y; if (left && parent !== window) parent.scrollBy({ top: -left, behavior: 'instant' }) } // at the edge of the model the page scrolls on
      else if (dx) { const k = -dx * N / Math.max(700, this.size() * 1.6); this.v.turn += k; this.speed = this.speed * .6 + k * .4; this.last = e.timeStamp; this.turned(); this.paint() }
      q[0] = e.clientX; q[1] = e.clientY
    })
    const up = e => { if (!p.delete(e.pointerId) || p.size) return; b.classList.remove('held'); if (e.timeStamp - this.last > 60) this.speed = 0; const run = () => { if (Math.abs(this.speed) < .04 || this.calm) return this.settle(); this.v.turn += this.speed; this.speed *= .9; this.paint(); this.raf = requestAnimationFrame(run) }; run() }
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault())
    b.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); this.zoom(Math.exp(-e.deltaY * .01), e.clientX, e.clientY) }, { passive: false }) // plain scrolling always moves the page
    b.addEventListener('dblclick', e => this.v.z > 1.05 ? this.reset() : this.zoom(2, e.clientX, e.clientY))
    b.addEventListener('keydown', e => { const k = { ArrowLeft: () => this.turn(-6), ArrowRight: () => this.turn(6), '+': () => this.step(1.4), '=': () => this.step(1.4), '-': () => this.step(1 / 1.4), 0: () => this.reset(), Escape: () => this.reset() }[e.key]; if (k) { e.preventDefault(); k() } })
  }
  reset() { this.box.classList.remove('near'); this.to({ turn: 0, z: 1 }) }
}
