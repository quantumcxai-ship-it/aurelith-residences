/* Plays a film by position instead of by time. Each piece is an H.264 file with a full picture every 8 frames; WebCodecs
   decodes the frames around the current position (a <video> steps in where WebCodecs is missing) and the graphics card shows them.
   Between two frames the picture is moved along the camera's path, never mixed, so it stays sharp at any speed.
   At rest the film settles on a sharp photograph of the same moment. The fire burns on its own clock.
   Without real WebGL2 (switched off, blocked, imitated by the processor, or lost for good) the same frames are drawn on a plain 2D canvas; without H.264, or
   when the film files cannot be fetched, the sharp photographs (one every few frames) take the film's place. */
/* how fast this connection is, from the pictures already fetched (bytes per millisecond; 0 when they came from the browser's own store) */
const speed = () => { try { let z = 0, t = 0; for (const w of [parent, parent.document.querySelector('iframe')?.contentWindow, window]) for (const e of w?.performance.getEntriesByType('resource') || []) if (e.transferSize > 25000) { z += e.transferSize; t += e.responseEnd - e.responseStart } return z > 2e5 ? z / Math.max(1, t) * 2 : 0 } catch { return 0 } }
const H264 = !!document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"')
/* WebGL that the processor has to imitate is far slower than a plain canvas */
const imitated = gl => { const x = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '') }
const GOP = 8, LOW = 3, CHUNK = 96, net = { rate: 0, seen(bytes, ms, at) { if (ms < 25) return; /* from the browser's own store */ const r = bytes / Math.max(1, ms) * at; this.rate = this.rate ? this.rate * .5 + r * .5 : r } } // bytes per millisecond, shared by the films of a page
function parse(buffer) {
  const d = new DataView(buffer), u32 = p => d.getUint32(p), type = p => String.fromCharCode(...new Uint8Array(buffer, p, 4))
  const kids = (a, z) => { const l = []; for (let p = a; p + 8 <= z;) { let n = u32(p), h = 8; if (n === 1) { n = Number(d.getBigUint64(p + 8)); h = 16 } else if (!n) n = z - p; if (n < 8) break; l.push({ type: type(p + 4), start: p + h, end: Math.min(z, p + n) }); p += n } return l }
  const kid = (b, n) => kids(b.start, b.end).find(x => x.type === n)
  const moov = kids(0, buffer.byteLength).find(b => b.type === 'moov'), stbl = kid(kid(kid(kid(moov, 'trak'), 'mdia'), 'minf'), 'stbl'), at = n => kid(stbl, n)?.start
  const e = at('stsd') + 8, c = kids(e + 86, e + u32(e)).find(b => b.type === 'avcC'), description = new Uint8Array(buffer.slice(c.start, c.end))
  const sz = at('stsz'), sc = at('stsc'), co = at('stco'), count = u32(sz + 8), fixed = u32(sz + 4), runs = u32(sc + 4), samples = []
  for (let k = 0, r = 0; k < u32(co + 4); k++) {
    while (r + 1 < runs && u32(sc + 8 + (r + 1) * 12) <= k + 1) r++
    let p = u32(co + 8 + k * 4)
    for (let n = u32(sc + 12 + r * 12); n > 0 && samples.length < count; n--) { const s = fixed || u32(sz + 12 + samples.length * 4); samples.push(new Uint8Array(buffer, p, s)); p += s }
  }
  return { description, samples, codec: 'avc1.' + [...description.subarray(1, 4)].map(v => v.toString(16).padStart(2, '0')).join('') }
}
const VS = `#version 300 es
out vec2 p; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.; p=vec2(q.x,1.-q.y); gl_Position=vec4(q*2.-1.,0,1); }`
const FS = `#version 300 es
precision highp float; in vec2 p; out vec4 o;
uniform sampler2D A,B,S,M,F,K; uniform float a,two,s,hit,flick; uniform mat3 H; uniform vec3 gain;
float box(vec2 q){ vec2 d=step(vec2(0),q)*step(q,vec2(1)); return d.x*d.y; }
void main(){
  vec3 c;
  if(two>0.){ vec2 k=two*vec2(1.,16./9.),v=texture(M,p).rg*k; v=texture(M,p-a*v).rg*k; vec2 x=p-a*v,y=p+(1.-a)*v; float i=box(x),j=box(y),w=i*j>0.?a:(i>0.?0.:j>0.?1.:a); c=mix(texture(A,x).rgb,texture(B,y).rgb,w); }
  else c=texture(A,p).rgb;
  if(s>0.) c=mix(c,texture(S,p).rgb,s);
  if(hit>0.){ vec3 q=H*vec3(p,1); vec2 t=q.xy/q.z;
    if(q.z>0.){ vec2 d=(t-vec2(.5,.55))*vec2(1.5,1.2); c*=1.+flick*exp(-dot(d,d)*.8);
      if(box(t)>0.){ float w=smoothstep(.02,.08,t.x)*smoothstep(.98,.92,t.x)*smoothstep(.05,.12,t.y)*smoothstep(.985,.93,t.y)*smoothstep(.35,.65,texture(K,t).r);
        vec3 f=texture(F,t).rgb*gain; c=mix(c,f,w*hit); } } }
  o=vec4(c,1);
}`
/* the matrix that turns a place in the picture into a place in the fireplace, from the fireplace's four corners */
function square(q) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = q, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1
  const g = (sx * dy2 - dx2 * sy) / D, h = (dx1 * sy - sx * dy1) / D, a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3
  const m = [e - y0 * h, x0 * h - b, b * y0 - x0 * e, y0 * g - d, a - x0 * g, x0 * d - a * y0, d * h - e * g, b * g - a * h, a * e - b * d], sign = (m[6] * (x0 + x2) / 2 + m[7] * (y0 + y2) / 2 + m[8]) < 0 ? -1 : 1
  return [0, 3, 6, 1, 4, 7, 2, 5, 8].map(i => m[i] * sign)
}
const unzip = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
export class Reel {
  /* name: files <base><name>-<piece>-<l|s>.mp4; info: { frames, seg }; rests: the frames that exist as sharp pictures; fire: true when <name>-fire.* exists */
  constructor(canvas, { base, name, frames, seg, small, onready, rests, fire, calm, night, from, w, h, blend }) {
    net.rate ||= speed(); Object.assign(this, { canvas, base, blend, from: from || (night ? base + 'night/' : base), ver: 0, name, frames, seg, onready, rests: rests || [], calm, small, cap: 36, nofilm: !H264, misses: 0, album: new Set(), cut: new AbortController(), flight: new Map() })
    this.pos = 0; this.dir = 1; this.cache = new Map(); this.parts = []; this.flows = []; this.busy = null; this.drawn = ''; this.shown = -1; this.sharp = new Set(); this.fade = null; this.awake = false; this.loading = 0
    canvas.width = w || (small ? 1280 : 1920); canvas.height = h || (small ? 720 : 1080); this.codec = 'VideoDecoder' in window
    this.setup(); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (this.flat) return; this.gl = null; this.lost1 = setTimeout(() => { if (!this.gl && !this.flat) { this.simple(); this.revive() } }, 1500) }) // it does not come back: go on without it
    canvas.addEventListener('webglcontextrestored', () => { if (this.flat) return; clearTimeout(this.lost1); this.setup(); this.revive() })
    this.low = { parts: [], cache: new Map(), loading: 0 }; this.eye = new IntersectionObserver(e => { this.seen = e.at(-1).isIntersecting; if (this.seen && this.awake) this.load() }); this.eye.observe(this.canvas); if (fire) this.lightFire().catch(e => console.warn('fire', e.message))
  }
  setup() {
    this.free = []; const gl = this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl || imitated(gl)) return this.simple()
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn(gl.getShaderInfoLog(x)); return x }, P = gl.createProgram()
    gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS) && !gl.isContextLost()) return this.simple(); gl.useProgram(P); this.u = Object.fromEntries('A B S M F K a two s hit flick H gain'.split(' ').map(n => [n, gl.getUniformLocation(P, n)]));
    'ABSMFK'.split('').forEach((n, i) => gl.uniform1i(this.u[n], i)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); this.M = this.texture(); this.F = this.texture(); this.K = this.texture(); this.flowOf = this.maskOf = -1; this.fireReady = false
    this.put(this.F, null, 2, 2); this.put(this.K, null, 2, 2); gl.viewport(0, 0, this.canvas.width, this.canvas.height)
  }
  /* no WebGL2: the same pictures on a plain canvas. A canvas that already belonged to WebGL cannot change, so a fresh one takes its place */
  simple() {
    this.gl = null; this.free = []; let x = this.canvas.getContext('2d', { alpha: false })
    if (!x) { const old = this.canvas, n = old.cloneNode(); old.replaceWith(n); this.canvas = n; this.eye?.unobserve(old); this.eye?.observe(n); x = n.getContext('2d', { alpha: false }) }
    this.flat = x; this.fv?.pause()
  }
  revive() { this.cache.clear(); this.low.cache.clear(); this.sharp.clear(); this.album.clear(); this.fade = this.asking = null; this.drawn = ''; if (this.pos >= 0 && this.awake) { this.load(); this.pump(); this.sketch(); this.settle() } }
  get on() { return this.gl || this.flat } // something to draw with
  get photos() { return this.nofilm || this.misses > 1 } // the photographs stand in for the film
  texture() { if (this.flat) return this.free.pop() || document.createElement('canvas'); const gl = this.gl, t = this.free.pop(); if (t) return t; const n = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, n); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return n }
  put(t, src, w, h) {
    if (this.flat) { w = src.displayWidth || src.videoWidth || src.width; h = src.displayHeight || src.videoHeight || src.height; if (t.width !== w || t.height !== h) { t.width = w; t.height = h } t.getContext('2d', { alpha: false }).drawImage(src, 0, 0, w, h); return t }
    const gl = this.gl; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); src ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t }
  bind(unit, t) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t) }
  /* full film, a lighter one of the same size, or the one for phones; never smaller than that: on a slow connection the preview bridges the wait */
  get size() { if (this.flat) return 's'; if (this.blend) return this.small || net.rate && net.rate < 1000 ? 's' : 'l'; const c = navigator.connection, r = net.rate || (c?.downlink || 5) * 125; return this.small || c?.saveData ? 's' : r > (net.rate ? 2000 : 1100) ? 'l' : 'm' }
  url(q) { return `${this.from}${this.name}-${q}-${this.size}.mp4` }
  /* pieces are fetched three at a time, the nearest to the current position first and only a few ahead; small pictures always go before them */
  load() {
    this.page(); if (this.nofilm || this.blend && !this.wanted && parent.__slow?.()) return // on a slow line the model's film waits until someone turns it
    const n = Math.ceil(this.frames / this.seg), here = this.pos / this.seg, far = this.seg > 99 ? 1 : this.pos > 0 ? 10 : 3
    if (net.slow) for (const [q, c] of this.flight) if (Math.abs(q + .5 - here) > 2) c.abort() // a slow line carries only what is needed here
    this.preview(); while (this.loading < (net.slow && (performance.now() - this.moved < 400 || !this.awake) ? 0 : this.low.loading && !(net.rate > 1000) ? 0 : this.seen || net.rate > 1000 ? 3 : this.low.loading ? 0 : 1)) { // off screen on a modest connection: only the preview
      let best = -1, d = 1e9
      for (let q = 0; q < n; q++) { const k = q + .5 - here, c = Math.abs(k) * (k * this.dir < 0 ? 3 : 1); if (!this.parts[q] && c < far && c < d) { d = c; best = q } }
      if (best < 0) return
      const q = best, ver = this.ver; this.parts[q] = { wait: 1 }; this.loading++
      const ctl = new AbortController(), t0 = performance.now(), get = (u, signal) => fetch(u, { priority: 'low', signal }).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer() })
      if (!this.blend && !this.flat && !(net.rate < 400 && net.rate)) this.flows[q] ??= get(`${this.base}${this.name}-${q}.flow.gz`).then(unzip).then(b => { this.flows[q] = b }, () => { this.flows[q] = null })
      this.flight.set(q, ctl); get(this.url(q), ctl.signal).then(b => { net.seen(b.byteLength, performance.now() - t0, Math.max(1, this.loading)); if (ver === this.ver) this.parts[q] = this.codec ? parse(b) : { src: URL.createObjectURL(new Blob([b], { type: 'video/mp4' })) }; if (ver === this.ver) this.misses = 0 })
        .catch(e => { if (ver !== this.ver) return; if (ctl.signal.aborted) return void (this.parts[q] = null); console.warn('film piece', q, e.message); this.misses++; this.page(); setTimeout(() => { if (ver === this.ver) { this.parts[q] = null; this.load() } }, Math.min(30000, 1500 * 2 ** Math.min(5, this.misses / 3))) })
        .finally(() => { if (this.flight.get(q) === ctl) this.flight.delete(q); if (ver === this.ver) this.loading--; this.load(); this.pump() })
    }
  }
  /* the photographs around this place, the nearest first */
  page() {
    if (!this.photos || !this.on || !this.awake || !this.rests.length) return; this.cap = Math.min(this.cap, 16); const ver = this.ver
    const near = [...this.rests].map(r => [Math.abs(r - this.pos) * ((r - this.pos) * this.dir < 0 ? 2 : 1), r]).sort((a, b) => a[0] - b[0]).slice(0, 7).map(x => x[1])
    for (const i of near) {
      if (this.album.size >= 3) return; if (this.album.has(i) || this.sharp.has(i)) continue; this.album.add(i)
      fetch(`${this.from}rest/${this.name}-${String(i).padStart(4, '0')}.webp`).then(r => { if (!r.ok) throw Error(r.status); return r.blob() }).then(b => createImageBitmap(b)).then(im => { if (ver === this.ver && this.on && !this.sharp.has(i)) { this.cache.set(i, this.put(this.cache.get(i) || this.texture(), im)); this.sharp.add(i); this.trim(); this.draw() } im.close(); return true }, () => new Promise(r => setTimeout(r, 2000)))
        .then(() => { if (ver === this.ver) { this.album.delete(i); this.page() } })
    }
  }
  /* a very small version of the whole film goes ahead of everything else, so that the picture keeps moving on any connection */
  preview() {
    const L = this.low, ver = this.ver, n = Math.ceil(this.frames / CHUNK), here = this.pos / CHUNK; if (this.blend || !this.codec || this.nofilm || L.off) return
    while (L.loading < 2) {
      let best = -1, d = this.pos > 0 ? 8 : 2; for (let q = 0; q < n; q++) { const k = q + .5 - here, c = Math.abs(k) * (k * this.dir < 0 ? 3 : 1); if (!L.parts[q] && c < d) { d = c; best = q } } if (best < 0) return
      const q = best; L.parts[q] = { wait: 1 }; L.loading++
      fetch(`${this.from}${this.name}-${q}-${(net.slow ??= parent.__slow?.()) ? 'q' : 'p'}.mp4`, { priority: 'high', signal: this.cut.signal }).then(r => { if (!r.ok) throw Error('preview ' + r.status); return r.arrayBuffer() }).then(b => { if (L === this.low) L.parts[q] = parse(b) })
        .catch(() => { L.off = true }).finally(() => { L.loading--; if (ver === this.ver) { this.load(); this.sketch() } })
    }
  }
  near(j) { return Math.min(Math.floor((this.frames - 1) / LOW), Math.round(j / LOW)) * LOW }
  ready(j) { if (this.cache.has(j)) return true; const p = this.parts[Math.floor(j / this.seg)]; return (!p || !!p.wait) && this.low.cache.has(this.near(j)) }
  async sketch() {
    const L = this.low; if (L.busy || !this.on || this.blend || L.off) return; const span = GOP * LOW, last = Math.floor((this.frames - 1) / span), g = Math.floor(this.pos / span), d = this.dir, need = [g, g + d, g + 2 * d, g - d].filter(q => q >= 0 && q <= last)
    const q = need.find(q => { const p = L.parts[Math.floor(q * span / CHUNK)]; return p && !p.wait && !L.cache.has(q * span) }); if (q == null) return
    const part = L.parts[Math.floor(q * span / CHUNK)], s0 = q * span % CHUNK / LOW; L.busy = true
    try {
      if (!L.dec || L.dec.state === 'closed') { L.dec = new VideoDecoder({ output: f => { if (L === this.low && this.on) { const i = f.timestamp, old = L.cache.get(i); L.cache.set(i, this.put(old || this.texture(), f)) } f.close() }, error: () => { L.off = true } }); L.cfg = null }
      if (L.cfg !== part) { L.dec.configure({ codec: part.codec, description: part.description, optimizeForLatency: true }); L.cfg = part }
      for (let n = 0; n < GOP && part.samples[s0 + n]; n++) L.dec.decode(new EncodedVideoChunk({ type: n ? 'delta' : 'key', timestamp: q * span + n * LOW, data: part.samples[s0 + n] })); await L.dec.flush()
    } catch { L.off = true }
    L.busy = false; if (L !== this.low) return; for (const k of [...L.cache.keys()]) if (!need.includes(Math.floor(k / span)) && L.cache.size > (this.flat ? 24 : 48)) { this.free.push(L.cache.get(k)); L.cache.delete(k) }
    this.draw(); this.sketch()
  }
  /* how far the film can go from a towards b right now: it never skips or jumps back, it waits a moment for the next picture */
  reach(a, b) {
    const now = performance.now(), d = Math.sign(b - a), top = this.frames - 1, x = Math.min(a, top), y = Math.min(b, top); if (x === y || this.photos) return b
    let i = d > 0 ? Math.floor(x) : Math.ceil(x); const end = d > 0 ? Math.ceil(y) : Math.floor(y); this.want = end; this.dir = d
    if (!this.ready(i) && !this.ready(i + d)) { if (now - (this.since ??= now) > 400) { this.since = null; this.lost = true; return b } this.pump(); return a } // nothing here yet
    while (i !== end && this.ready(i + d)) i += d
    if (i === end) { this.since = null; return b }
    if (Math.abs(i - x) > .01) { this.since = null; return i } if (now - (this.since ??= now) > 400) { this.since = null; return b } this.pump(); return a
  }
  seek(f) { f = Math.min(this.frames - 1, Math.max(0, f)); if (Math.abs(f - this.pos) > .01) { this.dir = f > this.pos ? 1 : -1; this.moved = performance.now() } this.pos = f; this.awake = true; this.load(); this.draw(); this.pump(); this.sketch(); this.fireNear?.(); this.burn() }
  stop(f) { if (f >= this.frames - 1 || !this.rests.length) return f; let b = f, d = 1e9; for (const r of this.rests) if (Math.abs(r - f) < d) { d = Math.abs(r - f); b = r } return b }
  draw() {
    const gl = this.gl, flat = this.flat; if (!gl && !flat) return; let i = Math.floor(this.pos), a = this.pos - i; if (a > .985) { i++; a = 0 } if (a < .015) a = 0
    let A = this.cache.get(i), B = a ? this.cache.get(i + 1) : null
    if (!A && B) { A = B; B = null; i++ } const exact = !!A; if (!A) { let d = this.shown < 0 ? 1e9 : Math.abs(this.shown - this.pos) + .01; for (const k of this.cache.keys()) if (Math.abs(k - this.pos) < d) { d = Math.abs(k - this.pos); A = this.cache.get(k); i = k } B = null; const k = this.near(this.pos), low = this.low.cache.get(k); if (low && (!A || Math.abs(k - this.pos) < Math.abs(i - this.pos))) { A = low; i = k } if (!A) return }
    if (flat && B && !this.blend) { if (a >= .5) { A = B; i++ } B = null }
    const fire = this.fireAt(i + (B ? a : 0)), key = `${exact}${i}|${B ? a.toFixed(3) : 0}|${this.fade ? this.fade.k.toFixed(2) : ''}|${fire ? this.tick : ''}`; if (key === this.drawn) return; this.drawn = key
    if (flat) {
      const { width: w, height: h } = this.canvas, f = this.fade, lay = (t, k) => { flat.globalAlpha = k; flat.drawImage(t, 0, 0, w, h) }; lay(A, 1); if (B) lay(B, a); if (f && !B && (f.at === i || !exact && f.at === this.pos)) lay(f.tex, f.k); return this.show(i)
    }
    this.bind(0, A); this.bind(1, B || A); let two = 0
    if (B && this.blend) two = .001 // the turning model: 3 degrees between pictures, a plain fade
    else if (B) { const q = Math.floor(i / this.seg), buf = this.flows[q]; if (buf instanceof ArrayBuffer) { const o = (i % this.seg) * 10372; two = new DataView(buf).getFloat32(o, true) * 127
      if (this.flowOf !== i) { this.flowOf = i; this.bind(3, this.M); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8_SNORM, 96, 54, 0, gl.RG, gl.BYTE, new Int8Array(buf, o + 4, 10368)) } } }
    this.bind(3, this.M); gl.uniform1f(this.u.a, two || a < .5 ? a : 0); gl.uniform1f(this.u.two, two / 1920); if (B && !two && a >= .5) this.bind(0, B)
    const f = this.fade; gl.uniform1f(this.u.s, f && !B && (f.at === i || !exact && f.at === this.pos) ? f.k : 0); if (f) this.bind(2, f.tex)
    gl.uniform1f(this.u.hit, fire ? fire.fade : 0)
    if (fire) { gl.uniformMatrix3fv(this.u.H, false, square(fire.quad)); gl.uniform3fv(this.u.gain, fire.gain); const t = performance.now() / 1000; gl.uniform1f(this.u.flick, .035 * Math.sin(t * 9.1) + .03 * Math.sin(t * 15.7 + 1) + .02 * Math.sin(t * 23.3 + 2)); this.bind(4, this.F); this.bind(5, this.K); if (this.maskOf !== fire.n) { this.maskOf = fire.n; gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 64, 40, 0, gl.RED, gl.UNSIGNED_BYTE, fire.mask) } }
    gl.drawArrays(gl.TRIANGLES, 0, 3); this.show(i)
  }
  show(i) {
    const first = this.shown < 0 || this.stale; this.shown = i; this.stale = false; if (first) this.onready?.(); if (this.ghost) { const g = this.ghost; this.ghost = null; g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: this.calm ? 1 : 900, easing: 'ease', fill: 'forwards' }).finished.then(() => g.remove()) }
  }
  /* day or night: the old picture stays on top until the new one is decoded, then fades away; same camera, same moment */
  look(night) {
    const from = typeof night === 'string' ? night : night ? this.base + 'night/' : this.base; if (from === this.from) return; this.from = from; this.ver++; this.stale = true; for (const c of this.flight.values()) c.abort(); this.flight.clear(); this.cut.abort(); this.cut = new AbortController() // the other light's files are not needed any more
    if (this.shown >= 0 && this.awake && this.on) { this.drawn = ''; this.draw(); const c = this.canvas, g = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height, className: c.className, hidden: c.hidden }); g.getContext('2d').drawImage(c, 0, 0); g.style.cssText = c.style.cssText; g.id = c.id + 'Ghost'; g.dataset.ghost = ''; this.ghost?.remove(); this.ghost = g; c.after(g) }
    for (const k of [...this.cache.keys()]) this.drop(k); this.free.push(...this.low.cache.values()); this.low = { parts: [], cache: new Map(), loading: 0 }; this.parts = []; this.loading = 0; this.misses = 0; this.album.clear(); this.fade = null; this.asking = null; this.drawn = ''
    if (this.fv && !this.flat) { const t = this.fv.currentTime, ver = this.ver; fetch(`${from}${this.name}-fire.bin.gz`).then(r => r.arrayBuffer()).then(unzip).then(b => { if (ver === this.ver) { this.fire.bin = b; this.maskOf = -1 } }, () => { }); this.fireReady = false; this.fv.src = from + this.name + '-fire.mp4'; this.fv.addEventListener('loadeddata', () => { this.fv.currentTime = t; this.flame(); this.drawn = ''; this.draw(); this.burn() }, { once: true }); this.fv.load() }
    this.settle(); if (this.blend) setTimeout(() => this.load(), 250); else this.load(); this.pump(); clearInterval(this.waiting); // the model's sharp picture goes first
    this.waiting = setInterval(() => { if (this.cache.has(Math.round(this.pos))) { clearInterval(this.waiting); this.settle() } }, 120)
  }
  /* ---------- the sharp picture at rest ---------- */
  settle() {
    if (net.slow) setTimeout(() => this.load(), 450); const i = Math.round(this.pos); if (!this.on || this.pos !== i || this.sharp.has(i) || this.fade?.at === i || !this.rests.includes(i)) return
    const url = `${this.from}rest/${this.name}-${String(i).padStart(4, '0')}.webp`, mine = this.asking = Symbol()
    fetch(url, { priority: 'high' }).then(r => { if (!r.ok) throw Error(r.status); return r.blob() }).then(b => createImageBitmap(b)).then(async im => {
      for (let n = 0; n < 8 && !this.cache.has(i) && this.asking === mine; n++) await new Promise(r => setTimeout(r, 30))
      if (this.asking !== mine || this.pos !== i || !this.on || this.sharp.has(i)) return im.close()
      if (!this.cache.has(i) && !this.low.cache.has(this.near(i))) { this.cache.set(i, this.put(this.texture(), im)); this.sharp.add(i); im.close(); return this.draw() } // the film is still on its way: show the photograph first
      const f = this.fade = { at: i, k: 0, tex: this.put(this.texture(), im) }, t0 = performance.now(); im.close()
      const run = now => { if (this.fade !== f || !this.on) return; f.k = Math.min(1, Math.max(0, now - t0) / 180); if (this.pos !== i) f.k = 1
        if (f.k < 1) { this.draw(); return requestAnimationFrame(run) } const old = this.cache.get(i); if (old) this.free.push(old); this.cache.set(i, f.tex); this.sharp.add(i); this.fade = null; this.draw() }; requestAnimationFrame(run)
    }).catch(() => { })
  }
  /* ---------- the fire ---------- */
  async lightFire() {
    if (this.flat || this.nofilm) return // the film's own picture of the fire stays
    const [info] = await Promise.all([fetch(`${this.base}${this.name}-fire.json`).then(r => r.json()), null])
    await new Promise(r => { this.fireNear = () => { if (Math.abs(this.pos - info.first) < 420) { this.fireNear = null; r() } }; this.fireNear() }) // its video is fetched when the camera comes near
    let bin, of; do { of = this.from; bin = await fetch(`${of}${this.name}-fire.bin.gz`).then(r => r.arrayBuffer()).then(unzip) } while (of !== this.from) // the theme changed meanwhile
    this.fire = { ...info, bin }; const v = this.fv = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: `${this.from}${this.name}-fire.mp4` }); this.tick = 0
    v.addEventListener('loadeddata', () => { this.flame(); this.burn() }, { once: true }); v.load()
  }
  record(n) { const f = this.fire, k = n - f.first; if (k < 0 || k >= f.count) return null; const o = k * 2612, v = new Float32Array(f.bin, o, 13); return v[11] > 0 ? { v, mask: new Uint8Array(f.bin, o + 52, 2560) } : null }
  fireAt(x) { if (this.flat || !this.fire || !this.fireReady) return null; const i = Math.floor(x), t = x - i, A = this.record(i), B = t ? this.record(i + 1) : null, r = A || B; if (!r) return null; const m = k => A && B ? A.v[k] * (1 - t) + B.v[k] * t : r.v[k]; return { n: A && t < .5 || !B ? i : i + 1, mask: (A && t < .5 || !B ? A || r : B).mask, quad: [0, 1, 2, 3, 4, 5, 6, 7].map(m), gain: [8, 9, 10].map(m), fade: m(11) } }
  flame() { if (!this.gl || this.fv.readyState < 2) return; this.put(this.F, this.fv); this.fireReady = true; this.tick++ }
  burn() {
    if (this.burning || this.flat || !this.fire || !this.awake) return; this.burning = true; let last = -1
    const run = () => {
      const on = this.awake && !this.flat && !document.hidden && (this.record(Math.floor(this.pos)) || this.record(Math.ceil(this.pos)))
      if (!on) { this.fv.pause(); this.burning = false; return } if (this.fv.paused && !this.calm) this.fv.play().catch(() => { })
      if (this.fv.currentTime !== last && !this.fv.seeking) { last = this.fv.currentTime; this.flame(); this.draw() } requestAnimationFrame(run)
    }; requestAnimationFrame(run)
  }
  /* ---------- decoding ---------- */
  groups() { const g = Math.floor(this.pos / GOP), last = Math.floor((this.frames - 1) / GOP), d = this.dir; return [g, g + d, g + 2 * d, g - d].filter(q => q >= 0 && q <= last) }
  next() { // the groups of 8 that are needed most: here first, then the way the camera is going
    for (const q of this.groups()) { const p = this.parts[Math.floor(q * GOP / this.seg)]; if (!p || p.wait) continue; const a = q * GOP, z = Math.min(this.frames, a + GOP); for (let i = a; i < z; i++) if (!this.cache.has(i)) return [a, z, p] }
  }
  async pump() {
    if (this.busy || !this.on || this.nofilm) return
    const n = this.next(); if (!n) return
    this.busy = this.decode(...n).catch(e => { console.warn('film', e.message); this.fault = this.cfg = null; if (this.dec?.state !== 'closed') this.dec?.close(); if ((this.faults = (this.faults || 0) + 1) > 3) { this.faults = 0; if (this.codec) this.codec = false; else this.nofilm = true; this.parts = []; this.loading = 0; this.album.clear(); this.ver++; this.load() } })
    await this.busy; this.busy = null; this.trim(); this.draw(); this.pump()
  }
  drop(k) { this.free.push(this.cache.get(k)); this.cache.delete(k); this.sharp.delete(k) }
  trim() { if (this.cache.size <= this.cap) return; const need = this.groups(), far = [...this.cache.keys()].filter(k => !need.includes(Math.floor(k / GOP))).sort((a, b) => Math.abs(b - this.pos) - Math.abs(a - this.pos)); for (const k of far.slice(0, this.cache.size - this.cap)) this.drop(k) }
  /* far off screen: the fire pauses and the pictures' memory goes back */
  rest() { this.awake = false; if (!this.cache.size || this.busy || !this.on) return; for (const k of [...this.cache.keys()]) if (Math.abs(k - this.pos) > 2) this.drop(k); for (const [k, t] of this.low.cache) { this.free.push(t); this.low.cache.delete(k) } if (this.gl) for (const t of this.free) this.gl.deleteTexture(t); this.free = [] }
  wake() { if (this.awake) return; this.awake = true; this.load(); this.pump(); this.sketch(); this.burn() }
  keep(i, src) { if (!this.on || this.sharp.has(i)) return; const old = this.cache.get(i), t = old || this.texture(); try { this.put(t, src) } catch { this.fault = Error('picture'); if (!old) this.free.push(t); return } this.cache.set(i, t) }
  async decode(a, z, part) {
    const s0 = a % this.seg, ver = this.ver
    if (this.codec) {
      this.decoding = ver
      if (!this.dec || this.dec.state === 'closed') { this.dec = new VideoDecoder({ output: f => { if (this.decoding === this.ver) this.keep(f.timestamp, f); f.close() }, error: e => { this.fault = e } }); this.cfg = null }
      if (this.cfg !== part) { this.dec.configure({ codec: part.codec, description: part.description, optimizeForLatency: true }); this.cfg = part }
      for (let i = a; i < z; i++) this.dec.decode(new EncodedVideoChunk({ type: i === a ? 'key' : 'delta', timestamp: i, data: part.samples[s0 + i - a] }))
      await Promise.race([this.dec.flush(), new Promise((_, x) => setTimeout(x, 5000, Error('decoder stalled')))]); if (this.fault) { const e = this.fault; this.fault = null; throw e }
    } else {
      const v = this.v ??= Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto' }), once = n => new Promise((r, x) => { v.addEventListener(n, r, { once: true }); v.addEventListener('error', () => x(Error('video')), { once: true }) })
      if (v.src !== part.src) { v.src = part.src; await once('loadeddata') }
      for (let i = a; i < z; i++) { if (this.cache.has(i)) continue; v.currentTime = (i % this.seg + .5) / 24; await once('seeked'); if (ver === this.ver) this.keep(i, v) }
    }
  }
}
/* ---------- the camera follows the scroll with a little weight, and comes to rest on a sharp picture ---------- */
export class Camera {
  constructor(reel, paint, weight) { Object.assign(this, { reel, paint, weight, pos: 0, target: 0, raf: 0, last: 0 }) }
  go(t) { if (this.reel.flat && Math.abs(t - this.pos) > 90) this.pos = t - Math.sign(t - this.pos) * 30 // the processor does not work through a long way picture by picture
    this.target = t; clearTimeout(this.idle); this.idle = setTimeout(() => { this.target = this.reel.stop(this.target); this.run() }, 140); this.run() }
  run() { if (!this.raf) this.raf = requestAnimationFrame(n => this.step(n)) }
  step(now) {
    const dt = Math.min(50, this.last ? now - this.last : 16); this.last = now; const d = this.target - this.pos, want = Math.abs(d) < .03 ? this.target : this.pos + d * (1 - Math.exp(-dt / this.weight))
    this.pos = this.reel.reach(this.pos, want); if (this.reel.lost) { this.reel.lost = false; this.pos = this.target } this.paint(this.pos) // no film here yet: go straight to the place, its photograph comes first
    if (this.pos !== this.target) this.raf = requestAnimationFrame(n => this.step(n)); else { this.raf = this.last = 0; this.reel.settle() }
  }
}
