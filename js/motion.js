/* How texts and details move, the same way in every section: the calm rise, line by line, of the first screen.
   Only looks change: every word is in the page from the start, and it all stands still for people who ask for reduced motion.
   Nothing starts before its section can really be seen (the sections dissolve into each other), and colours are always the page's own, so light and dark need nothing extra. */
const E = 'cubic-bezier(.16,1,.3,1)', root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], page = location.pathname.split('/').pop().replace('.html', '')
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover: hover) and (pointer: fine)').matches
const CSS = `
.m-wait{opacity:0!important}.m-own{opacity:1;transform:none!important;transition:none!important}
.mw{display:inline-block;clip-path:inset(-.16em -.4em -.2em)}.mi{display:inline-block}
@keyframes m-ring{from{transform:scale(1);opacity:.55}70%,to{transform:scale(3.1);opacity:0}}
@keyframes m-nod{0%,55%,to{translate:0 0}72%{translate:0 4px}}
.pin__dot::after,.left>.dot::after,#pill>.dot::after{content:"";position:absolute;inset:0;border-radius:50%;background:currentColor;animation:m-ring 2.8s ease-out infinite;animation-play-state:paused;pointer-events:none}
.pin__dot{color:#fff}.pin--door .pin__dot::after{animation-delay:1.1s}.left>.dot,#pill>.dot{position:relative;color:var(--copper)}#pill>.dot::after{opacity:.4}
.scroll__disc svg{animation:m-nod 2.6s ease-in-out 2.4s infinite;animation-play-state:paused}
.m-live :is(.pin__dot,#hero:not(.hide) .left>.dot,#houseCard.show .dot,#inside:not(.hide) .dot)::after,.m-live .scroll__disc svg{animation-play-state:running}
.btn svg,.viewlink svg,.tool svg,.ctl svg,#panel-left svg,.card__thumb img,.sim .thumb img,#panel-right>img,.btn,.btn-line,.beat-go,.pill,.tool,.ctl button,#panel-right button{transition-property:background,background-color,border-color,color,box-shadow,opacity,transform,translate,scale,rotate;transition-duration:.35s;transition-timing-function:${E}}
:is(.btn,.btn-line,.beat-go,.pill,.tool,.ctl button,#panel-right button):active{scale:.97;transition-duration:.12s}
@media(hover:hover){.btn:hover svg,.viewlink:hover svg{translate:4px 0}#panel-left [role=button]:hover svg{translate:0 3px}.tool:not(.map):hover svg{translate:0 -2px}.ctl [data-m=left]:hover svg{rotate:-14deg}.ctl [data-m=right]:hover svg{rotate:14deg}.ctl :is([data-m=in],[data-m=out],[data-m=reset]):hover svg{scale:1.14}
.card:hover .card__thumb img,.sim:hover .thumb img,#panel-right:hover>img{scale:1.06}.card__thumb img,.sim .thumb img,#panel-right>img{transition-duration:.9s}.beat-go:hover{translate:0 -2px}}`

