const SINK_MS = 240;
const RISE_MS = 820;
const TOTAL_MS = SINK_MS + RISE_MS;
const DEPTH = .27;

function smooth(start, end, value) {
  const x = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

function restingFrame(night) {
  return { sink: 0, surge: 0, dip: 0, colour: night, muted: night, room: night };
}

function transitionFrame(from, to, elapsed) {
  const rise = Math.min(1, Math.max(0, (elapsed - SINK_MS) / RISE_MS));
  const sink = elapsed < SINK_MS ? smooth(0, SINK_MS, elapsed) : (1 - rise) ** 3.4;
  return {
    sink: DEPTH * sink,
    surge: smooth(0, SINK_MS * .92, elapsed) * (1 - smooth(SINK_MS + 70, SINK_MS + RISE_MS * .92, elapsed)),
    dip: smooth(30, 190, elapsed) * (1 - smooth(330, 720, elapsed)),
    colour: from + (to - from) * smooth(120, 520, elapsed),
    muted: from + (to - from) * smooth(340, 760, elapsed),
    room: from + (to - from) * smooth(180, 320, elapsed),
  };
}


const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 R;
uniform float T, S, K;
out vec4 O;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p) {
  float amp = 0.5, sum = 0.0;
  mat2 octaves = mat2(1.6, 1.2, -1.2, 1.6);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p + 5.3;
  for (int i = 0; i < 5; i++) {
    sum += amp * noise(p);
    p = octaves * p;
    amp *= 0.5;
  }
  return sum;
}
void main() {
  vec2 uv = gl_FragCoord.xy / R;
  uv.y = 1.0 - uv.y;
  vec2 p = vec2(uv.x * R.x / R.y, uv.y);
  float t = T * 0.05;
  vec2 w = vec2(fbm(p * 1.3 + vec2(t, -t * 0.6)), fbm(p * 1.3 + vec2(-t * 0.8, t) + 7.0));
  float d = fbm(p * 1.9 + w * 1.7 + vec2(t * 1.6, -t * 1.1 + S * 0.5));
  float e = fbm(p * 0.9 - w + vec2(-t, t * 0.5) + 3.0);
  float low = smoothstep(0.70, 1.04, uv.y + (d - 0.5) * 0.34);
  float edgeX = uv.x + (e - 0.5) * 0.28;
  float side = (1.0 - smoothstep(0.0, 0.2, edgeX) + smoothstep(0.8, 1.0, edgeX))
    * smoothstep(0.25, 0.6, uv.y) * 0.2;
  float wisps = smoothstep(0.5, 0.78, d) * smoothstep(0.22, 0.5, uv.y) * (1.0 - smoothstep(0.6, 0.86, uv.y)) * 0.18;
  float front = 1.02 - S * 0.68;
  float rise = smoothstep(front - 0.02, front + 0.26, uv.y + (d - 0.5) * 0.5);
  float haze = S * (0.3 + 0.46 * d);
  float cover = S * smoothstep(0.20, 0.94, S) * (0.86 + 0.14 * smoothstep(0.12, 0.60, uv.y));
  float rest = (low + side + wisps) * 0.36;
  float alpha = clamp(max(max(rest, rise * 0.97), max(haze, cover)), 0.0, 1.0);
  vec3 morning = mix(vec3(0.78, 0.74, 0.67), vec3(0.98, 0.92, 0.81), d * 1.15);
  vec3 night = mix(vec3(0.22, 0.15, 0.12), vec3(0.48, 0.35, 0.26), d * 1.1);
  vec2 lamp = (uv - vec2(0.62, 0.72)) * vec2(1.7, 2.6);
  float amber = exp(-dot(lamp, lamp) * 3.2) * K * 0.42 * (1.0 - S);
  vec3 c = mix(mix(morning, night, K), vec3(0.86, 0.55, 0.27), amber);
  O = vec4(c * alpha, alpha);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function createFog(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vertex || !fragment) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return null;
  }

  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const sizeUniform = gl.getUniformLocation(program, 'R');
  const timeUniform = gl.getUniformLocation(program, 'T');
  const surgeUniform = gl.getUniformLocation(program, 'S');
  const nightUniform = gl.getUniformLocation(program, 'K');
  gl.useProgram(program);

  return {
    resize(width, height) {
      const scale = Math.min(1, 960 / width);
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(sizeUniform, canvas.width, canvas.height);
    },
    draw(time, surge, night) {
      gl.uniform1f(timeUniform, time);
      gl.uniform1f(surgeUniform, surge);
      gl.uniform1f(nightUniform, night);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      gl.deleteProgram(program);
    },
  };
}

