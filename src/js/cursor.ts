const CURSOR_BASE = "/themes/lumina/assets/cursor";

interface CursorSet {
  arrow: string;
  hand: string;
  text?: string;
}

const CURSORS: Record<string, CursorSet> = {
  OwO: { arrow: "arrow.cur", hand: "hand.cur" },
  UwU: { arrow: "arrow.cur", hand: "hand.cur" },
  breeze: { arrow: "Arrow.cur", hand: "Hand.cur", text: "IBeam.cur" },
  mellow: { arrow: "arrow.cur", hand: "hand.cur" },
  water_01: { arrow: "arrow.cur", hand: "hand.cur" },
  water_02: { arrow: "arrow.cur", hand: "hand.cur" },
  horse: { arrow: "arrow.cur", hand: "hand.cur" },
  debris: { arrow: "arrow.cur", hand: "hand.cur" },
  overwatch: { arrow: "pointer.cur", hand: "link.cur", text: "text.cur" },
  rainbow_rain: { arrow: "normal.cur", hand: "link.cur", text: "texto.cur" },
  marry: { arrow: "arrow.cur", hand: "move.cur", text: "beam.cur" },
  black_cat: { arrow: "normal.cur", hand: "ayuda.cur", text: "texto.cur" },
  music_cat_01: { arrow: "arrow.cur", hand: "hand.cur" },
  music_cat_02: { arrow: "arrow.cur", hand: "hand.cur" },
};

const MOVE_INTERVALS: Record<string, number> = {
  trail: 24,
  fairy: 45,
  bubble: 60,
  snow: 80,
  ghost: 90,
  emoji: 90,
};

const EMOJIS = ["🌸", "✨", "🍀", "🐱", "🍭", "🌙", "🍡", "🫧"];

interface ParticleOptions {
  content?: string;
  color?: string;
  size?: number;
  duration?: number;
  frames: Keyframe[];
  shape?: "circle" | "text";
}

