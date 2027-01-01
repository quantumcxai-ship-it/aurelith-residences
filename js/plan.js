import { Model } from './model.js'
const $ = s => document.querySelector(s), set = (id, t) => { document.getElementById(id).textContent = t }
const model = new Model($('#viewer')); window.__model = model
/* parts of the house: two facts each, and how the model shows it: floor, turn (3 degree steps), closeness, point in the middle */
const PARTS = {
  ground: ['Inside floor area', '363 m² with the wing', 'Rooms', 'Four bedrooms, one long living room', 0, { turn: 0 }],
  second: ['Inside floor area', '151 m² under the roof', 'Rooms', 'Two bedrooms, landing and lounge', 1, { turn: 0 }],
  wing: ['Inside floor area', '103 m²', 'Rooms', 'Three bedrooms, dressing room, two baths', 0, { turn: 0, z: 1.9, at: [13, -1, 4] }],
  terrace: ['Size', '15 by 8 metres', 'Faces', 'The lake and the far peaks', 0, { turn: 56, z: 1.5, at: [0, 11, 3.4] }],
  roof: ['Ridge', '12.4 metres above the floor', 'Slope', 'Forty-five degrees, in slate', 2, { turn: 10 }]
}
const tabs = [...document.querySelectorAll('.seg button')], press = k => tabs.forEach(t => { const on = t.dataset.k === k; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1 })
function part(k) { press(k); const p = PARTS[k];['i1', 'v1', 'i2', 'v2'].forEach((id, n) => set(id, p[n])); model.show(p[4]); model.mark(null); $('#viewer').classList.toggle('near', (p[5].z || 1) > 1.05); model.to(p[5]) }
tabs.forEach((b, i) => {
  b.onclick = () => part(b.dataset.k)
  b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); n.click() } }
})
press('ground'); model.show(0); model.paint()
document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => ({ left: () => model.turn(-10), right: () => model.turn(10), in: () => model.step(1.5), out: () => model.step(1 / 1.5), reset: () => { model.mark(null); model.reset() } })[b.dataset.m]())
/* room finder: name, floor, outlook, width, area, moment of the journey, floor, place in the model */
const ROOMS = [['Hall', 'Ground', 'Lake, far end', '3.1 m', 33, 610, 0, [-1.7, -4, 4.4]], ['Great room', 'Ground', 'Lake', '14.7 m', 104, 740, 0, [1.2, 4.6, 4.4]], ['Kitchen', 'Ground', 'Lake', 'open', 104, 990, 0, [-4.4, 5.6, 4.4]], ['Landing', 'Second', 'Lake and peak', '3.8 m', 19, 1100, 1, [-1.4, 1.0, 7.4]], ['Upper bedroom', 'Second', 'Lake and peak', '5.8 m', 27, 1220, 1, [-5, 1, 7.4]], ['Main bedroom', 'Ground', 'Lake', '4.6 m', 20, 1320, 0, [10.2, 1.6, 4.4]], ['Main bath', 'Ground', 'Lake', '3.6 m', 15, 1420, 0, [16, 1.6, 4.4]]]
const track = $('#track'), fill = $('#fill'), knob = $('#knob'); let x = 1.5 / ROOMS.length
let chosen = -1
function render(look = true) {
  const n = Math.min(ROOMS.length - 1, Math.floor(x * ROOMS.length)), r = ROOMS[n]; fill.style.width = knob.style.left = x * 100 + '%'
  set('dpv', r[0]); set('rf', r[1]); set('rl', r[2]); set('rw', r[3]); set('mov', r[4] + ' m²'); $('#seeRoom').dataset.frame = r[5]
  if (look && chosen !== n) { press(r[6] ? 'second' : 'ground'); const p = PARTS[r[6] ? 'second' : 'ground'];['i1', 'v1', 'i2', 'v2'].forEach((id, q) => set(id, p[q])); model.show(r[6]); model.mark(r[7], r[0]); $('#viewer').classList.add('near'); model.to({ turn: model.v.turn > 30 ? 0 : undefined, z: 1.7, at: r[7] }) } chosen = look ? n : -1
  knob.setAttribute('aria-valuenow', Math.round(x * 100)); knob.setAttribute('aria-valuetext', `${r[0]}, ${r[4]} square metres`)
}
const at = e => { const r = track.getBoundingClientRect(); x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); render() }; let drag = false
track.addEventListener('pointerdown', e => { drag = true; try { track.setPointerCapture(e.pointerId) } catch { } at(e) }); track.addEventListener('pointermove', e => drag && at(e));['pointerup', 'pointercancel'].forEach(t => track.addEventListener(t, () => { drag = false }))
knob.addEventListener('keydown', e => { const s = 1 / ROOMS.length, k = { ArrowRight: s, ArrowUp: s, ArrowLeft: -s, ArrowDown: -s, Home: -1, End: 1 }[e.key]; if (k) { e.preventDefault(); x = Math.min(1, Math.max(0, x + k)); render() } })
render(false)
/* "View floor plan": back to the whole ground floor */
$('#still').addEventListener('click', e => { e.preventDefault(); part('ground') })
/* phones: one card at a time, the dots show which */
const rail = $('.rail'), dots = [...document.querySelectorAll('.dots button')], wide = () => (rail.scrollWidth - rail.clientWidth) / (dots.length - 1) || 1
rail.addEventListener('scroll', () => { const n = Math.round(rail.scrollLeft / wide()); dots.forEach((d, k) => d.classList.toggle('on', k === n)) }, { passive: true })
dots.forEach((d, k) => d.onclick = () => rail.scrollTo({ left: k * wide(), behavior: 'smooth' }))