class ShadeShowroom extends HTMLElement {
  connectedCallback() {
    if (this.events) return;

    this.canvas = this.querySelector('canvas');
    this.dialog = this.querySelector('dialog');
    this.section = this.closest('.section-shade-showroom') ?? this.parentElement;
    this.photos = [...this.querySelectorAll('.shade-showroom__room-photo')];
    this.controls = [...this.querySelectorAll('[data-mode]')];
    this.preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.night = Number(this.dataset.scene !== 'morning');
    this.intent = this.night;
    this.animation = undefined;
    this.lastFrameTime = 0;
    this.cssValues = new Map();
    this.events = new AbortController();
    const { signal } = this.events;

    this.section.addEventListener('click', (event) => this.handleClick(event), { signal });
    this.dialog?.addEventListener('close', () => this.resetCatalog(), { signal });
    this.preference.addEventListener('change', () => this.schedule(), { signal });
    this.canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.fog = null;
      this.dataset.fog = 'css';
      this.schedule();
    }, { signal });
    this.canvas.addEventListener('webglcontextrestored', () => this.initFog(), { signal });
    this.sizeObserver = new ResizeObserver(() => this.resize());
    this.sizeObserver.observe(this);
    this.setupHomePreviews();
    this.initFog();
    this.showScene(this.night);
  }

  disconnectedCallback() {
    this.events?.abort();
    this.events = undefined;
    this.sizeObserver?.disconnect();
    this.photoObserver?.disconnect();
    cancelAnimationFrame(this.frameId);
    this.frameId = undefined;
    this.fog?.destroy();
    this.fog = null;
  }

  initFog() {
    this.fog = createFog(this.canvas);
    this.dataset.fog = this.fog ? 'webgl' : 'css';
    this.resize();
  }

  resize() {
    this.height = this.clientHeight;
    const width = this.clientWidth;
    if (width && this.height) this.fog?.resize(width, this.height);
    this.schedule();
  }

  setVar(name, value) {
    if (this.cssValues.get(name) === value) return;
    this.cssValues.set(name, value);
    this.style.setProperty(name, value);
  }

  schedule() {
    if (this.frameId === undefined && this.isConnected) {
      this.frameId = requestAnimationFrame((now) => this.tick(now));
    }
  }

  showScene(night) {
    this.night = night;
    this.dataset.scene = night ? 'night' : 'morning';
    this.photos.forEach((photo, index) => photo.setAttribute('aria-hidden', String(index !== night)));
  }

  syncControls() {
    this.controls.forEach((button) => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.mode === 'night') === this.intent));
    });
  }

  async chooseMode(night) {
    if (this.intent === night) return;
    this.intent = night;
    this.syncControls();

    const photo = this.photos[night];
    if (!photo.complete || !photo.naturalWidth) {
      try {
        await photo.decode();
      } catch {
        if (this.intent === night) {
          this.intent = this.animation?.to ?? this.night;
          this.syncControls();
        }
        return;
      }
    }
    this.schedule();
  }

  paint(frame, now) {
    this.setVar('--sink', `${(frame.sink * this.height).toFixed(1)}px`);
    this.setVar('--zoom', (frame.sink * .5).toFixed(4));
    this.setVar('--room-mix', frame.room.toFixed(4));
    this.setVar('--k', frame.colour.toFixed(4));
    this.setVar('--k2', frame.muted.toFixed(4));
    this.setVar('--dip', frame.dip.toFixed(4));
    this.setVar('--surge', frame.surge.toFixed(4));
    this.fog?.draw(now / 1000, frame.surge, frame.colour);
  }

  tick(now) {
    this.frameId = undefined;
    const next = this.intent;
    const ready = this.photos[next].naturalWidth > 0;

    if (this.preference.matches) {
      this.animation = undefined;
      if (ready) this.showScene(next);
      this.paint(restingFrame(this.night), this.lastFrameTime);
      return;
    }

    this.lastFrameTime = now;
    if (!this.animation && ready && next !== this.night) {
      this.animation = { started: now, from: this.night, to: next };
    }

    const active = this.animation;
    if (active) {
      const elapsed = now - active.started;
      if (elapsed >= SINK_MS && this.night !== active.to) this.showScene(active.to);
      if (elapsed < TOTAL_MS) {
        this.paint(transitionFrame(active.from, active.to, elapsed), now);
      } else {
        this.animation = undefined;
        this.paint(restingFrame(this.night), now);
      }
    } else {
      this.paint(restingFrame(this.night), now);
    }
    if (this.fog || this.animation || (ready && next !== this.night)) this.schedule();
  }

  handleClick(event) {
    const control = event.target.closest('[data-mode], [data-close], [data-reference], [data-back]');
    if (control?.hasAttribute('data-mode')) {
      this.chooseMode(Number(control.dataset.mode === 'night'));
    } else if (control?.hasAttribute('data-close') || event.target === this.dialog) {
      this.dialog?.close();
    } else if (control?.hasAttribute('data-reference') && this.dialog) {
      if (!this.dialog.open) {
        if (typeof this.dialog.showModal !== 'function') return;
        this.openCatalog();
      }
      this.showReference(control);
    } else if (control?.hasAttribute('data-back')) {
      this.resetCatalog(true);
    }
  }

  loadPhoto(image) {
    if (!image.dataset.src) return;
    image.setAttribute('href', image.dataset.src);
    image.removeAttribute('data-src');
  }

  setupHomePreviews() {
    const photos = this.section.querySelectorAll('[data-showroom-home] image[data-src]');
    if (photos.length === 0) return;
    this.photoObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const image = entry.target.querySelector('image');
        if (image) this.loadPhoto(image);
        this.photoObserver.unobserve(entry.target);
      }
    }, { rootMargin: '240px' });
    photos.forEach((image) => this.photoObserver.observe(image.closest('svg')));
  }

  openCatalog() {
    this.resetCatalog();
    this.dialog.querySelectorAll('image[data-src]').forEach((image) => this.loadPhoto(image));
    this.dialog.showModal();
  }

  showReference(button) {
    const dialog = this.dialog;
    const photo = button.querySelector('svg').cloneNode(true);
    this.loadPhoto(photo.querySelector('image'));
    const clip = photo.querySelector('clipPath');
    clip.id += '-detail';
    photo.querySelector('g').setAttribute('clip-path', `url(#${clip.id})`);
    photo.removeAttribute('aria-hidden');
    photo.setAttribute('role', 'img');
    photo.setAttribute('aria-label', `${button.dataset.title} drum lampshade`);

    dialog.querySelector('[data-detail-photo]').replaceChildren(photo);
    dialog.querySelector('[data-detail-title]').textContent = button.dataset.title;
    dialog.querySelector('[data-detail-family]').textContent = button.dataset.family;
    dialog.querySelector('[data-detail-note]').textContent = button.dataset.note;
    this.lastReference = [...dialog.querySelectorAll('[data-reference]')]
      .find((item) => item.dataset.title === button.dataset.title);
    dialog.querySelector('[data-catalog]').hidden = true;
    dialog.querySelector('[data-detail]').hidden = false;
    dialog.querySelector('[data-back]').focus();
  }

  resetCatalog(restoreFocus = false) {
    this.dialog.querySelector('[data-detail]').hidden = true;
    this.dialog.querySelector('[data-catalog]').hidden = false;
    if (restoreFocus) this.lastReference?.focus();
    this.lastReference = undefined;
  }
}

if (!customElements.get('shade-showroom')) customElements.define('shade-showroom', ShadeShowroom);