/* ---------- the movements ---------- */
const wait = (...l) => l.flat().forEach(e => e?.classList.add('m-wait')), go = e => e.classList.remove('m-wait')
/* a box comes up softly; its end is whatever the page says, so nothing is left behind */
const rise = (e, d = 0, { y = 16, x = 0, ms = 900 } = {}) => { if (!e) return; go(e); return e.animate([{ opacity: 0, translate: `${x}px ${y}px`, offset: 0 }], { duration: ms, delay: d, easing: E, fill: 'backwards' }) }
const row = (l, d = 0, step = 70, o) => l.forEach((e, k) => rise(e, d + k * step, o))
/* a text rises line by line out of its own line; afterwards the text is exactly as it was */
function lines(e, d = 0, { ms = 1050, step = 95 } = {}) {
  if (!e || e._m) return; go(e); const html = e.innerHTML, words = [], walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), texts = []; while (walk.nextNode()) texts.push(walk.currentNode)
  for (const t of texts) { if (!t.data.trim()) continue; const f = document.createDocumentFragment(); for (const w of t.data.split(/(\s+)/)) { if (!w) continue; if (!w.trim()) { f.append(w); continue } const a = document.createElement('span'), b = document.createElement('span'); a.className = 'mw'; b.className = 'mi'; b.textContent = w; a.append(b); f.append(a); words.push(a) } t.replaceWith(f) }
  let line = -1, top = -1e9, n = 0; const plan = words.map(w => { const y = w.offsetTop; if (Math.abs(y - top) > 3) { line++; top = y; n = 0 } return d + line * step + n++ * 16 })
  e._m = 1; const all = words.map((w, k) => w.firstChild.animate([{ translate: '0 1.05em', opacity: 0 }, { opacity: 1, offset: .45 }, { translate: '0 0', opacity: 1 }], { duration: ms, delay: plan[k], easing: E, fill: 'backwards' }))
  const done = e.innerHTML; Promise.allSettled(all.map(a => a.finished)).then(() => { e._m = 0; if (e.innerHTML === done) e.innerHTML = html })
}
/* a figure runs up to its value; it starts with as many digits as it ends with, so nothing beside it moves */
function count(e, d = 0, ms = 1300) {
  const t = e && [...e.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.data)); if (!t || e._c) return; const text = t.data, [s] = text.match(/\d+(\.\d+)?/), to = +s, dec = (s.split('.')[1] || '').length, whole = s.split('.')[0].length, from = whole > 1 ? 10 ** (whole - 1) : 0, put = v => { t.data = last = text.replace(s, v.toFixed(dec)) }; let last = text, t0 = 0
  e._c = 1; put(from); const run = now => { if (t.data !== last) { e._c = 0; return } t0 ||= now + d; const k = Math.min(1, Math.max(0, (now - t0) / ms)); put(from + (to - from) * (1 - (1 - k) ** 4)); if (k < 1) requestAnimationFrame(run); else { t.data = text; e._c = 0 } }; requestAnimationFrame(run)
}
/* a line drawing is drawn, wall after wall */
function draw(svg, d = 0) {
  if (!svg || svg._d) return; go(svg); svg._d = 1; const html = svg.innerHTML; for (const p of [...svg.querySelectorAll('path')]) { const parts = (p.getAttribute('d').match(/M[^M]+/g) || []).map(s => { const q = p.cloneNode(); q.setAttribute('d', s); return q }); p.replaceWith(...parts) }
  const all = [...svg.querySelectorAll('path,rect,circle')], step = Math.min(36, 900 / all.length); all.forEach(p => p.setAttribute('pathLength', 1)); Promise.allSettled(all.map((p, k) => p.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1, opacity: 0 }, { opacity: 1, offset: .1 }, { strokeDasharray: '1 1', strokeDashoffset: 0, opacity: 1 }], { duration: 800, delay: d + k * step, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' }).finished)).then(() => { svg.innerHTML = html; svg._d = 0 })
}
const settle = (i, d = 0) => i?.animate([{ scale: 1.14 }, { scale: 1 }], { duration: 1700, delay: d, easing: E, fill: 'backwards' })
/* a label whose words change on the spot: the new ones come up, towards the reader */
const swap = (...ids) => ids.forEach(id => { const e = $('#' + id); if (!e) return; let was = e.textContent; new MutationObserver(() => { if (e._m || e.textContent === was) return; was = e.textContent; e._s?.cancel(); e._s = e.animate([{ opacity: 0, translate: '0 .55em' }, { opacity: 1, translate: '0 0' }], { duration: 420, easing: E }) }).observe(e, { childList: true, characterData: true, subtree: true }) })
/* run when a class or style makes something appear, every time it does */
const appears = (e, is, run) => { if (!e) return; let was = is(e); new MutationObserver(() => { const now = is(e); if (now && !was) run(e); was = now }).observe(e, { attributes: true, attributeFilter: ['class', 'style'] }) }

/* ---------- when can this section be seen? ---------- */
const frame = window.frameElement, seen = () => { if (!frame) return true; const r = frame.getBoundingClientRect(); return r.bottom > innerHeight * .12 && r.top < innerHeight * .88 && +parent.getComputedStyle(frame).opacity > .35 && frame.style.visibility !== 'hidden' }
const queue = []; let shown = false
const first = fn => shown ? fn() : queue.push(fn) // once, as soon as the section is there
const eye = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { eye.unobserve(x.target); x.target._go?.() } }), { threshold: .2, rootMargin: '0px 0px -6% 0px' })
const when = (e, fn) => { if (e) { e._go = fn; first(() => eye.observe(e)) } } // once, when it comes onto the screen
/* entrances that the page starts by itself on loading, while nobody can see them, are kept for that moment */
const held = new Set(), hold = () => { for (const a of document.getAnimations()) if (a instanceof CSSAnimation && a.effect.getTiming().iterations !== Infinity && !held.has(a)) { a.pause(); a.currentTime = 0; held.add(a) } }
function check() {
  const on = !document.hidden && seen(); if (root.classList.contains('m-live') !== on) { root.classList.toggle('m-live', on); float?.[on ? 'play' : 'pause']() }
  if (on && !shown) { shown = true; clearInterval(timer); timer = setInterval(check, 500); (frame ? parent : window).removeEventListener('scroll', later); held.forEach(a => a.play()); queue.forEach(f => f()) } else if (!shown && page !== 'hero') hold()
}
let timer, float, tick = 0; function later() { tick ||= requestAnimationFrame(() => { tick = 0; check() }) } // while it is being looked at, scrolling costs nothing

