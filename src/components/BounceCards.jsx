import { Children, useEffect, useRef } from 'react';
import './BounceCards.css';

const PATTERN = [1, 0.5, -0.3, -1, 0.2, 0.75, -0.6, 0.35, -0.85, 0.1];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function toCard(item) {
  if (typeof item === 'string') return { src: item, alt: '' };
  if (item && typeof item === 'object' && 'src' in item) return { src: item.src, alt: item.alt ?? '' };
  return { content: item };
}

export default function BounceCards({
  images = [],
  items,
  children,
  layout = 'stack',
  className = '',
  style,
  containerWidth = 400,
  containerHeight = 400,
  cardSize = 200,
  spread = 85,
  rotation = 10,
  arc = 0,
  animationDelay = 0.3,
  animationStagger = 0.07,
  bounciness = 0.34,
  enableHover = true,
  pushDistance = 160,
  hoverScale = 1.035,
  borderWidth = 5,
  borderColor = 'var(--paper)',
  radius = 25,
  shadow = true,
  transformStyles,
  onCardClick,
}) {
  const rootRef = useRef(null);
  const cardRefs = useRef([]);
  const wakeRef = useRef(null);
  const contentItems = items ?? (children ? Children.toArray(children) : images);
  const cards = contentItems.map(toCard);
  const count = cards.length;
  const middle = (count - 1) / 2;
  const reach = Math.max(1, middle);
  const slots = cards.map((_, index) => {
    if (layout === 'grid') return { x: 0, y: 0, rotate: 0 };
    const offset = index - middle;
    return {
      x: offset * spread,
      y: arc * (offset / reach) ** 2,
      rotate: rotation * PATTERN[index % PATTERN.length],
    };
  });
  const settings = {
    slots,
    layout,
    cardSize: Math.max(10, cardSize),
    delay: Math.max(0, animationDelay),
    stagger: Math.max(0, animationStagger),
    bounciness: clamp(bounciness, 0, 1),
    enableHover,
    pushDistance,
    hoverScale: clamp(hoverScale, 0.5, 2),
    clickable: typeof onCardClick === 'function',
  };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const clickRef = useRef(onCardClick);
  clickRef.current = onCardClick;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !cards.length) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const bodies = [];
    const state = { hovered: -1, time: 0, layer: -1, visible: true };
    let raf = 0;
    let last = performance.now();
    let alive = true;

    const body = (index) => {
      if (!bodies[index]) {
        const slot = settingsRef.current.slots[index] ?? { x: 0, y: 0, rotate: 0 };
        bodies[index] = { x: slot.x, y: slot.y, rotate: slot.rotate, scale: reduce ? 1 : 0, vx: 0, vy: 0, vr: 0, vs: 0, born: state.time };
      }
      return bodies[index];
    };
    const step = (value, velocity, target, stiffness, damping, dt) => {
      const nextVelocity = velocity + ((target - value) * stiffness - velocity * damping) * dt;
      return [value + nextVelocity * dt, nextVelocity];
    };

    const frame = (now) => {
      raf = 0;
      if (!alive || !state.visible || document.hidden) return;
      const config = settingsRef.current;
      const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
      last = now;
      state.time += dt;
      const popStiffness = 150;
      const popDamping = 2 * (1 - 0.72 * config.bounciness) * Math.sqrt(popStiffness);
      const moveStiffness = 190;
      const moveDamping = 2 * (reduce ? 1 : 0.78) * Math.sqrt(moveStiffness);
      const substeps = Math.ceil(dt / (1 / 240));
      const h = dt / substeps;
      let moving = 0;

      for (let index = 0; index < config.slots.length; index++) {
        const element = cardRefs.current[index];
        if (!element) continue;
        const card = body(index);
        const slot = config.slots[index];
        const appeared = reduce || state.time - card.born >= config.delay + index * config.stagger;
        let targetX = slot.x;
        let targetY = slot.y;
        let targetRotate = slot.rotate;
        let targetScale = appeared ? 1 : 0;

        if (config.enableHover && state.hovered >= 0 && appeared) {
          if (config.layout === 'grid') {
            if (index === state.hovered) {
              targetY = -5;
              targetRotate = 0;
              targetScale = config.hoverScale;
            }
          } else if (index === state.hovered) {
            targetY = slot.y - config.cardSize * 0.04;
            targetRotate = 0;
            targetScale = config.hoverScale;
          } else {
            targetX = slot.x + Math.sign(index - state.hovered) * config.pushDistance;
          }
        }

        for (let substep = 0; substep < substeps; substep++) {
          [card.x, card.vx] = step(card.x, card.vx, targetX, moveStiffness, moveDamping, h);
          [card.y, card.vy] = step(card.y, card.vy, targetY, moveStiffness, moveDamping, h);
          [card.rotate, card.vr] = step(card.rotate, card.vr, targetRotate, moveStiffness, moveDamping, h);
          if (reduce) { card.scale = targetScale; card.vs = 0; }
          else [card.scale, card.vs] = step(card.scale, card.vs, targetScale, popStiffness, popDamping, h);
        }
        moving += Math.abs(card.vx) + Math.abs(card.vy) + Math.abs(card.vr) + Math.abs(card.vs) * 100
          + Math.abs(targetX - card.x) + Math.abs(targetY - card.y) + Math.abs(targetRotate - card.rotate)
          + Math.abs(targetScale - card.scale) * 100 + (appeared ? 0 : 1);
        const transform = config.layout === 'grid'
          ? `translate3d(${card.x.toFixed(2)}px, ${card.y.toFixed(2)}px, 0) rotate(${card.rotate.toFixed(3)}deg) scale(${Math.max(0, card.scale).toFixed(4)})`
          : `translate(-50%, -50%) translate3d(${card.x.toFixed(2)}px, ${card.y.toFixed(2)}px, 0) rotate(${card.rotate.toFixed(3)}deg) scale(${Math.max(0, card.scale).toFixed(4)})`;
        element.style.transform = transform;
      }

      if (state.layer !== state.hovered) {
        state.layer = state.hovered;
        cardRefs.current.forEach((element, index) => {
          if (!element) return;
          element.style.zIndex = index === state.hovered ? String(config.slots.length + 1) : String(index + 1);
          element.toggleAttribute('data-active', index === state.hovered);
        });
      }
      if (moving > 0.02) raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (!raf && alive && state.visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    wakeRef.current = wake;
    const pick = (event) => {
      const target = event.target instanceof Element ? event.target.closest('.bounce-cards__card') : null;
      return target ? cardRefs.current.indexOf(target) : -1;
    };
    const onMove = (event) => {
      const next = pick(event);
      if (next !== state.hovered) { state.hovered = next; wake(); }
    };
    const onLeave = () => { if (state.hovered !== -1) { state.hovered = -1; wake(); } };
    const onClick = (event) => {
      const index = pick(event);
      if (index < 0) return;
      if (bodies[index] && !reduce) bodies[index].vs -= 1.1;
      wake();
      clickRef.current?.(index);
    };
    const onFocus = (event) => {
      const target = event.target instanceof Element ? event.target.closest('.bounce-cards__card') : null;
      const index = target ? cardRefs.current.indexOf(target) : -1;
      if (index >= 0) { state.hovered = index; wake(); }
    };
    const onFocusOut = (event) => {
      if (!root.contains(event.relatedTarget)) onLeave();
    };
    const onKey = (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const target = event.target instanceof Element ? event.target.closest('.bounce-cards__card') : null;
      const index = target ? cardRefs.current.indexOf(target) : -1;
      if (index < 0 || !settingsRef.current.clickable) return;
      event.preventDefault();
      if (bodies[index] && !reduce) bodies[index].vs -= 1.1;
      wake();
      clickRef.current?.(index);
    };
    const onVisibility = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); };
    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => { state.visible = entry.isIntersecting; if (state.visible) wake(); else { cancelAnimationFrame(raf); raf = 0; } })
      : null;

    observer?.observe(root);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerdown', onMove);
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('click', onClick);
    root.addEventListener('focusin', onFocus);
    root.addEventListener('focusout', onFocusOut);
    root.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    wake();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      observer?.disconnect();
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerdown', onMove);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('click', onClick);
      root.removeEventListener('focusin', onFocus);
      root.removeEventListener('focusout', onFocusOut);
      root.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => { wakeRef.current?.(); });

  return (
    <div
      ref={rootRef}
      className={`bounce-cards${layout === 'grid' ? ' bounce-cards--grid' : ''}${className ? ` ${className}` : ''}`}
      style={{
        width: containerWidth,
        height: layout === 'grid' ? 'auto' : containerHeight,
        '--bounce-cards-size': `${Math.max(10, cardSize)}px`,
        '--bounce-cards-border': `${Math.max(0, borderWidth)}px`,
        '--bounce-cards-border-color': borderColor,
        '--bounce-cards-radius': `${Math.max(0, radius)}px`,
        '--bounce-cards-shadow': shadow ? '0 1px 2px rgba(0,0,0,.12), 0 10px 28px -6px rgba(0,0,0,.32)' : 'none',
        '--bounce-cards-shadow-active': shadow ? '0 2px 4px rgba(0,0,0,.14), 0 22px 44px -10px rgba(0,0,0,.32)' : 'none',
        ...style,
      }}
    >
      {cards.map((card, index) => (
        <div
          key={index}
          ref={(element) => { cardRefs.current[index] = element; }}
          className={`bounce-cards__card${settings.clickable ? ' bounce-cards__card--clickable' : ''}`}
          style={{ zIndex: index + 1 }}
          {...(settings.clickable ? { role: 'button', tabIndex: 0, 'aria-label': card.alt || `Card ${index + 1}` } : null)}
        >
          {card.content ?? (card.src && <img src={card.src} alt={card.alt} draggable={false} />)}
        </div>
      ))}
    </div>
  );
}
