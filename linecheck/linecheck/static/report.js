(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Buttons: the light follows the pointer.
  document.addEventListener('pointermove', (ev) => {
    const btn = ev.target instanceof Element && ev.target.closest('.btn');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    btn.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
    btn.style.setProperty('--my', (ev.clientY - r.top) + 'px');
  }, { passive: true });

  // The bar fades out while scrolling down and back in while scrolling up.
  const bar = document.querySelector('[data-bar]');
  if (bar) {
    let lastY = window.scrollY, queued = false;
    const onScroll = () => {
      queued = false;
      const y = window.scrollY, dy = y - lastY;
      if (y < 160 || dy < -8) bar.classList.remove('is-hidden');
      else if (dy > 8 && !bar.contains(document.activeElement)) bar.classList.add('is-hidden');
      if (Math.abs(dy) > 8 || y < 160) lastY = y;
    };
    window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
    bar.addEventListener('focusin', () => bar.classList.remove('is-hidden'));

    // The bar marks the section in view.
    const links = new Map([...bar.querySelectorAll('a.nav-link')].map((a) => [a.hash.slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        links.forEach((a, id) => (id === en.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }

  // Each question can open or close all of its attempts at once.
  for (const btn of document.querySelectorAll('[data-toggle-all]')) {
    const all = [...btn.closest('.question').querySelectorAll('details')];
    const sync = () => {
      const open = all.every((d) => d.open);
      btn.textContent = open ? 'Close all attempts' : 'Open all attempts';
      btn.setAttribute('aria-expanded', String(open));
    };
    btn.addEventListener('click', () => { const open = !all.every((d) => d.open); all.forEach((d) => { d.open = open; }); sync(); });
    all.forEach((d) => d.addEventListener('toggle', sync));
    btn.hidden = false;
    sync();
  }

  // Where CSS scroll timelines are missing, reveal pieces with an observer instead, once each.
  // Only pieces below the fold start hidden, so nothing on screen flashes; once revealed, a piece stays.
  if (!(window.CSS && CSS.supports('animation-timeline: view()')) && 'IntersectionObserver' in window) {
    root.classList.add('io-reveal');
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        en.target.classList.remove('is-out');
        io.unobserve(en.target);
      }
    }, { rootMargin: '0px 0px -3% 0px' });
    const fold = window.innerHeight;
    document.querySelectorAll('.rv').forEach((el) => {
      if (el.getBoundingClientRect().top <= fold) return;
      el.classList.add('is-out');
      io.observe(el);
    });
  }

  // The water: dim caustic light on matte black, drawn at half resolution.
  const canvas = document.querySelector('canvas.water');
  const gl = canvas && canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl) { if (canvas) canvas.remove(); return; }
  const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';
  const FRAG = `
    precision highp float;
    uniform vec2 u_res;
    uniform float u_time;
    uniform float u_scroll;
    uniform vec4 u_rip[4];
    vec2 hash2(vec2 p) {
      p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
      return fract(sin(p) * 43758.5453);
    }
    // Distance to the nearest cell edge of moving Worley cells: zero along the bright caustic lines.
    float edge(vec2 p, float t) {
      vec2 i = floor(p), f = fract(p);
      float d1 = 8.0, d2 = 8.0;
      for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(float(x), float(y));
          vec2 o = 0.5 + 0.42 * sin(t + 6.2831853 * hash2(i + g));
          vec2 r = g + o - f;
          float d = dot(r, r);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
        }
      }
      return sqrt(d2) - sqrt(d1);
    }
    // Slow currents bend the cells so the lines curve like light through moving water.
    vec2 warp(vec2 p, float t, float a) {
      p += a * vec2(sin(p.y * 1.9 + t * 0.31), cos(p.x * 1.7 - t * 0.27));
      p += a * 0.5 * vec2(sin(p.y * 3.3 - t * 0.23 + 1.7), cos(p.x * 3.1 + t * 0.29 + 0.4));
      return p;
    }
    void main() {
      vec2 frag = gl_FragCoord.xy;
      float t = u_time;
      vec2 disp = vec2(0.0);
      float ring = 0.0;
      for (int k = 0; k < 4; k++) {
        vec4 r = u_rip[k];
        float age = t - r.z;
        if (r.w > 0.0 && age > 0.0 && age < 4.0) {
          vec2 v = (frag - r.xy) / u_res.y;
          float dist = length(v);
          float front = age * 0.32;
          float env = exp(-abs(dist - front) * 12.0) * exp(-age * 0.9) * r.w;
          float w = sin((dist - front) * 60.0);
          disp += v / max(dist, 0.001) * w * env * 0.05;
          ring += env * (0.55 + 0.45 * w);
        }
      }
      vec2 p = warp(frag / u_res.y * 4.2 - vec2(0.0, u_scroll) + disp * 4.2, t, 0.3);
      float a = edge(p, t * 0.5);
      float b = edge(warp(p * 1.35 + vec2(2.3, 7.1), t * 1.2, 0.18), t * 0.65);
      float la = smoothstep(0.13, 0.0, a), lb = smoothstep(0.1, 0.0, b);
      // Two layers of lines, brightest where they cross: the glints of a pool floor.
      float c = pow(la * 0.55 + lb * 0.35 + la * lb * 1.3, 1.35) * 1.15;
      vec2 s = frag / u_res;
      float light = smoothstep(1.25, 0.05, length((s - vec2(0.5, 1.08)) * vec2(0.9, 1.25)));
      float breathe = 0.85 + 0.15 * sin(t * 0.25);
      vec3 col = vec3(0.051, 0.063, 0.071);
      col += vec3(0.56, 0.8, 0.84) * c * 0.08 * mix(0.35, 1.0, light) * breathe;
      col += vec3(0.62, 0.82, 0.86) * 0.022 * light;
      col += vec3(0.6, 0.85, 0.9) * ring * 0.06;
      col += (fract(sin(dot(frag, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.01;
      gl_FragColor = vec4(col, 1.0);
    }`;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, 'u_res');
  const uTime = gl.getUniformLocation(prog, 'u_time');
  const uScroll = gl.getUniformLocation(prog, 'u_scroll');
  const uRip = gl.getUniformLocation(prog, 'u_rip');

  const SCALE = 0.5, STILL = 14, RIPPLES = 4;
  const rip = new Float32Array(RIPPLES * 4);
  const t0 = performance.now();
  let raf = 0, last = 0, next = 0;
  const size = () => {
    const k = Math.min(window.devicePixelRatio || 1, 1.5) * SCALE;  // soft light needs few pixels; spare the battery
    const w = Math.max(1, Math.round(window.innerWidth * k)), h = Math.max(1, Math.round(window.innerHeight * k));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  };
  const draw = (t) => {
    size();
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, t);
    gl.uniform1f(uScroll, window.scrollY / Math.max(window.innerHeight, 1) * 1.2);  // drifts at about a third of the page speed
    gl.uniform4fv(uRip, rip);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (now - last < 31) return;  // about 30 frames a second is plenty for water this slow
    last = now;
    draw((now - t0) / 1000);
  };
  const start = () => {
    cancelAnimationFrame(raf);
    if (reduce.matches) draw(STILL);
    else raf = requestAnimationFrame(frame);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else start(); });
  if (reduce.addEventListener) reduce.addEventListener('change', start);
  window.addEventListener('resize', () => { if (reduce.matches) draw(STILL); }, { passive: true });
  // A click sends a ripple through the water; a button or row sends a stronger one.
  window.addEventListener('pointerdown', (ev) => {
    if (reduce.matches) return;
    const k = canvas.width / window.innerWidth;
    const strong = ev.target instanceof Element && ev.target.closest('.btn, summary, .nav-link');
    rip.set([ev.clientX * k, (window.innerHeight - ev.clientY) * k, (performance.now() - t0) / 1000, strong ? 1 : 0.6], (next++ % RIPPLES) * 4);
  }, { passive: true });
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); cancelAnimationFrame(raf); canvas.remove(); });
  start();
  requestAnimationFrame(() => canvas.classList.add('is-live'));
})();
