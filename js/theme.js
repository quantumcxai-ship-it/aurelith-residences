/* Light or dark, for the whole site. The full page keeps the choice; every section follows it. */
(function () {
  var root = document.documentElement, top = window
  try { if (parent !== window && parent.__theme) top = parent } catch (e) { }
  var saved; try { saved = localStorage.getItem('aurelith-theme') } catch (e) { }
  root.dataset.theme = top !== window ? parent.document.documentElement.dataset.theme : saved === 'dark' ? 'dark' : 'light'
  // what the browser's own bars cover (index.html measures it)
  try { if (top !== window && parent.__inset) { var inset = parent.__inset(); root.style.setProperty('--vt', inset.top + 'px'); root.style.setProperty('--vb', inset.bottom + 'px') } } catch (e) { }
  // which parts exist as a night version: the same pictures and films, by moonlight
  var NIGHT = { pictures: 1, water: 1, journey: 1 }, PIC = /^media\/(?:night\/)?((?:card|proc|thumb)-[\w]+|talk|rock-lit|aerial|water)\.(webp|jpg)$/
  window.__night = function (part) { return !!NIGHT[part] && root.dataset.theme === 'dark' }
  window.__pic = function (src) { var m = PIC.exec(src); return m ? (window.__night(m[1] === 'water' ? 'water' : m[1] === 'aerial' || m[1] === 'card-door' ? 'journey' : 'pictures') ? 'media/night/' : 'media/') + m[1] + '.' + m[2] : src }
  function pictures(first) {
    document.querySelectorAll('img').forEach(function (i) {
      var old = i.getAttribute('src') || '', day = i.dataset.day || old, src = window.__pic(day.replace(/^media\/hero\/card/, 'media/card')) // the two cards of the first screen live in its own folder
      if (/^media\/night/.test(src)) i.dataset.day = day; else src = /^media\/night/.test(old) ? i.dataset.day || src : day === old ? old : day
      if (src === old) return; if (first === true) { i.src = src; return }
      var n = new Image(); n.fetchPriority = 'high'; n.onload = function () { i.src = src; if (i.animate) i.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 600, easing: 'ease' }) }; n.src = src
    })
    document.querySelectorAll('video[poster]').forEach(function (v) { v.poster = window.__pic(v.getAttribute('poster')) })
  }
  document.addEventListener('DOMContentLoaded', function () { pictures(true) }); window.addEventListener('themechange', function () { pictures(false) })
  window.__theme = function (v) {
    if (top !== window) return parent.__theme(v)
    try { localStorage.setItem('aurelith-theme', v) } catch (e) { }
    var all = [window]; document.querySelectorAll('iframe').forEach(function (f) { all.push(f.contentWindow) })
    all.forEach(function (w) { try { w.document.documentElement.dataset.theme = v; w.dispatchEvent(new w.Event('themechange')) } catch (e) { } })
  }
})()
