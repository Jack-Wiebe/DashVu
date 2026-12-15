"use client";

import { useEffect, useMemo, type CSSProperties } from "react";
import { confettiParticles, type WinBanner } from "@dashvu/core";

import { cn } from "@/lib/utils";

interface GameCelebrationProps {
  banner: WinBanner;
  streak?: number;
  seed: string;
  reducedMotion: boolean;
  onDone: () => void;
}

const PARTICLE_COUNT = 28;
const BIG_PARTICLE_COUNT = 56;
const DISPLAY_MS = 1900;
const BIG_DISPLAY_MS = 2300;

const GameCelebration = ({ banner, streak, seed, reducedMotion, onDone }: GameCelebrationProps) => {
  useEffect(() => {
    const timer = window.setTimeout(onDone, banner.big ? BIG_DISPLAY_MS : DISPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [banner.big, onDone]);

  const particles = useMemo(
    () =>
      reducedMotion
        ? []
        : confettiParticles(seed, banner.big ? BIG_PARTICLE_COUNT : PARTICLE_COUNT),
    [banner.big, reducedMotion, seed]
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden [container-type:size]">
      {!reducedMotion ? (
        <>
          <div className="dv-celebrate-glow absolute left-1/2 top-1/2 h-[130cqmin] w-[130cqmin] rounded-full" />
          <div className="dv-celebrate-shine absolute inset-y-0 left-0 w-[45%] bg-gradient-to-r from-transparent via-white/35 to-transparent" />
          {particles.map((particle, index) => (
            <span
              key={index}
              className="dv-confetti absolute"
              style={
                {
                  left: `${particle.x}%`,
                  top: `${particle.y}%`,
                  width: `${particle.size}px`,
                  height: `${particle.stretched ? particle.size * 2 : particle.size}px`,
                  background: particle.color,
                  borderRadius: particle.round ? "9999px" : "1px",
                  animationDelay: `${particle.delayMs}ms`,
                  animationDuration: `${particle.durMs}ms`,
                  "--dx": `${particle.dx}cqw`,
                  "--dy": `${particle.dy}cqh`,
                  "--rot": `${particle.rot}deg`,
                } as CSSProperties
              }
            />
          ))}
        </>
      ) : null}

      <div
        role="status"
        aria-live="polite"
        className="absolute inset-0 flex flex-col items-center justify-center gap-1"
      >
        <span
          className={cn(
            "dv-celebrate-banner text-center font-extrabold uppercase tracking-tight drop-shadow-sm",
            banner.big
              ? "text-[length:min(9cqw,8cqh)] text-amber-400"
              : "text-[length:min(7cqw,6.5cqh)] text-emerald-500"
          )}
        >
          {banner.label}
        </span>
        {streak !== undefined && streak > 0 ? (
          <span className="dv-celebrate-streak rounded-full bg-background/85 px-2 py-0.5 text-[length:min(3.6cqw,3cqh)] font-semibold text-foreground shadow-sm">
            🔥 {streak}-day streak
          </span>
        ) : null}
      </div>
    </div>
  );
};

export default GameCelebration;
