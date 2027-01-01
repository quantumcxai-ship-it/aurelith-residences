/* First screen: the phone menu and the round button. The wind is a seamless loop, by day and by night. */
(function () {
  'use strict'
  const mq = matchMedia('(max-width: 1000px)'), burger = document.getElementById('burger'), menu = document.getElementById('menu')
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open)
    burger.setAttribute('aria-expanded', String(open))
    menu.toggleAttribute('inert', mq.matches && !open)
  }
  burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')))
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false) })
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); burger.focus() } })
  mq.addEventListener('change', () => setMenu(false)); setMenu(false)
  /* ---------- wind and light ---------- */
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, size = Math.min(innerWidth, innerHeight) < 600 ? 's' : 'l', mode = document.getElementById('mode')
  const day = document.getElementById('day'), night = document.getElementById('night'), nights = [...document.querySelectorAll('.night')], dark = () => root.dataset.theme === 'dark'
  let seen = true, timer = 0, loaded = null
  const play = v => { if (seen && !document.hidden && !calm) v.play().catch(() => { }) }
  const file = (v, n) => { if (!v.src && !calm) { v.preload = 'auto'; v.style.opacity = 0; v.addEventListener('playing', () => { if (v.style.opacity !== '') match(v, n) ? v.style.opacity = '' : v.remove() }); v.src = `media/hero/${n}-${size}.mp4` } }
  // the moving picture is shown only where its empty background has exactly the page's colour; otherwise the photograph stays
  const match = (v, n) => { const c = document.createElement('canvas'), want = n === 'day' ? [255, 255, 255] : [19, 27, 38]; c.width = c.height = 1; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(v, v.videoWidth * .45, 4, 4, 4, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return want.every((x, k) => Math.abs(x - d[k]) < 7) }
  // the night pictures are fetched once the day is on screen, so that the switch is instant
  const loadNight = () => loaded ??= Promise.all([...document.querySelectorAll('.night img')].map(i => { i.src = mq.matches ? i.dataset.src.replace('.webp', '-m.webp') : i.dataset.src; return i.decode().catch(() => { }) })).then(() => { if (!(navigator.connection?.downlink < 8)) file(night, 'night'); nights.forEach(n => { n.offsetWidth; n.classList.add('ready') }) })
  const show = first => {
    mode.setAttribute('aria-checked', String(dark())); clearTimeout(timer)
    const on = dark() ? night : day, off = dark() ? day : night
    const begin = () => { if (on !== (dark() ? night : day)) return; file(on, dark() ? 'night' : 'day')
      if (!first && off.src && !off.paused) { const sync = () => { on.currentTime = off.currentTime; play(on) }; on.readyState ? sync() : on.addEventListener('loadedmetadata', sync, { once: true }) } else play(on) // the same gust carries on
      timer = setTimeout(() => off.pause(), 1600) }
    dark() ? loadNight().then(begin) : begin()
  }
  mode.addEventListener('click', () => window.__theme(dark() ? 'light' : 'dark'))
  window.addEventListener('themechange', () => show(false))
  const wind = () => { const v = dark() ? night : day; seen && !document.hidden ? play(v) : (day.pause(), night.pause()) }
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wind() }).observe(document.querySelector('.hero')); document.addEventListener('visibilitychange', wind)
  const later = () => { show(true); if (!dark()) setTimeout(loadNight, 2500) } // pictures first, then the wind, then the night
  mode.setAttribute('aria-checked', String(dark())); document.readyState === 'complete' || dark() ? later() : addEventListener('load', later)
  // inside the full page the outer page does the scrolling
  document.querySelector('.scroll__btn').addEventListener('click', () => parent !== window && parent.__go ? parent.__go('opening') : scrollBy({ top: innerHeight * 0.9, behavior: 'smooth' }))
})()
