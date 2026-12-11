import { useEffect, useRef } from 'react';
import './Galaxy.css';

const VERTEX_SHADER = `#version 300 es
in vec2 aPosition;
void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
uniform float uDensity;
uniform float uSpeed;
uniform float uGlow;
uniform float uTwinkle;
uniform float uOpacity;
uniform float uMouseActive;
uniform vec2 uMouse;
uniform int uLayers;
uniform vec3 uColors[4];
out vec4 outColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 starLayer(vec2 uv, float layer, float time) {
  vec2 grid = uv * (12.0 + layer * 8.0) * uDensity;
  vec2 cell = floor(grid);
  vec2 local = fract(grid) - 0.5;
  float seed = hash21(cell + layer * 71.0);
  vec2 jitter = vec2(hash21(cell + 3.1), hash21(cell + 8.7)) * 0.72 - 0.36;
  float distanceToStar = length(local - jitter);
  float size = mix(0.012, 0.052, pow(seed, 7.0));
  float core = exp(-distanceToStar * distanceToStar / max(size * size, 0.0001));
  float halo = exp(-distanceToStar * 9.0) * uGlow * 0.11;
  float twinkle = 1.0 - uTwinkle * 0.28 + uTwinkle * 0.28 * sin(time * (0.45 + seed) + seed * 42.0);
  float brightness = (core + halo) * twinkle * step(0.19, seed);
  float colorPick = hash21(cell + 91.0);
  vec3 color = colorPick < 0.63 ? uColors[0] : colorPick < 0.88 ? uColors[1] : colorPick < 0.97 ? uColors[2] : uColors[3];
  float flare = exp(-abs(local.x - jitter.x) * 90.0) + exp(-abs(local.y - jitter.y) * 90.0);
  brightness += flare * step(0.994, seed) * uGlow * 0.045;
  return color * brightness * (1.0 - layer * 0.12);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / max(uResolution.y, 1.0);
  uv -= (uMouse - 0.5) * uMouseActive * 0.045;
  vec3 color = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    if (i >= uLayers) break;
    float layer = float(i);
    float drift = uTime * uSpeed * (0.012 + layer * 0.008);
    color += starLayer(uv + vec2(drift * (layer + 1.0), -drift * 0.42), layer, uTime);
  }
  float alpha = clamp(max(max(color.r, color.g), color.b) * 1.65, 0.0, 0.82) * uOpacity;
  outColor = vec4(color * uOpacity, alpha);
}
`;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function makeShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function colorToRgb(color) {
  const match = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(color || '');
  return match ? match.slice(1).map((part) => parseInt(part, 16) / 255) : [1, 1, 1];
}

export default function Galaxy({
  starColors = ['#f3d5c5', '#e9968b', '#d8b8c3', '#8dc9bd'],
  density = 1,
  glowIntensity = 0.6,
  twinkleIntensity = 0.24,
  starSpeed = 0.16,
  speed = 0.32,
  layers = 3,
  mouseInteraction = true,
  opacity = 0.72,
  disableAnimation = false,
  dpr = 1.35,
  className = '',
  style,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const settingsRef = useRef(null);
  settingsRef.current = { starColors: starColors.slice(0, 4), density, glowIntensity, twinkleIntensity, starSpeed, speed, layers, mouseInteraction, opacity, disableAnimation, dpr };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || typeof window.WebGL2RenderingContext === 'undefined') return undefined;
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) return undefined;

    const vertex = makeShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragment = makeShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vertex || !fragment) return undefined;
    const program = gl.createProgram();
    if (!program) return undefined;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, 'aPosition');
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return undefined;
    }

    const uniforms = Object.fromEntries(['uResolution', 'uTime', 'uDensity', 'uSpeed', 'uGlow', 'uTwinkle', 'uOpacity', 'uMouseActive', 'uMouse', 'uLayers', 'uColors[0]'].map((name) => [name, gl.getUniformLocation(program, name)]));
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    let reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const pointer = { x: 0.5, y: 0.5, active: false };
    let frame = 0;
    let lastFrame = 0;
    let elapsed = 0;
    let visible = true;

    function resize() {
      const rect = container.getBoundingClientRect();
      const ratio = Math.min(settingsRef.current.dpr || window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(rect.width * ratio));
      canvas.height = Math.max(1, Math.round(rect.height * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
      draw();
    }

    function draw(now = 0) {
      const settings = settingsRef.current;
      const motionEnabled = !reduceMotion && !settings.disableAnimation;
      if (motionEnabled && lastFrame) elapsed += Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
      gl.uniform1f(uniforms.uTime, elapsed * settings.starSpeed * 10);
      gl.uniform1f(uniforms.uDensity, Math.max(0.2, settings.density));
      gl.uniform1f(uniforms.uSpeed, settings.speed);
      gl.uniform1f(uniforms.uGlow, settings.glowIntensity);
      gl.uniform1f(uniforms.uTwinkle, clamp(settings.twinkleIntensity, 0, 1));
      gl.uniform1f(uniforms.uOpacity, clamp(settings.opacity, 0, 1));
      gl.uniform1f(uniforms.uMouseActive, settings.mouseInteraction && pointer.active && !reduceMotion ? 1 : 0);
      gl.uniform2f(uniforms.uMouse, pointer.x, pointer.y);
      gl.uniform1i(uniforms.uLayers, clamp(Math.round(settings.layers), 2, 4));
      const colors = new Float32Array(12);
      settings.starColors.forEach((color, index) => colors.set(colorToRgb(color), index * 3));
      gl.uniform3fv(uniforms['uColors[0]'], colors);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function tick(now) {
      frame = 0;
      if (!visible || document.hidden) return;
      draw(now);
      if (!reduceMotion && !settingsRef.current.disableAnimation) frame = requestAnimationFrame(tick);
    }

    function wake() {
      if (!frame && visible && !document.hidden && !reduceMotion && !settingsRef.current.disableAnimation) frame = requestAnimationFrame(tick);
    }

    function onPointerMove(event) {
      const rect = container.getBoundingClientRect();
      pointer.x = clamp((event.clientX - rect.left) / Math.max(rect.width, 1), 0, 1);
      pointer.y = 1 - clamp((event.clientY - rect.top) / Math.max(rect.height, 1), 0, 1);
      pointer.active = settingsRef.current.mouseInteraction;
      wake();
    }
    function onPointerLeave() { pointer.active = false; }
    function onVisibilityChange() { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else wake(); }
    function onMotionChange(event) {
      reduceMotion = event.matches;
      if (reduceMotion) { cancelAnimationFrame(frame); frame = 0; }
      resize();
      wake();
    }

    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    const intersectionObserver = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); else { cancelAnimationFrame(frame); frame = 0; } }) : null;
    intersectionObserver?.observe(container);
    const motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    motionPreference?.addEventListener?.('change', onMotionChange);
    resize();
    if (!reduceMotion && !settingsRef.current.disableAnimation) wake();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionPreference?.removeEventListener?.('change', onMotionChange);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, []);

  return <div ref={containerRef} className={`galaxy-container ${className}`} style={style} aria-hidden="true"><canvas ref={canvasRef} className="galaxy-canvas" /></div>;
}
