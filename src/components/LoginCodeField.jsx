import { useEffect, useRef } from 'react';

const GLYPHS = '01ACGT+-·';
const COLORS = ['#D7263D', '#F1F5F9', 'rgba(241,245,249,.5)'];

export default function LoginCodeField({ reduceMotion = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reduceMotion) return undefined;

    const context = canvas.getContext('2d');
    if (!context) return undefined;
    let width = 0;
    let height = 0;
    let frame = 0;
    let particles = [];

    function resize() {
      const bounds = canvas.getBoundingClientRect();
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      const count = Math.min(30, Math.max(12, Math.round((width * height) / 18000)));
      particles = Array.from({ length: count }, (_, index) => ({
        x: (index * 97.31) % Math.max(width, 1),
        y: (index * 53.73) % Math.max(height, 1),
        glyph: GLYPHS[index % GLYPHS.length],
        color: COLORS[index % COLORS.length],
        size: 10 + (index % 6),
        drift: 0.18 + (index % 5) * 0.055,
        phase: index * 2.399,
      }));
    }

    let lastFrameAt = 0;
    let visible = true;
    function draw(time = 0) {
      if (!visible || document.visibilityState === 'hidden') {
        frame = 0;
        return;
      }
      if (time - lastFrameAt < 32) {
        frame = window.requestAnimationFrame(draw);
        return;
      }
      lastFrameAt = time;
      context.clearRect(0, 0, width, height);
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      particles.forEach((particle, index) => {
        particle.y -= particle.drift;
        particle.x += Math.sin(time * 0.00035 + particle.phase) * 0.12;
        if (particle.y < -16) {
          particle.y = height + 12;
          particle.x = (index * 97.31) % Math.max(width, 1);
          particle.glyph = GLYPHS[(index + Math.floor(time / 4800)) % GLYPHS.length];
        }
        const shimmer = 0.14 + (Math.sin(time * 0.001 + particle.phase) + 1) * 0.09;
        context.globalAlpha = shimmer;
        context.fillStyle = particle.color;
        context.font = `500 ${particle.size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        context.fillText(particle.glyph, particle.x, particle.y);
      });
      context.globalAlpha = 1;
      frame = window.requestAnimationFrame(draw);
    }

    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && document.visibilityState === 'visible' && !frame) frame = window.requestAnimationFrame(draw);
        else if (!visible && frame) { window.cancelAnimationFrame(frame); frame = 0; }
      }, { rootMargin: '80px' })
      : null;
    observer?.observe(canvas);
    resize();
    if (visible) frame = window.requestAnimationFrame(draw);
    window.addEventListener('resize', resize, { passive: true });
    function resumeWhenVisible() {
      if (document.visibilityState === 'visible' && !frame) frame = window.requestAnimationFrame(draw);
      else if (document.visibilityState === 'hidden' && frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
    }
    document.addEventListener('visibilitychange', resumeWhenVisible);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', resumeWhenVisible);
      observer?.disconnect();
    };
  }, [reduceMotion]);

  return <canvas ref={canvasRef} className="auth-code-field" aria-hidden="true" />;
}
