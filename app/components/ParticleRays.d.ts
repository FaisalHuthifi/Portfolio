import type { CSSProperties } from "react";

export interface ParticleRaysProps {
  color?: string;
  particleColor?: string;
  intensity?: number;
  spread?: number;
  length?: number;
  originX?: number;
  angle?: number;
  rayCount?: number;
  particleCount?: number;
  particleSize?: number;
  speed?: number;
  sparkle?: number;
  hoverRadius?: number;
  rippleStrength?: number;
  rippleSpeed?: number;
  intro?: boolean;
  introDuration?: number;
  lightMode?: boolean;
  className?: string;
  style?: CSSProperties;
}

export default function ParticleRays(props: ParticleRaysProps): JSX.Element;
