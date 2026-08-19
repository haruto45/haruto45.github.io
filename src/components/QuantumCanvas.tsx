import React, { useRef, useEffect, useCallback } from 'react';
import { SurfaceCodeLattice } from '../core/surfaceCode';
import { sound } from '../audio/synth';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  maxLife: number;
  life: number;
}

interface QuantumCanvasProps {
  lattice: SurfaceCodeLattice;
  correctionMode: 'X' | 'Z';
  showDebugErrors: boolean;
  onCorrectionApplied: () => void;
  highlightLogicalLoop: boolean;
}

export const QuantumCanvas: React.FC<QuantumCanvasProps> = ({
  lattice,
  correctionMode,
  showDebugErrors,
  onCorrectionApplied,
  highlightLogicalLoop,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animationFrameRef = useRef<number | null>(null);

  // Spawn particle burst at (normX, normY)
  const spawnBurst = useCallback((normX: number, normY: number, color: string = '#f43f5e', count: number = 24) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const px = normX * canvas.width;
    const py = normY * canvas.height;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 4.0;
      particlesRef.current.push({
        x: px,
        y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: 2.0 + Math.random() * 3.5,
        alpha: 1.0,
        maxLife: 35 + Math.random() * 25,
        life: 0,
      });
    }
  }, []);

  // Handle interaction on a data qubit
  const handleQubitInteract = useCallback((qId: string) => {
    const q = lattice.dataQubits.get(qId);
    if (!q || q.isDefective) return;

    lattice.toggleCorrection(q.row, q.col, correctionMode);
    const { newlyResolved } = lattice.recalculateSyndromes();

    // Play note based on qubit position
    sound.playNote(q.row + q.col * 2);

    // If an anyon was annihilated, play chime and spawn burst
    if (newlyResolved.length > 0) {
      sound.playAnnihilation(newlyResolved.length);
      newlyResolved.forEach(stabId => {
        const stab = lattice.stabilizers.get(stabId);
        if (stab) {
          spawnBurst(stab.x, stab.y, stab.type === 'Z' ? '#10b981' : '#38bdf8', 30);
        }
      });
    }

    onCorrectionApplied();
  }, [lattice, correctionMode, onCorrectionApplied, spawnBurst]);

  // Mouse / Touch detection helper
  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { normX: 0, normY: 0 };
    const rect = canvas.getBoundingClientRect();
    let clientX = 0;
    let clientY = 0;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      normX: (clientX - rect.left) / rect.width,
      normY: (clientY - rect.top) / rect.height,
    };
  };

  const findNearestQubit = (normX: number, normY: number): string | null => {
    let nearestId: string | null = null;
    let minDist = 0.08; // Hit radius in normalized space

    lattice.dataQubits.forEach(q => {
      const dist = Math.hypot(q.x - normX, q.y - normY);
      if (dist < minDist) {
        minDist = dist;
        nearestId = q.id;
      }
    });
    return nearestId;
  };

  const [hoveredQubitId, setHoveredQubitId] = React.useState<string | null>(null);
  const lastTouchTimeRef = useRef<number>(0);

  // Click handler: single click flip (for PC mouse clicks)
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    // Ignore synthetic click event triggered by mobile browsers after touch
    if (Date.now() - lastTouchTimeRef.current < 500) {
      return;
    }

    const { normX, normY } = getCanvasCoords(e);
    const qId = findNearestQubit(normX, normY);
    if (qId) {
      handleQubitInteract(qId);
    }
  };

  // Touch handler for mobile/tablets: tap to flip
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    lastTouchTimeRef.current = Date.now();
    const { normX, normY } = getCanvasCoords(e);
    const qId = findNearestQubit(normX, normY);
    if (qId) {
      handleQubitInteract(qId);
    }
  };

  // Hover detection for smooth mouse pointer feedback
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { normX, normY } = getCanvasCoords(e);
    const qId = findNearestQubit(normX, normY);
    setHoveredQubitId(qId);
  };

  // Main Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let localPulse = 0;

    const render = () => {
      localPulse += 0.04;

      const width = canvas.width;
      const height = canvas.height;

      // 1. Clear background (deep quantum dark)
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, width, height);

      // 2. Draw subtle grid background lines
      ctx.strokeStyle = '#151f33';
      ctx.lineWidth = 1;
      const d = lattice.distance;
      for (let r = 0; r < d; r++) {
        const qStart = lattice.dataQubits.get(lattice.getQubitId(r, 0));
        const qEnd = lattice.dataQubits.get(lattice.getQubitId(r, d - 1));
        if (qStart && qEnd) {
          ctx.beginPath();
          ctx.moveTo(qStart.x * width, qStart.y * height);
          ctx.lineTo(qEnd.x * width, qEnd.y * height);
          ctx.stroke();
        }
      }
      for (let c = 0; c < d; c++) {
        const qStart = lattice.dataQubits.get(lattice.getQubitId(0, c));
        const qEnd = lattice.dataQubits.get(lattice.getQubitId(d - 1, c));
        if (qStart && qEnd) {
          ctx.beginPath();
          ctx.moveTo(qStart.x * width, qStart.y * height);
          ctx.lineTo(qEnd.x * width, qEnd.y * height);
          ctx.stroke();
        }
      }

      // 3. Draw Stabilizers (Plaquettes / Faces)
      lattice.stabilizers.forEach(stab => {
        const px = stab.x * width;
        const py = stab.y * height;

        // Base plaquette shading
        ctx.save();
        if (stab.type === 'Z') {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.08)'; // Smooth green for Z
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
        } else {
          ctx.fillStyle = 'rgba(59, 130, 246, 0.08)'; // Rough blue for X
          ctx.strokeStyle = 'rgba(59, 130, 246, 0.25)';
        }

        // Connect corner data qubits to form polygon
        if (stab.dataQubitIds.length >= 3) {
          ctx.beginPath();
          stab.dataQubitIds.forEach((qId, idx) => {
            const q = lattice.dataQubits.get(qId)!;
            const qx = q.x * width;
            const qy = q.y * height;
            if (idx === 0) ctx.moveTo(qx, qy);
            else ctx.lineTo(qx, qy);
          });
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Draw Center Icon / Type
        ctx.fillStyle = stab.type === 'Z' ? '#10b981' : '#38bdf8';
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = stab.isDefect ? 0.3 : 0.6;
        ctx.fillText(stab.type === 'Z' ? 'Sz' : 'Sx', px, py);
        ctx.globalAlpha = 1.0;

        // If Defect (Syndrome / Anyon Active): Draw pulsing glow orb
        if (stab.isDefect) {
          const pulseScale = 1.0 + Math.sin(localPulse * 2.5 + stab.row + stab.col) * 0.18;
          const radius = 18 * pulseScale;

          const glowColor = stab.type === 'Z' ? 'rgba(244, 63, 94, ' : 'rgba(236, 72, 153, '; // Neon Coral/Rose
          const radGrad = ctx.createRadialGradient(px, py, 2, px, py, radius * 1.8);
          radGrad.addColorStop(0, `${glowColor}1.0)`);
          radGrad.addColorStop(0.4, `${glowColor}0.6)`);
          radGrad.addColorStop(1, `${glowColor}0.0)`);

          ctx.fillStyle = radGrad;
          ctx.beginPath();
          ctx.arc(px, py, radius * 1.8, 0, Math.PI * 2);
          ctx.fill();

          // Core bright orb
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.fill();

          // Outer ring
          ctx.strokeStyle = '#fda4af';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, radius * 0.9, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      });

      // 4. Draw Corrections & Physical Error Chains
      lattice.dataQubits.forEach(q => {
        const qx = q.x * width;
        const qy = q.y * height;

        // Draw Player X Correction (Glowing Emerald/Cyan aura)
        if (q.correctionX) {
          ctx.save();
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 4;
          ctx.shadowColor = '#34d399';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(qx, qy, 14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Draw Player Z Correction (Glowing Blue aura)
        if (q.correctionZ) {
          ctx.save();
          ctx.strokeStyle = '#60a5fa';
          ctx.lineWidth = 4;
          ctx.shadowColor = '#60a5fa';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(qx, qy, 18, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Debug mode: Show hidden physical errors
        if (showDebugErrors && (q.errorX || q.errorZ)) {
          ctx.save();
          ctx.fillStyle = q.errorX ? 'rgba(239, 68, 68, 0.7)' : 'rgba(168, 85, 247, 0.7)';
          ctx.font = 'bold 10px monospace';
          ctx.fillText(`Err:${q.errorX ? 'X' : ''}${q.errorZ ? 'Z' : ''}`, qx, qy - 18);
          ctx.restore();
        }

        // Logical Error Highlight (Red warning ring)
        if (highlightLogicalLoop && (q.errorX !== q.correctionX || q.errorZ !== q.correctionZ)) {
          ctx.save();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 3;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(qx, qy, 22, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      });

      // 5. Draw Data Qubit Nodes
      lattice.dataQubits.forEach(q => {
        const qx = q.x * width;
        const qy = q.y * height;

        ctx.save();
        if (q.isDefective) {
          // Defective black hole
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(qx, qy, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ef4444';
          ctx.font = 'bold 10px sans-serif';
          ctx.fillText('✕', qx, qy + 1);
        } else {
          // Standard Data Qubit
          const hasCorrection = q.correctionX || q.correctionZ;
          ctx.fillStyle = hasCorrection ? '#e2e8f0' : '#475569';
          ctx.beginPath();
          ctx.arc(qx, qy, 7, 0, Math.PI * 2);
          ctx.fill();

          // Border ring
          ctx.strokeStyle = hasCorrection ? '#38bdf8' : '#334155';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Subtle Hover Target Ring
          if (hoveredQubitId === q.id) {
            ctx.strokeStyle = correctionMode === 'X' ? '#34d399' : '#38bdf8';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(qx, qy, 13, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.restore();
      });

      // 6. Update and render particle bursts
      const remainingParticles: Particle[] = [];
      particlesRef.current.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life++;
        p.alpha = Math.max(0, 1.0 - p.life / p.maxLife);

        if (p.life < p.maxLife) {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - p.life / p.maxLife), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          remainingParticles.push(p);
        }
      });
      particlesRef.current = remainingParticles;

      animationFrameRef.current = requestAnimationFrame(render);
    };

    animationFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [lattice, showDebugErrors, highlightLogicalLoop, hoveredQubitId, correctionMode]);

  return (
    <div className="relative w-full aspect-square max-w-[560px] mx-auto select-none touch-none bg-quantum-panel rounded-2xl p-3 border border-quantum-border shadow-2xl overflow-hidden">
      <canvas
        ref={canvasRef}
        width={560}
        height={560}
        className={`w-full h-full rounded-xl ${hoveredQubitId ? 'cursor-pointer' : 'cursor-default'}`}
        onClick={handleCanvasClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredQubitId(null)}
        onTouchStart={handleTouchStart}
      />
    </div>
  );
};
