import React, { useEffect, useRef } from 'react';
import type { VehicleSpec } from '../types/game';
import { drawVehicleTopDown } from './vehicleRenderer';

interface VehicleMiniPreviewProps {
  car: VehicleSpec;
  className?: string;
}

export const VehicleMiniPreview: React.FC<VehicleMiniPreviewProps> = ({ car, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const w = (car.width || 46) * 0.66;
    const h = (car.height || 80) * 0.66;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    drawVehicleTopDown(ctx, {
      x: cx,
      y: cy,
      color: car.color,
      accentColor: car.accentColor,
      carId: car.id,
      width: w,
      height: h,
      isPlayer: true,
      showShadow: true,
      now: 1000,
    });
  }, [car]);

  return (
    <div
      className={`relative w-12 h-16 rounded-lg bg-slate-900/90 border border-slate-700/60 overflow-hidden flex items-center justify-center shrink-0 shadow-xs ${className}`}
      title={`${car.name} (${car.size})`}
    >
      <canvas ref={canvasRef} width={48} height={64} className="block w-full h-full" />
    </div>
  );
};
