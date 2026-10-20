'use client';

import React, { useRef, useState, useEffect } from 'react';
import gsap from 'gsap';

// ============================================================
// 1. SPOTLIGHT CARD (Interactive Cursor/Touch Radial Glow)
// ============================================================
export interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  spotlightColor?: string;
  spotlightRadius?: number;
  borderRadius?: string;
  borderColor?: string;
  background?: string;
  onClick?: () => void;
  id?: string;
}

export function SpotlightCard({
  children,
  className = '',
  style = {},
  spotlightColor = 'rgba(201, 154, 39, 0.12)',
  spotlightRadius = 360,
  borderRadius = 'var(--radius-xl, 24px)',
  borderColor = 'var(--border-default, #DED8CE)',
  background = 'var(--bg-surface, #FFFFFF)',
  onClick,
  id,
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!cardRef.current || e.touches.length === 0) return;
    const rect = cardRef.current.getBoundingClientRect();
    const touch = e.touches[0];
    setPosition({ x: touch.clientX - rect.left, y: touch.clientY - rect.top });
  };

  return (
    <div
      ref={cardRef}
      id={id}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onTouchMove={handleTouchMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      onTouchStart={() => setOpacity(1)}
      onTouchEnd={() => setOpacity(0)}
      className={`spotlight-card ${className}`}
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius,
        border: `1px solid ${borderColor}`,
        backgroundColor: background,
        transition: 'border-color 220ms ease, box-shadow 220ms ease',
        ...style,
      }}
    >
      {/* Dynamic Cursor Spotlight Overlay */}
      <div
        className="spotlight-overlay"
        aria-hidden="true"
        style={{
          pointerEvents: 'none',
          position: 'absolute',
          inset: -1,
          borderRadius: 'inherit',
          opacity,
          transition: 'opacity 300ms cubic-bezier(0.16, 1, 0.3, 1)',
          background: `radial-gradient(${spotlightRadius}px circle at ${position.x}px ${position.y}px, ${spotlightColor}, transparent 70%)`,
          zIndex: 1,
        }}
      />
      <div style={{ position: 'relative', zIndex: 2, height: '100%' }}>{children}</div>
    </div>
  );
}

// ============================================================
// 2. SHIMMER BADGE (Continuous Metallic Highlight Ribbon)
// ============================================================
export interface ShimmerBadgeProps {
  label: string;
  icon?: React.ReactNode;
  variant?: 'gold' | 'green' | 'amber' | 'chocolate' | 'blue';
  className?: string;
  size?: 'sm' | 'md';
}

export function ShimmerBadge({
  label,
  icon,
  variant = 'gold',
  className = '',
  size = 'md',
}: ShimmerBadgeProps) {
  const variantStyles = {
    gold: {
      bg: '#2A1C16',
      border: 'rgba(201, 154, 39, 0.4)',
      text: '#FAF8F2',
      shimmer: 'rgba(226, 198, 117, 0.45)',
      dot: '#C99A27',
    },
    green: {
      bg: '#0F3E22',
      border: 'rgba(31, 107, 56, 0.5)',
      text: '#FAF8F2',
      shimmer: 'rgba(74, 222, 128, 0.4)',
      dot: '#22C55E',
    },
    amber: {
      bg: '#451A03',
      border: 'rgba(180, 83, 9, 0.45)',
      text: '#FEF3C7',
      shimmer: 'rgba(251, 191, 36, 0.4)',
      dot: '#F59E0B',
    },
    chocolate: {
      bg: '#3B2921',
      border: 'rgba(210, 200, 186, 0.3)',
      text: '#FAF8F2',
      shimmer: 'rgba(255, 255, 255, 0.3)',
      dot: '#E2C675',
    },
    blue: {
      bg: '#1E293B',
      border: 'rgba(59, 130, 246, 0.4)',
      text: '#EFF6FF',
      shimmer: 'rgba(96, 165, 250, 0.4)',
      dot: '#3B82F6',
    },
  }[variant];

  const isSmall = size === 'sm';

  return (
    <span
      className={`shimmer-badge ${className}`}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        gap: isSmall ? 5 : 7,
        overflow: 'hidden',
        borderRadius: 9999,
        padding: isSmall ? '3px 9px' : '5px 12px',
        fontSize: isSmall ? '11px' : '12px',
        fontWeight: 700,
        letterSpacing: '0.02em',
        backgroundColor: variantStyles.bg,
        border: `1px solid ${variantStyles.border}`,
        color: variantStyles.text,
        boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
        userSelect: 'none',
      }}
    >
      {/* Traveling Shimmer Lightbeam */}
      <span
        className="shimmer-traveler"
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: `linear-gradient(90deg, transparent 0%, ${variantStyles.shimmer} 50%, transparent 100%)`,
          transform: 'translateX(-100%)',
          animation: 'shimmer 2.8s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        }}
      />
      <span
        style={{
          width: isSmall ? 6 : 7,
          height: isSmall ? 6 : 7,
          borderRadius: '50%',
          backgroundColor: variantStyles.dot,
          boxShadow: `0 0 0 2px ${variantStyles.shimmer}`,
          flexShrink: 0,
        }}
      />
      {icon && <span style={{ display: 'inline-flex', alignItems: 'center' }}>{icon}</span>}
      <span style={{ position: 'relative', zIndex: 2 }}>{label}</span>
    </span>
  );
}