const PAGES = {
  hero() { // the name leans a little with the pointer, behind the house
    const t = $('.hero__title'); if (!fine || !t) return; let x = 0, y = 0, a = 0, b = 0, raf = 0
    const run = () => { x += (a - x) * .07; y += (b - y) * .07; t.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`; raf = Math.abs(a - x) + Math.abs(b - y) > .05 ? requestAnimationFrame(run) : 0 }, to = (p, q) => { a = p; b = q; raf ||= requestAnimationFrame(run) }
    addEventListener('pointermove', e => to((e.clientX / innerWidth - .5) * -16, (e.clientY / innerHeight - .5) * -9), { passive: true }); root.addEventListener('pointerleave', () => to(0, 0))
  },
  opening() {
    for (const h of $$('.sec-head')) { const t = h.querySelector('h2'), s = h.querySelector('.side'), p = [...s.querySelectorAll('p')]; t.classList.add('m-own'); s.classList.add('m-own'); wait(t, p); when(t, () => lines(t)); when(s, () => p.forEach((e, k) => lines(e, 160 + k * 180, { step: 60 }))) }
    $$('.cards .card').forEach((c, k) => when(c, () => { const d = k * 150; settle(c.querySelector('.img img'), d); lines(c.querySelector('h3'), d + 260); rise(c.querySelector('.price'), d + 340, { y: 10 }); rise(c.querySelector('.loc'), d + 420, { y: 10 }); c.querySelectorAll('.stat').forEach((s, n) => { rise(s, d + 500 + n * 80, { y: 10 }); count(s, d + 500 + n * 80) }) }))
    when($('.proc-box'), () => { lines($('#procTitle'), 200); lines($('#procDesc'), 300, { step: 60 }); rise($('.btn-line'), 560); row($$('.proc-nav button'), 620, 70, { x: -10, y: 0 }) })
    const v = $('.plan-inset'); wait(v); when($('.proc-img'), () => { settle($('#procImg')); draw(v, 700) }); swap('procTitle', 'procDesc')
    $$('.chart').forEach((c, k) => when(c, () => { lines(c.querySelector('.t'), k * 150 + 120); count(c.querySelector('.v'), k * 150 + 150) }))
  },
  water() {
    const h = $('.bottom-text h1'), p = $('.bottom-text p'); wait(h, p); first(() => { lines(h, 80, { ms: 1250, step: 130 }); lines(p, 480, { step: 70 }) })
    $$('.beat').forEach(b => appears(b, e => e.style.visibility === 'visible', () => { if (!shown) return; lines(b.querySelector('h2')); lines(b.querySelector('p'), 140, { step: 70 }); rise(b.querySelector('.beat-go'), 320) }))
  },
  plan() {
    const left = [$('.back'), $('.brand'), ...$$('.seg button')], info = $$('.info .lab,.info .val'), stats = $$('.zbl .stat'), tools = $$('.zbr .tool'), ctl = $$('.ctl button'), cards = $$('.rail .card'), chips = $$('.chip'), sims = $$('.sim'), mini = $('.mini .plan'), view = $('.viewlink'), br = $$('.mini .br')
    wait(left, info, stats, tools, ctl, cards, mini, view, br)
    first(() => { row(left, 0, 55, { y: 10 }); info.forEach((e, k) => lines(e, 260 + k * 90)); row(cards, 120, 130, { y: 0, x: 34, ms: 1100 }); $$('.spec b').forEach((e, k) => count(e, 320 + k * 90)); row(chips, 520, 70, { y: 10 }); row(sims, 640, 90, { y: 14 }); rise(view, 300, { y: 8 }); row(br, 320, 40, { y: 0 }); draw(mini, 380); row(stats, 420, 80, { y: 0, x: -12 }); stats.forEach((e, k) => count(e.querySelector('b'), 420 + k * 80)); row(ctl, 420, 55, { y: 14 }); row(tools, 480, 70, { y: 14 }) })
    swap('i1', 'v1', 'i2', 'v2', 'rf', 'rl', 'rw', 'dpv', 'mov')
  },
  journey() { // "Drop your pin" and its card have their own entrance, which now waits for the visitor
    first(() => { count($('#cNum'), 350); lines($('#heroCard h3'), 420) }); swap('pillName', 'pillSub', 'floor')
    const show = e => e.classList.contains('show'), parts = (e, sel, d) => { const l = [...e.querySelectorAll(sel)]; row(l, d, 50, { y: 12, ms: 750 }); l.forEach((x, k) => { if (x.matches('.num')) count(x, d + k * 50); else x.querySelectorAll('dd').forEach(n => /^\d/.test(n.textContent) && count(n, d + k * 50)) }) }
    appears($('#houseCard'), show, e => parts(e, ':scope>:not(.x,hr)', 120)); appears($('#question'), show, e => { lines(e.querySelector('h2'), 120); row([...e.querySelectorAll('.btn')], 300, 90, { y: 10 }) }); appears($('#summary'), show, e => parts(e, '.panel>:not(hr)', 240))
    appears($('#inside'), e => !e.classList.contains('hide'), () => rise($('#pill'), 0, { y: -10, ms: 700 }))
  },
  closing() {
    const name = $('#hero-section>div>span'), pl = $('#panel-left'), pr = $('#panel-right'), q = $('#section2>div:nth-of-type(2) p'), foot = $('#section2>div:last-child'), bar = foot.children[0], icon = foot.querySelector('svg'), note = foot.querySelector('p'), rock = $('#sculpture')
    wait(name, pl, pr, q, bar, icon, note); first(() => { lines(name, 0, { ms: 1500 }); go(pl); lines(pl.querySelector('p'), 420); pl.querySelector('div').animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 1100, delay: 620, easing: E, fill: 'backwards' }); rise(pr, 520, { y: 24 }); settle(pr.querySelector('img'), 520); lines(pr.querySelector('p'), 760) })
    when(q, () => lines(q, 0, { ms: 1300, step: 150 })); when(foot, () => { go(bar); bar.animate([{ scale: '1 0', transformOrigin: 'top' }, { scale: '1 1', transformOrigin: 'top' }], { duration: 900, easing: E }); draw(icon, 420); lines(note, 620, { step: 70 }) })
    float = rock.animate([{ translate: '0 5px' }, { translate: '0 -7px' }], { duration: 5200, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }); float.pause() // the island floats
  }
}
if (!calm && PAGES[page] && Element.prototype.animate) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); PAGES[page]()
  timer = setInterval(check, 120); check()
  if (!shown) (frame ? parent : window).addEventListener('scroll', later, { passive: true }); document.addEventListener('visibilitychange', check)
}
