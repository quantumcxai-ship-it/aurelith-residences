/* The still fjord loops; scrolling moves the camera over the water, across the terrace and through the glass to the fire. */
import { Reel, Camera } from './reel.js'
const [info, rests] = await Promise.all(['water', 'rest-water'].map(n => fetch(`media/${n}.json`).then(r => r.json()))), $ = s => document.querySelector(s), v = $('#video1'), title = $('.bottom-text'), beats = [...document.querySelectorAll('.beat')].map(e => ({ e, a: +e.dataset.a, z: +e.dataset.z })), END = info.frames + 30, cl = (v, a, b) => Math.min(b, Math.max(a, v))
let real = false, pos = 0
const reel = new Reel($('#zoom'), { base: 'media/', name: 'water', ...info, rests, fire: true, night: __night('water'), calm: matchMedia('(prefers-reduced-motion: reduce)').matches, small: Math.min(innerWidth, innerHeight) < 600, onready: () => { real = true; paint() } })
function paint() {
  const k = cl((pos - 1) / 26, 0, 1)
  v.classList.toggle('faded', real && pos > .5); if (pos > 3) v.pause(); else if (v.paused) v.play().catch(() => { })
  title.style.opacity = k > 0 ? 1 - k : ''; title.style.translate = `0 ${k * 60}px`
  if (innerWidth < innerHeight) v.style.objectPosition = $('#zoom').style.objectPosition = `${78 - 26 * cl(pos / 110, 0, 1)}% 50%` // narrow screens follow the house
  for (const { e, a, z } of beats) { const o = Math.min(cl((pos - a) / 9, 0, 1), cl((z - pos) / 9, 0, 1)); e.style.opacity = o; e.style.visibility = o ? 'visible' : 'hidden'; e.style.translate = `0 ${pos < (a + z) / 2 ? (1 - o) * 46 : (o - 1) * 46}px`; e.classList.toggle('on', o > .5) }
}
const cam = new Camera(reel, p => { pos = p; reel.seek(Math.min(info.frames - 1, p)); paint() }, 110)
const loop = now => { const s = `media/${__night('water') ? 'night/' : ''}loop.mp4`; if (v.getAttribute('src') === s || now && !__night('water')) return; const t = v.currentTime; v.src = s; v.addEventListener('loadedmetadata', () => { v.currentTime = t; if (pos <= 3) v.play().catch(() => { }) }, { once: true }) }
loop(true); addEventListener('themechange', () => { loop(); reel.look(__night('water')) })
window.__reel = p => cam.go(p * END); window.__rest = () => reel.rest(); window.__wake = () => reel.wake()
window.__state = () => ({ pos, target: cam.target, shown: reel.shown, sharp: reel.sharp.has(Math.round(Math.min(info.frames - 1, pos))), fire: reel.burning && !reel.fv.paused, cached: reel.cache.size, codec: reel.codec })
reel.seek(0); paint(); window.__ready = 1; if (parent === window) { document.body.style.height = '300vh'; $('.hero-outer').style.cssText = 'position:sticky;top:0'; addEventListener('scroll', () => __reel(scrollY / (document.body.scrollHeight - innerHeight))) }
