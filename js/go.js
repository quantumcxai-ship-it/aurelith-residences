/* Links between the sections of the page. data-to="section" or "section:element", data-frame = a moment of the journey. */
const jump = e => {
  const a = e.target.closest?.('[data-to]'); if (!a || (e.type === 'keydown' && e.key !== 'Enter')) return
  e.preventDefault(); const [id, at] = a.dataset.to.split(':'); parent.__go ? parent.__go(id, at, a.dataset.frame && +a.dataset.frame) : location.assign(id + '.html')
}
document.addEventListener('click', jump)
document.addEventListener('keydown', e => { if (e.target.closest?.('[data-to]') && !e.target.closest('a,button')) jump(e) })
