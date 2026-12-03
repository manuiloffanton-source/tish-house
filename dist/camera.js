(() => {
  'use strict';

  const assets = new URL('assets/', document.currentScript?.src || document.baseURI);
  const views = [
    { name: 'shore', focus: [0.66, 0.55], framing: 0.60, travel: 0.83 },
    { name: 'facade', focus: [0.52, 0.55], framing: 0.51, travel: 0.92 },
    { name: 'living', focus: [0.69, 0.49], framing: 0.58, travel: 0.70 },
    { name: 'terrace', focus: [0.48, 0.45], framing: 0.62, travel: 0 }
  ];

  const vertexSource = `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
      gl_Position = vec4(position, 0.0, 1.0);
      uv = vec2(position.x, -position.y) * 0.5 + 0.5;
    }`;

  const fragmentSource = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D photoA, photoB, depthA, depthB;
    uniform vec2 cropA, cropB, centerA, centerB, focusA, focusB;
    uniform vec2 pointer, metric;
    uniform float t, travel, mood, time;

    // Invert the projected dolly for each pixel. Closer surfaces expand
    // and move laterally faster than the horizon.
    vec3 project(sampler2D depths, vec2 crop, vec2 center, vec2 focus, float distance) {
      vec2 p = (uv - 0.5) * crop + center;
      vec2 q = p;
      float z = 0.0;
      vec2 drift = vec2(sin(time * 0.45), cos(time * 0.35)) * 0.0014 * (0.3 + z);
      for (int i = 0; i < 3; i++) {
        z = texture2D(depths, q).r;
        float scale = 1.038 + distance * (0.54 + 0.72 * z);
        vec2 shift = pointer * crop * (0.002 + 0.009 * z) + drift * crop * (0.5 + 0.5 * z);
        q = focus + (p - focus) / scale + shift;
      }
      return vec3(q, z);
    }

    vec3 applyAtmosphere(vec3 color, float depthVal) {
      // Morning mist (mood < 0): cool silver-blue highlights and gentle horizon haze
      if (mood < 0.0) {
        float m = clamp(-mood, 0.0, 1.0);
        vec3 cooled = color * mix(vec3(1.0), vec3(0.92, 0.96, 1.02), m) + vec3(0.025, 0.032, 0.038) * m;
        float haze = (1.0 - depthVal) * 0.22 * m;
        color = mix(cooled, vec3(0.79, 0.85, 0.89), haze);
      } else if (mood > 0.0) {
        // Blue-hour twilight (mood > 0): cool exterior dusk while preserving warm interior firelight
        float m = clamp(mood, 0.0, 1.0);
        float warm = smoothstep(0.08, 0.35, color.r - color.b) * smoothstep(0.25, 0.75, color.r);
        vec3 dusk = color * vec3(0.62, 0.70, 0.86) + vec3(0.26, 0.14, 0.04) * warm;
        color = mix(color, dusk, m);
      }
      // Subtle cinematic edge vignette so hero typography remains crisp
      vec2 centered = uv - 0.5;
      float vig = 1.0 - dot(centered, centered) * 0.28;
      return clamp(color * vig, 0.0, 1.0);
    }

    void main() {
      float arrival = smoothstep(0.0, 1.0, t);
      vec3 a = project(depthA, cropA, centerA, focusA, arrival * travel);
      vec3 first = texture2D(photoA, a.xy).rgb;
      if (t <= 0.42) {
        gl_FragColor = vec4(applyAtmosphere(first, a.z), 1.0);
        return;
      }

      // The next room first appears at the architectural opening. The broad
      // feather carries the transition across the foreground as we enter.
      vec2 opening = (focusA - centerA) / cropA + 0.5;
      float radius = length((uv - opening) * metric);
      float edge = 0.62 * radius + 0.075 * a.z;
      float reveal = smoothstep(edge, edge + 0.32, (t - 0.42) / 0.56);
      vec3 b = project(depthB, cropB, centerB, focusB, -0.02 * (1.0 - arrival));
      vec3 second = texture2D(photoB, b.xy).rgb;
      vec3 color = mix(first, second, reveal);
      float depthVal = mix(a.z, b.z, reveal);
      gl_FragColor = vec4(applyAtmosphere(color, depthVal), 1.0);
    }`;

  function createHouseCamera(canvas, { onReady } = {}) {
    let gl = null;
    let program = null;
    let buffer = null;
    let textures = [];
    let locations = {};
    let active = false;
    let destroyed = false;
    let generation = 0;
    let progress = 0;
    let px = 0;
    let py = 0;
    let moodVal = 0;
    let timeVal = 0;
    let imageAspects = [];
    let firstDraw = true;
    const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
    canvas.style.pointerEvents = 'none';
    canvas.style.visibility = 'hidden';

    function shader(type, source) {
      const result = gl.createShader(type);
      gl.shaderSource(result, source);
      gl.compileShader(result);
      if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) {
        const message = gl.getShaderInfoLog(result);
        gl.deleteShader(result);
        throw new Error(message);
      }
      return result;
    }

    function texture(image) {
      const result = gl.createTexture();
      textures.push(result);
      gl.bindTexture(gl.TEXTURE_2D, result);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    function loadImage(path) {
      return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = new URL(path, assets).href;
      });
    }

    function release() {
      active = false;
      canvas.style.visibility = 'hidden';
      if (gl) {
        textures.forEach(item => gl.deleteTexture(item));
        if (buffer) gl.deleteBuffer(buffer);
        if (program) gl.deleteProgram(program);
      }
      textures = [];
      buffer = program = null;
    }

    // Fill the viewport as object-fit: cover would. The mobile crop follows
    // each scene's optical center without letting any edge enter the frame.
    function setView(index, slot, aspect) {
      const view = views[index];
      const imageAspect = imageAspects[index];
      const x = Math.min(1, aspect / imageAspect);
      const y = Math.min(1, imageAspect / aspect);
      const centerX = clamp(view.framing, x / 2, 1 - x / 2);
      gl.uniform2f(locations['crop' + slot], x, y);
      gl.uniform2f(locations['center' + slot], centerX, 0.5);
      gl.uniform2fv(locations['focus' + slot], view.focus);
      const unit = slot === 'A' ? 0 : 2;
      for (let k = 0; k < 2; k++) {
        gl.activeTexture(gl.TEXTURE0 + unit + k);
        gl.bindTexture(gl.TEXTURE_2D, textures[index * 2 + k]);
      }
    }

    function draw() {
      if (!active || destroyed) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const resolution = Math.min(window.devicePixelRatio || 1, 1.6, 2200 / Math.max(width, height));
      const w = Math.max(1, Math.round(width * resolution));
      const h = Math.max(1, Math.round(height * resolution));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      const index = Math.floor(progress);
      const aspect = width / height;
      setView(index, 'A', aspect);
      setView(Math.min(index + 1, views.length - 1), 'B', aspect);
      gl.uniform1f(locations.travel, views[index].travel);
      gl.uniform1f(locations.t, progress - index);
      gl.uniform1f(locations.mood, moodVal);
      gl.uniform1f(locations.time, timeVal);
      gl.uniform2f(locations.pointer, px, py);
      gl.uniform2f(locations.metric, Math.min(1, aspect), Math.min(1, 1 / aspect));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (firstDraw) {
        firstDraw = false;
        canvas.style.visibility = 'visible';
        if (onReady) onReady();
      }
    }

    async function initialize() {
      const version = ++generation;
      try {
        gl = canvas.getContext('webgl', {
          alpha: false, antialias: false, depth: false, stencil: false,
          preserveDrawingBuffer: false, powerPreference: 'low-power'
        });
        if (!gl) return;
        const images = await Promise.all(views.flatMap(({ name }) => [
          loadImage(name + '.webp'), loadImage('depth-' + name + '.webp')
        ]));
        if (destroyed || version !== generation || gl.isContextLost()) return;
        imageAspects = images.filter((_, i) => i % 2 === 0)
          .map(image => image.naturalWidth / image.naturalHeight);
        const vertex = shader(gl.VERTEX_SHADER, vertexSource);
        const fragment = shader(gl.FRAGMENT_SHADER, fragmentSource);
        program = gl.createProgram();
        gl.attachShader(program, vertex);
        gl.attachShader(program, fragment);
        gl.linkProgram(program);
        gl.deleteShader(vertex);
        gl.deleteShader(fragment);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          throw new Error(gl.getProgramInfoLog(program));
        }
        gl.useProgram(program);
        buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const position = gl.getAttribLocation(program, 'position');
        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
        for (const name of ['cropA', 'cropB', 'centerA', 'centerB', 'focusA',
          'focusB', 'pointer', 'metric', 't', 'travel', 'mood', 'time']) {
          locations[name] = gl.getUniformLocation(program, name);
        }
        ['photoA', 'depthA', 'photoB', 'depthB'].forEach((name, unit) => {
          gl.uniform1i(gl.getUniformLocation(program, name), unit);
        });
        images.forEach(texture);
        if (gl.getError() !== gl.NO_ERROR) throw new Error('Texture upload failed');
        firstDraw = true;
        active = true;
        draw();
      } catch {
        if (version === generation) release();
      }
    }

    function lost(event) {
      event.preventDefault();
      generation++;
      release();
    }

    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(draw) : null;
    observer?.observe(canvas);
    window.addEventListener('resize', draw);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', initialize);
    initialize();

    return {
      render(value, pointerX = 0, pointerY = 0, moodValue = 0, elapsedSec = 0) {
        progress = clamp(Number.isFinite(value) ? value : 0, 0, views.length - 1);
        px = clamp(Number.isFinite(pointerX) ? pointerX : 0, -1, 1);
        py = clamp(Number.isFinite(pointerY) ? pointerY : 0, -1, 1);
        moodVal = clamp(Number.isFinite(moodValue) ? moodValue : 0, -1, 1);
        timeVal = Number.isFinite(elapsedSec) ? elapsedSec : 0;
        draw();
      },
      destroy() {
        destroyed = true;
        generation++;
        observer?.disconnect();
        window.removeEventListener('resize', draw);
        canvas.removeEventListener('webglcontextlost', lost);
        canvas.removeEventListener('webglcontextrestored', initialize);
        release();
        imageAspects = [];
      }
    };
  }
  window.createHouseCamera = createHouseCamera;
})();