// ============================================================
// 3. GRADIENT TEXT (Editorial Hero Typography Highlight)
// ============================================================
export interface GradientTextProps {
  children: React.ReactNode;
  from?: string;
  via?: string;
  to?: string;
  className?: string;
  style?: React.CSSProperties;
}

export function GradientText({
  children,
  from = '#2A1C16',
  via = '#C99A27',
  to = '#432D22',
  className = '',
  style = {},
}: GradientTextProps) {
  return (
    <span
      className={`gradient-text-anim ${className}`}
      style={{
        background: `linear-gradient(135deg, ${from} 0%, ${via} 50%, ${to} 100%)`,
        backgroundSize: '200% auto',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        animation: 'gradientShift 6s ease infinite',
        display: 'inline-block',
        ...style,
      }}
    >
      {children}
    </span>
  );
}

// ============================================================
// 4. ROLLING NUMBER (Dynamic Smooth Counting Animation)
// ============================================================
export interface RollingNumberProps {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  formatter?: (val: number) => string;
  className?: string;
  style?: React.CSSProperties;
}

export function RollingNumber({
  value,
  duration = 1200,
  prefix = '',
  suffix = '',
  decimals = 0,
  formatter,
  className = '',
  style = {},
}: RollingNumberProps) {
  const [current, setCurrent] = useState(0);
  const targetRef = useRef(value);

  useEffect(() => {
    targetRef.current = value;
    let startTimestamp: number | null = null;
    let rafId: number;
    const startVal = 0;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      // Ease out expo
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const val = startVal + (value - startVal) * easeProgress;
      setCurrent(val);

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setCurrent(value);
      }
    };

    rafId = requestAnimationFrame(step);

    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  const displayVal = formatter
    ? formatter(current)
    : decimals > 0
    ? current.toFixed(decimals)
    : Math.floor(current).toLocaleString();

  return (
    <span
      className={`rolling-number ${className}`}
      style={{
        fontVariantNumeric: 'tabular-nums',
        fontFamily: 'var(--font-mono, monospace)',
        ...style,
      }}
    >
      {prefix}
      {displayVal}
      {suffix}
    </span>
  );
}

// ============================================================
// 5. MAGNETIC BUTTON (GSAP Spring Physics Attraction)
// ============================================================
export interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}

export function MagneticButton({
  children,
  strength = 0.28,
  className = '',
  style = {},
  ...props
}: MagneticButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!btnRef.current) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const { clientX, clientY, currentTarget } = e;
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    const x = (clientX - (left + width / 2)) * strength;
    const y = (clientY - (top + height / 2)) * strength;

    gsap.to(btnRef.current, {
      x,
      y,
      duration: 0.3,
      ease: 'power2.out',
    });
  };

  const handleMouseLeave = () => {
    if (!btnRef.current) return;
    gsap.to(btnRef.current, {
      x: 0,
      y: 0,
      duration: 0.65,
      ease: 'elastic.out(1, 0.4)',
    });
  };

  return (
    <button
      ref={btnRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`magnetic-button ${className}`}
      style={{
        cursor: 'pointer',
        willChange: 'transform',
        transform: 'translate3d(0, 0, 0)',
        ...style,
      }}
      {...props}
    >
      {children}
    </button>
  );
}

// ============================================================
// 6. STAGGER REVEAL (GSAP Clean Scoped Entrances)
// ============================================================
export interface StaggerRevealProps {
  children: React.ReactNode;
  selector?: string;
  stagger?: number;
  duration?: number;
  delay?: number;
  yOffset?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function StaggerReveal({
  children,
  selector = '.stagger-item',
  stagger = 0.08,
  duration = 0.65,
  delay = 0.1,
  yOffset = 20,
  className = '',
  style = {},
}: StaggerRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !containerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(selector, {
        opacity: 0,
        y: yOffset,
        stagger,
        duration,
        delay,
        ease: 'power3.out',
        clearProps: 'transform',
      });
    }, containerRef);

    return () => ctx.revert();
  }, [selector, stagger, duration, delay, yOffset]);

  return (
    <div ref={containerRef} className={className} style={style}>
      {children}
    </div>
  );
}