function spawnParticle(x: number, y: number, options: ParticleOptions): void {
  const el = document.createElement("span");
  el.setAttribute("aria-hidden", "true");
  const size = options.size ?? 14;
  el.textContent = options.content ?? "";
  el.style.cssText = [
    "position:fixed",
    `left:${x}px`,
    `top:${y}px`,
    "z-index:2147483647",
    "pointer-events:none",
    "translate:-50% -50%",
    `width:${options.shape === "circle" ? `${size}px` : "auto"}`,
    `height:${options.shape === "circle" ? `${size}px` : "auto"}`,
    options.shape === "circle" ? `border-radius:9999px;background:${options.color ?? "#fff"}` : "",
    `font-size:${size}px`,
    "line-height:1",
    `color:${options.color ?? "#fff"}`,
  ]
    .filter(Boolean)
    .join(";");
  document.body.appendChild(el);
  const animation = el.animate(options.frames, {
    duration: options.duration ?? 800,
    easing: "ease-out",
  });
  const remove = (): void => el.remove();
  animation.onfinish = remove;
  animation.oncancel = remove;
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function startMoveEffect(kind: string): void {
  let lastSpawn = 0;
  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  let kickFollow: (() => void) | null = null;

  if (kind === "dot" || kind === "springy") {
    const follower = document.createElement("span");
    follower.setAttribute("aria-hidden", "true");
    const isDot = kind === "dot";
    follower.textContent = isDot ? "" : "🐱";
    follower.style.cssText = [
      "position:fixed",
      "left:0",
      "top:0",
      "z-index:2147483646",
      "pointer-events:none",
      "translate:-50% -50%",
      "will-change:transform",
      isDot
        ? "width:14px;height:14px;border-radius:9999px;background:var(--accent);opacity:.55;filter:blur(1px)"
        : "font-size:20px;line-height:1",
    ].join(";");
    document.body.appendChild(follower);

    let currentX = targetX;
    let currentY = targetY;
    let velocityX = 0;
    let velocityY = 0;
    let rafId = 0;

    /* 用 transform 合成层更新位置；静止后停止 rAF 循环，避免空转耗电 */
    const tick = (): void => {
      rafId = 0;
      if (isDot) {
        currentX += (targetX - currentX) * 0.18;
        currentY += (targetY - currentY) * 0.18;
        if (Math.abs(targetX - currentX) < 0.1 && Math.abs(targetY - currentY) < 0.1) {
          currentX = targetX;
          currentY = targetY;
          follower.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
          return;
        }
        follower.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      } else {
        velocityX = (velocityX + (targetX - currentX) * 0.12) * 0.76;
        velocityY = (velocityY + (targetY - currentY) * 0.12) * 0.76;
        currentX += velocityX;
        currentY += velocityY;
        const settled =
          Math.abs(targetX - currentX) < 0.1 &&
          Math.abs(targetY - currentY) < 0.1 &&
          Math.abs(velocityX) < 0.1 &&
          Math.abs(velocityY) < 0.1;
        if (settled) {
          currentX = targetX;
          currentY = targetY;
          velocityX = 0;
          velocityY = 0;
          follower.style.rotate = "0deg";
          follower.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
          return;
        }
        follower.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
        follower.style.rotate = `${Math.max(-24, Math.min(24, velocityX * 3))}deg`;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    kickFollow = (): void => {
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };
    kickFollow();
  }

  window.addEventListener(
    "mousemove",
    (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (kind === "dot" || kind === "springy") {
        kickFollow?.();
        return;
      }

      const now = performance.now();
      const interval = MOVE_INTERVALS[kind] ?? 90;
      if (now - lastSpawn < interval) return;
      lastSpawn = now;

      const x = targetX + randomBetween(-6, 6);
      const y = targetY + randomBetween(-6, 6);

      if (kind === "bubble") {
        spawnParticle(x, y, {
          shape: "circle",
          size: randomBetween(9, 18),
          color: `hsl(${Math.random() * 360} 88% 72%)`,
          duration: 900,
          frames: [
            { transform: "scale(.35)", opacity: 0.85 },
            {
              transform: `translate(${randomBetween(-30, 30)}px, ${randomBetween(-80, -40)}px) scale(1.3)`,
              opacity: 0,
            },
          ],
        });
        return;
      }

      if (kind === "trail") {
        spawnParticle(x, y, {
          shape: "circle",
          size: randomBetween(6, 12),
          color: "var(--accent)",
          duration: 520,
          frames: [
            { transform: "scale(1)", opacity: 0.45 },
            { transform: "scale(.15)", opacity: 0 },
          ],
        });
        return;
      }

      if (kind === "ghost") {
        spawnParticle(x, y, {
          content: "👻",
          size: randomBetween(16, 22),
          duration: 1200,
          frames: [
            { transform: "translateY(0) scale(.9)", opacity: 0.8 },
            { transform: "translateY(-70px) scale(1.1)", opacity: 0 },
          ],
        });
        return;
      }

      if (kind === "snow") {
        spawnParticle(x, y, {
          content: "❄",
          size: randomBetween(11, 18),
          color: "#e0f2fe",
          duration: 1500,
          frames: [
            { transform: "translate(0, 0) rotate(0deg)", opacity: 0.95 },
            { transform: `translate(${randomBetween(-40, 40)}px, 90px) rotate(180deg)`, opacity: 0 },
          ],
        });
        return;
      }

      if (kind === "fairy") {
        spawnParticle(x, y, {
          content: Math.random() > 0.5 ? "✦" : "✧",
          size: randomBetween(12, 20),
          color: `hsl(${randomBetween(40, 320)} 95% 70%)`,
          duration: 760,
          frames: [
            { transform: "scale(.5) rotate(0deg)", opacity: 1 },
            {
              transform: `translate(${randomBetween(-16, 16)}px, ${randomBetween(-26, -8)}px) scale(1.2) rotate(90deg)`,
              opacity: 0,
            },
          ],
        });
        return;
      }

      if (kind === "emoji") {
        spawnParticle(x, y, {
          content: EMOJIS[Math.floor(Math.random() * EMOJIS.length)],
          size: randomBetween(16, 22),
          duration: 950,
          frames: [
            { transform: "translateY(0) scale(.8)", opacity: 1 },
            { transform: "translateY(-56px) scale(1.1)", opacity: 0 },
          ],
        });
      }
    },
    { passive: true },
  );
}

function startClickEffect(kind: string): void {
  window.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType !== "mouse") return;
      const x = event.clientX;
      const y = event.clientY;

      if (kind === "firework") {
        for (let index = 0; index < 16; index += 1) {
          const angle = (index / 16) * Math.PI * 2;
          const distance = randomBetween(26, 58);
          spawnParticle(x, y, {
            shape: "circle",
            size: randomBetween(4, 8),
            color: `hsl(${Math.random() * 360} 90% 65%)`,
            duration: 700,
            frames: [
              { transform: "translate(0, 0) scale(1)", opacity: 1 },
              {
                transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px) scale(.2)`,
                opacity: 0,
              },
            ],
          });
        }
        return;
      }

      if (kind === "granule") {
        for (let index = 0; index < 14; index += 1) {
          spawnParticle(x, y, {
            shape: "circle",
            size: randomBetween(3, 7),
            color: `hsl(${randomBetween(20, 60)} 95% 62%)`,
            duration: 800,
            frames: [
              { transform: "translate(0, 0)", opacity: 1 },
              {
                transform: `translate(${randomBetween(-46, 46)}px, ${randomBetween(-52, 46)}px) rotate(${randomBetween(-180, 180)}deg)`,
                opacity: 0,
              },
            ],
          });
        }
        return;
      }

      if (kind === "heart") {
        for (let index = 0; index < 8; index += 1) {
          spawnParticle(x, y, {
            content: "❤",
            size: randomBetween(12, 20),
            color: `hsl(${randomBetween(330, 360)} 90% 62%)`,
            duration: 1100,
            frames: [
              { transform: "translate(0, 0) scale(.8)", opacity: 1 },
              {
                transform: `translate(${randomBetween(-40, 40)}px, ${randomBetween(-90, -40)}px) scale(1.15) rotate(${randomBetween(-24, 24)}deg)`,
                opacity: 0,
              },
            ],
          });
        }
      }
    },
    { passive: true },
  );
}

export function initCursor(): void {
  const root = document.documentElement;
  const style = root.dataset.cursorStyle ?? "none";
  const set = CURSORS[style];
  if (set) {
    root.style.setProperty("--cursor-image", `url("${CURSOR_BASE}/${style}/${set.arrow}"), default`);
    root.style.setProperty("--cursor-hand", `url("${CURSOR_BASE}/${style}/${set.hand}"), pointer`);
    if (set.text) {
      root.style.setProperty("--cursor-text", `url("${CURSOR_BASE}/${style}/${set.text}"), text`);
    }
  }

  const move = root.dataset.cursorMove ?? "none";
  const click = root.dataset.cursorClick ?? "none";
  if (move === "none" && click === "none") return;

  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!finePointer || reducedMotion) return;

  if (move !== "none") startMoveEffect(move);
  if (click !== "none") startClickEffect(click);
}
