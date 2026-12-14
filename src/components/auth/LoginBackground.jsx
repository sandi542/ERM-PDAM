import React, { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';

/**
 * Latar belakang dinamis & interaktif untuk halaman Login.
 * 100% offline, ringan (HTML5 Canvas + CSS ambient orbs + subtle architectural grid),
 * otomatis menyesuaikan Light Mode (Warm Minimalist) & Dark Mode (Mist + Emerald).
 */
export default function LoginBackground() {
  const { isDark } = useTheme();
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationId = null;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const mouse = { x: null, y: null, radius: 190 };

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const handleMouseLeave = () => {
      mouse.x = null;
      mouse.y = null;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    // Node geometris berukuran lebih besar & jelas di Light maupun Dark Mode
    const nodeCount = Math.min(52, Math.max(28, Math.floor((width * height) / 24000)));
    const nodes = Array.from({ length: nodeCount }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.48,
      vy: (Math.random() - 0.5) * 0.48,
      r: Math.random() * 2.8 + 2.4,
      isAccent: idx % 3 === 0,
      phase: Math.random() * Math.PI * 2,
    }));

    const maxDist = 185;

    const drawFrame = (time) => {
      ctx.clearRect(0, 0, width, height);

      const lineBaseColor = isDark ? '52, 211, 153' : '24, 24, 27';
      const nodeNeutralColor = isDark ? '148, 168, 161' : '63, 63, 70';
      const nodeAccentColor = isDark ? '52, 211, 153' : '5, 150, 105';

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];

        if (!prefersReducedMotion) {
          n.x += n.vx;
          n.y += n.vy;

          if (n.x < -14) n.x = width + 14;
          if (n.x > width + 14) n.x = -14;
          if (n.y < -14) n.y = height + 14;
          if (n.y > height + 14) n.y = -14;

          // Interaksi lembut dengan posisi kursor
          if (mouse.x !== null && mouse.y !== null) {
            const dx = n.x - mouse.x;
            const dy = n.y - mouse.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0 && dist < mouse.radius) {
              const force = (mouse.radius - dist) / mouse.radius;
              n.x += (dx / dist) * force * 0.85;
              n.y += (dy / dist) * force * 0.85;
            }
          }
        }

        // Garis penghubung antar node yang berdekatan
        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dx = n.x - m.x;
          const dy = n.y - m.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * (isDark ? 0.28 : 0.22);
            ctx.beginPath();
            ctx.strokeStyle = `rgba(${lineBaseColor}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.25;
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }

        // Garis aksen emerald ke kursor
        if (mouse.x !== null && mouse.y !== null) {
          const distMouse = Math.hypot(n.x - mouse.x, n.y - mouse.y);
          if (distMouse < mouse.radius) {
            const alpha = (1 - distMouse / mouse.radius) * (isDark ? 0.4 : 0.36);
            ctx.beginPath();
            ctx.strokeStyle = `rgba(${nodeAccentColor}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.4;
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
          }
        }

        // Halo lembut pada node aksen emerald
        const pulse = n.isAccent ? Math.sin(time * 0.0022 + n.phase) * 0.3 + 0.75 : 0.7;
        if (n.isAccent) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r * 2.1, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${nodeAccentColor}, ${(pulse * (isDark ? 0.2 : 0.16)).toFixed(3)})`;
          ctx.fill();
        }

        // Gambar titik node utama
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.isAccent
          ? `rgba(${nodeAccentColor}, ${(pulse * (isDark ? 0.95 : 0.88)).toFixed(3)})`
          : `rgba(${nodeNeutralColor}, ${(isDark ? 0.62 : 0.56).toFixed(3)})`;
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        animationId = window.requestAnimationFrame(drawFrame);
      }
    };

    animationId = window.requestAnimationFrame(drawFrame);

    return () => {
      if (animationId) window.cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [isDark]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 overflow-hidden pointer-events-none select-none z-0"
    >
      {/* Layer 1: Architectural Grid dengan kontras jelas di Light & Dark Mode */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: isDark
            ? 'linear-gradient(to right, rgba(52, 211, 153, 0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(52, 211, 153, 0.09) 1px, transparent 1px)'
            : 'linear-gradient(to right, rgba(24, 24, 27, 0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(24, 24, 27, 0.09) 1px, transparent 1px)',
          backgroundSize: '52px 52px',
          maskImage: 'radial-gradient(ellipse 85% 85% at 50% 50%, #000 45%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 85% 85% at 50% 50%, #000 45%, transparent 100%)',
        }}
      />

      {/* Layer 2: Ambient Drifting Orbs (lebih besar & kontras di Light Mode) */}
      <div
        className="animate-orb-slow absolute -top-36 -left-24 w-[600px] h-[600px] rounded-full blur-[110px] opacity-60 dark:opacity-35"
        style={{
          background: isDark
            ? 'radial-gradient(circle, rgba(46, 139, 110, 0.85) 0%, rgba(10, 14, 13, 0) 70%)'
            : 'radial-gradient(circle, rgba(16, 185, 129, 0.42) 0%, rgba(245, 245, 243, 0) 70%)',
        }}
      />
      <div
        className="animate-orb-reverse absolute -bottom-40 -right-24 w-[640px] h-[640px] rounded-full blur-[120px] opacity-55 dark:opacity-35"
        style={{
          background: isDark
            ? 'radial-gradient(circle, rgba(52, 211, 153, 0.55) 0%, rgba(10, 14, 13, 0) 70%)'
            : 'radial-gradient(circle, rgba(113, 113, 122, 0.34) 0%, rgba(245, 245, 243, 0) 70%)',
        }}
      />

      {/* Layer 3: Interactive Node Network Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
