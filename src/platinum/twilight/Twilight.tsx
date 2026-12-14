import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import { sprites, type Sprite } from './sprites';
import './twilight.css';

const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
function subscribeMotion(listener: () => void) {
  motionQuery.addEventListener('change', listener);
  return () => motionQuery.removeEventListener('change', listener);
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribeMotion, () => motionQuery.matches);
}

// Coordinates and widths in twilight.webp pixels, then period and phase in seconds.
type Light = readonly [number, number, number, number, number];

// Star centers.
const stars = [
  [172, 52, 32, 6.1, 2.6],
  [705, 63, 30, 7.8, 0.4],
  [1545, 73, 34, 6.9, 5.5],
  [40, 68, 11, 8.3, 1.1],
  [203, 121, 12, 5.7, 0.1],
  [369, 116, 14, 6.4, 1.5],
  [454, 87, 13, 8.9, 6.6],
  [525, 164, 10, 5.3, 4.2],
  [635, 92, 13, 7.3, 5.6],
  [905, 94, 12, 5.9, 2.8],
  [1223, 111, 15, 8.1, 4.1],
  [1377, 160, 13, 6.3, 0.5],
  [1476, 77, 12, 7.1, 2.4],
] as const;

// Top left of each gold streak. Stagger the two groups so at most two glint at once.
const reflections = [
  [1424, 621, 8, 8.8, 0],
  [1482, 613, 10, 8.8, 5.3],
  [1399, 620, 6, 8.8, 3.1],
  [1513, 625, 18, 11.6, 10.5],
  [1551, 612, 12, 11.6, 5.9],
  [1512, 638, 10, 11.6, 2.7],
] as const;

const xPercent = (value: number) => (100 * value) / 1672 + '%';
const yPercent = (value: number) => (100 * value) / 941 + '%';

// The two curls in the lettering echo the tail just above the stone.
const ju =
  'M4 0h2v2H4z M4 4H6V11H5V12H4V13H1V12H0V10H1V11H3V10H4Z M8 4H10V8H12V7H13V4H15V10H13V9H12V10H9V9H8Z';

function Engraving({ onOpen }: { onOpen?: () => void }) {
  return (
    <span
      className="twilight-stone"
      style={{
        left: xPercent(261),
        top: yPercent(858),
        width: xPercent(32),
        height: yPercent(14),
      }}
    >
      <svg
        aria-hidden="true"
        className="twilight-engraving"
        viewBox="0 0 32 14"
      >
        <title>juju</title>
        {[1, 17].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d={ju} transform="translate(-.5 1)" fill="#a77999" />
            <path d={ju} fill="#18164b" />
            <path d="M4 2h1v1H4z M1 13h2v1H1z M9 10h2v1H9z" fill="#d59393" />
          </g>
        ))}
      </svg>
      {onOpen && (
        <button
          className="twilight-letter"
          type="button"
          lang="zh-CN"
          aria-label="juju · 给居居"
          onClick={onOpen}
        />
      )}
    </span>
  );
}

function renderLights(className: string, lights: readonly Light[]) {
  return lights.map(([x, y, width, period, phase]) => (
    <i
      key={x}
      className={className}
      style={
        {
          left: xPercent(x),
          top: yPercent(y),
          width: xPercent(width),
          '--period': period + 's',
          '--offset': -phase + 's',
        } as CSSProperties
      }
    />
  ));
}

function AnimatedSprite({
  sprite,
  image,
}: {
  sprite: Sprite;
  image: HTMLImageElement;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { x, y, width, height, frames } = sprite;
  useLayoutEffect(() => {
    const element = canvas.current!;
    const ctx = element.getContext('2d');
    if (!ctx) return;
    const { timeline } = sprite;

    // Paint each pose once. The compositor then advances the strip in whole frames.
    ctx.clearRect(0, 0, element.width, element.height);
    for (let frame = 0; frame < frames; frame++) {
      ctx.save();
      ctx.translate(-x, height * frame - y);
      ctx.beginPath();
      ctx.rect(x, y, width, height);
      ctx.clip();
      sprite.paint(ctx, image, frame / (frames - 1));
      ctx.restore();
    }
    const duration = timeline[timeline.length - 1][0];
    const animation = element.animate(
      timeline.map(([time, frame], i) => {
        const count = Math.abs((timeline[i + 1]?.[1] ?? frame) - frame);
        return {
          offset: time / duration,
          transform: `translateY(${(-100 * frame) / frames}%)`,
          easing: count ? `steps(${count})` : 'linear',
        };
      }),
      { duration, iterations: Infinity },
    );
    return () => animation.cancel();
  }, [image, sprite, x, y, width, height, frames]);

  return (
    <div
      className={`twilight-sprite twilight-${sprite.name}`}
      style={{
        left: xPercent(x),
        top: yPercent(y),
        width: xPercent(width),
        height: yPercent(height),
      }}
    >
      <canvas
        ref={canvas}
        width={width}
        height={height * frames}
        style={{ height: 100 * frames + '%' }}
      />
    </div>
  );
}

export function Twilight({
  animate,
  onFocus,
  onOpenLetter,
}: {
  animate: boolean;
  onFocus?: () => void;
  onOpenLetter?: () => void;
}) {
  const scene = useRef<HTMLDivElement>(null);
  // WebKit can reuse a failed preload. Share one fresh URL for the retry,
  // whether the failure happened before or after React mounted.
  const [retry, setRetry] = useState(
    () => document.documentElement.dataset.twilight === 'failed',
  );
  const [image, setImage] = useState<HTMLImageElement>();
  const [painted, setPainted] = useState(false);
  const [visible, setVisible] = useState(false);
  const reduced = useReducedMotion();
  const enabled = animate && !reduced;

  // Let the static scene paint before building the canvas frame strips.
  // A cached image can be ready before the first style calculation and have
  // no transition, so allow a paint in that case too.
  useEffect(() => {
    if (!image || !enabled || painted) return;
    let cancelled = false;
    let frame = requestAnimationFrame(() => {
      const fades = image.getAnimations().map((effect) => effect.finished);
      void Promise.allSettled(fades).then(() => {
        if (!cancelled) frame = requestAnimationFrame(() => setPainted(true));
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [image, enabled, painted]);

  useEffect(() => {
    if (!enabled || !painted) return;
    // The Welcome picture is only visible in taller windows.
    let inView = false;
    const update = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    observer.observe(scene.current!);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [enabled, painted]);

  const moving = enabled && visible && image;
  return (
    <div
      ref={scene}
      onFocus={onFocus}
      className={`p9-twilight${moving ? ' is-animated' : ''}`}
    >
      <div className={`p9-twilight-plane${enabled ? ' can-fade' : ''}`}>
        <img
          src={retry ? '/twilight.webp?retry' : '/twilight.webp'}
          fetchPriority="high"
          className={image ? 'is-ready' : undefined}
          alt=""
          draggable={false}
          onLoad={(e) => setImage(e.currentTarget)}
          onError={retry ? undefined : () => setRetry(true)}
        />
        {image && <Engraving onOpen={onOpenLetter} />}
        {moving && (
          <>
            {sprites.map((sprite) => (
              <AnimatedSprite key={sprite.name} sprite={sprite} image={image} />
            ))}
            {renderLights('twilight-star', stars)}
            {renderLights('twilight-reflection', reflections)}
          </>
        )}
      </div>
    </div>
  );
}
