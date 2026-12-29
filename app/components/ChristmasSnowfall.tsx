"use client";

import { useEffect, useRef } from "react";

type ParticleKind = "snow" | "crystal" | "sparkle";

interface Particle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  opacity: number;
  twinkleSpeed: number;
  rotation: number;
  rotationSpeed: number;
  kind: ParticleKind;
  color: string;
}

const GLAM_COLORS = [
  "255, 255, 255", // Pure snow white
  "255, 240, 245", // Soft blush snow
  "201, 169, 97",  // Champagne gold (#C9A961)
  "240, 112, 152", // Richse rose pink (#F07098)
];

function drawCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = `rgba(${color}, ${alpha})`;
  ctx.lineWidth = Math.max(0.8, radius * 0.18);
  ctx.lineCap = "round";

  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.stroke();

    // Small crystal branches
    const branchPos = -radius * 0.58;
    const branchLen = radius * 0.32;
    ctx.beginPath();
    ctx.moveTo(0, branchPos);
    ctx.lineTo(-branchLen * 0.65, branchPos - branchLen * 0.65);
    ctx.moveTo(0, branchPos);
    ctx.lineTo(branchLen * 0.65, branchPos - branchLen * 0.65);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = `rgba(${color}, ${alpha})`;

  // 4-point glam diamond star
  ctx.beginPath();
  const outer = radius * 1.45;
  const inner = radius * 0.32;
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export default function ChristmasSnowfall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const getParticleCount = () => {
      if (width < 640) return 38;
      if (width < 1024) return 58;
      return 82;
    };

    const createParticle = (startFromTop = false): Particle => {
      const roll = Math.random();
      let kind: ParticleKind = "snow";
      if (roll > 0.84) kind = "sparkle";
      else if (roll > 0.65) kind = "crystal";

      const color =
        kind === "sparkle"
          ? Math.random() > 0.35
            ? GLAM_COLORS[2] // Champagne gold
            : GLAM_COLORS[3] // Rose pink
          : kind === "crystal"
          ? Math.random() > 0.25
            ? GLAM_COLORS[0]
            : GLAM_COLORS[1]
          : Math.random() > 0.2
          ? GLAM_COLORS[0]
          : GLAM_COLORS[1];

      const radius =
        kind === "crystal"
          ? 4.2 + Math.random() * 4.5
          : kind === "sparkle"
          ? 2.2 + Math.random() * 2.8
          : 1.6 + Math.random() * 3.4;

      return {
        x: Math.random() * width,
        y: startFromTop ? -12 - Math.random() * 40 : Math.random() * height,
        radius,
        speedY: 0.45 + Math.random() * 1.05,
        speedX: (Math.random() - 0.5) * 0.25,
        swayAmp: 0.3 + Math.random() * 0.65,
        swayFreq: 0.008 + Math.random() * 0.015,
        phase: Math.random() * Math.PI * 2,
        opacity:
          kind === "sparkle"
            ? 0.45 + Math.random() * 0.45
            : 0.35 + Math.random() * 0.5,
        twinkleSpeed: 0.02 + Math.random() * 0.04,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.015,
        kind,
        color,
      };
    };

    const particles: Particle[] = Array.from({ length: getParticleCount() }, () =>
      createParticle(false)
    );

    let tick = 0;

    const render = () => {
      if (document.hidden) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      tick += 1;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        p.y += p.speedY;
        p.x += p.speedX + Math.sin(tick * p.swayFreq + p.phase) * p.swayAmp;
        p.rotation += p.rotationSpeed;

        if (p.y > height + 16) {
          particles[i] = createParticle(true);
          continue;
        }
        if (p.x > width + 16) p.x = -16;
        else if (p.x < -16) p.x = width + 16;

        const twinkle =
          p.kind === "sparkle"
            ? 0.45 + 0.55 * Math.abs(Math.sin(tick * p.twinkleSpeed + p.phase))
            : 0.8 + 0.2 * Math.sin(tick * p.twinkleSpeed + p.phase);
        const alpha = Math.max(0.1, Math.min(1, p.opacity * twinkle));

        if (p.kind === "crystal") {
          drawCrystal(ctx, p.x, p.y, p.radius, p.rotation, p.color, alpha);
        } else if (p.kind === "sparkle") {
          drawSparkle(ctx, p.x, p.y, p.radius, p.rotation, p.color, alpha);
        } else {
          // Soft glowing snow orb
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 2);
          grad.addColorStop(0, `rgba(${p.color}, ${alpha})`);
          grad.addColorStop(0.55, `rgba(${p.color}, ${alpha * 0.55})`);
          grad.addColorStop(1, `rgba(${p.color}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[45]"
    />
  );
}
