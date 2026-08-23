/**
 * DUOPLAY MINI GOLF — HIGH-FIDELITY CANVAS RENDERER & VISUAL ASSETS
 * Phase 74: Cross-Platform Physics + Precision Gameplay
 */

import { GOLF_BALANCE } from './miniGolfBalance';
import { getMovingObstaclePosition } from './miniGolfPhysics';
import type {
  GolfHole,
  GolfPlayer,
  GolfTrajectoryPoint,
  MovingObstacle,
  ObstacleBox,
  Vector2D,
} from './miniGolfTypes';

export interface VisualParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  type: 'dust' | 'splash' | 'spark' | 'boost' | 'confetti';
}

export class MiniGolfRenderer {
  private particles: VisualParticle[] = [];

  public addImpactSparks(pos: Vector2D, count: number = 8) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 3.5;
      this.particles.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        maxLife: 20 + Math.random() * 15,
        color: Math.random() > 0.5 ? '#fef08a' : '#ffffff',
        size: 2 + Math.random() * 2.5,
        type: 'spark',
      });
    }
  }

  public addGrassDust(pos: Vector2D, count: number = 6) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 2;
      this.particles.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        maxLife: 18 + Math.random() * 12,
        color: Math.random() > 0.5 ? '#86efac' : '#4ade80',
        size: 2.5 + Math.random() * 2,
        type: 'dust',
      });
    }
  }

  public addWaterSplash(pos: Vector2D, count: number = 16) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 4;
      this.particles.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        life: 1.0,
        maxLife: 30 + Math.random() * 15,
        color: Math.random() > 0.4 ? '#38bdf8' : '#e0f2fe',
        size: 3 + Math.random() * 3,
        type: 'splash',
      });
    }
  }

  public addBoostTrail(pos: Vector2D, angle: number) {
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x: pos.x + (Math.random() - 0.5) * 8,
        y: pos.y + (Math.random() - 0.5) * 8,
        vx: -Math.cos(angle) * (2 + Math.random() * 3),
        vy: -Math.sin(angle) * (2 + Math.random() * 3),
        life: 1.0,
        maxLife: 15 + Math.random() * 10,
        color: '#38bdf8',
        size: 2.5 + Math.random() * 2,
        type: 'boost',
      });
    }
  }

  public addHoleConfetti(pos: Vector2D, count: number = 36) {
    const colors = ['#f43f5e', '#ec4899', '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#fbbf24'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 6;
      this.particles.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        life: 1.0,
        maxLife: 45 + Math.random() * 25,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 3.5 + Math.random() * 3.5,
        type: 'confetti',
      });
    }
  }

  public updateParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.94;
      p.vy *= 0.94;
      if (p.type === 'splash' || p.type === 'confetti') {
        p.vy += 0.12; // Gravity
      }
      p.life -= 1 / p.maxLife;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    hole: GolfHole,
    players: Record<string, GolfPlayer>,
    activePlayerId: string,
    aimAngle: number,
    aimPower: number,
    isAiming: boolean,
    trajectoryPreview: GolfTrajectoryPoint[] = [],
    timestamp: number = Date.now()
  ) {
    const W = GOLF_BALANCE.COURSE_WIDTH;
    const H = GOLF_BALANCE.COURSE_HEIGHT;

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // ─── 1. Background Rough Grass ─────────────────────────────────────
    const roughGrad = ctx.createLinearGradient(0, 0, W, H);
    roughGrad.addColorStop(0, '#14532d');
    roughGrad.addColorStop(1, '#052e16');
    ctx.fillStyle = roughGrad;
    ctx.fillRect(0, 0, W, H);

    // ─── 2. Fairway Green with Checkered Lawn Pattern ─────────────────
    ctx.save();
    // Inner fairway area
    ctx.fillStyle = '#15803d';
    ctx.fillRect(50, 60, W - 100, H - 120);

    // Subtle lawn stripes
    const stripeWidth = 40;
    for (let x = 50; x < W - 50; x += stripeWidth * 2) {
      ctx.fillStyle = 'rgba(22, 163, 74, 0.35)';
      ctx.fillRect(x, 60, stripeWidth, H - 120);
    }
    ctx.restore();

    // ─── 3. Hazards (Water & Sand) ────────────────────────────────────
    hole.hazards.forEach((hazard) => {
      ctx.save();
      if (hazard.type === 'water') {
        // Water pool with shimmering gradient
        const waterGrad = ctx.createLinearGradient(
          hazard.x,
          hazard.y,
          hazard.x + hazard.width,
          hazard.y + hazard.height
        );
        waterGrad.addColorStop(0, '#0284c7');
        waterGrad.addColorStop(0.5, '#0ea5e9');
        waterGrad.addColorStop(1, '#0369a1');

        ctx.fillStyle = waterGrad;
        ctx.beginPath();
        ctx.roundRect(hazard.x, hazard.y, hazard.width, hazard.height, 12);
        ctx.fill();

        // Water border
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Animated wave ripples
        const waveOffset = (timestamp % 2000) / 2000;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = 1.5;
        for (let wy = hazard.y + 15; wy < hazard.y + hazard.height - 10; wy += 25) {
          ctx.beginPath();
          const waveX = hazard.x + 15 + Math.sin(wy + waveOffset * Math.PI * 2) * 10;
          ctx.moveTo(waveX, wy);
          ctx.lineTo(waveX + hazard.width - 30, wy);
          ctx.stroke();
        }

        // Water Icon Badge
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🌊 WATER (+1)', hazard.x + hazard.width / 2, hazard.y + hazard.height / 2 + 4);
      } else if (hazard.type === 'sand') {
        // Sand Bunker
        const sandGrad = ctx.createLinearGradient(
          hazard.x,
          hazard.y,
          hazard.x + hazard.width,
          hazard.y + hazard.height
        );
        sandGrad.addColorStop(0, '#fde047');
        sandGrad.addColorStop(1, '#eab308');

        ctx.fillStyle = sandGrad;
        ctx.beginPath();
        ctx.roundRect(hazard.x, hazard.y, hazard.width, hazard.height, 14);
        ctx.fill();

        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Stippled sand grains
        ctx.fillStyle = 'rgba(161, 98, 7, 0.3)';
        for (let sx = hazard.x + 8; sx < hazard.x + hazard.width - 8; sx += 12) {
          for (let sy = hazard.y + 8; sy < hazard.y + hazard.height - 8; sy += 12) {
            ctx.fillRect(sx + ((sy % 8) ? 3 : 0), sy, 2, 2);
          }
        }

        // Bunker label
        ctx.fillStyle = 'rgba(113, 63, 18, 0.8)';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SAND', hazard.x + hazard.width / 2, hazard.y + hazard.height / 2 + 3);
      }
      ctx.restore();
    });

    // ─── 4. Boost Strips ──────────────────────────────────────────────
    hole.boostStrips.forEach((boost) => {
      ctx.save();
      const boostGrad = ctx.createLinearGradient(
        boost.x,
        boost.y,
        boost.x + boost.width,
        boost.y + boost.height
      );
      boostGrad.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
      boostGrad.addColorStop(1, 'rgba(14, 165, 233, 0.95)');

      ctx.fillStyle = boostGrad;
      ctx.beginPath();
      ctx.roundRect(boost.x, boost.y, boost.width, boost.height, 8);
      ctx.fill();

      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Chevrons indicating boost direction
      const cx = boost.x + boost.width / 2;
      const cy = boost.y + boost.height / 2;
      ctx.translate(cx, cy);
      ctx.rotate(boost.directionAngle);

      const animOffset = (timestamp % 1000) / 1000 * 20;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let offset = -20; offset <= 20; offset += 18) {
        const arrowX = offset + (animOffset % 18) - 9;
        ctx.beginPath();
        ctx.moveTo(arrowX - 8, -10);
        ctx.lineTo(arrowX + 4, 0);
        ctx.lineTo(arrowX - 8, 10);
        ctx.stroke();
      }

      ctx.restore();
    });

    // ─── 5. Tee & Start Pad ───────────────────────────────────────────
    ctx.save();
    const tee = hole.teePosition;
    // Outer white ring
    ctx.beginPath();
    ctx.arc(tee.x, tee.y, 16, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Tee marker
    ctx.beginPath();
    ctx.arc(tee.x, tee.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TEE', tee.x, tee.y - 20);
    ctx.restore();

    // ─── 6. Cup / Hole & Animated Pin Flag ────────────────────────────
    ctx.save();
    const cup = hole.cupPosition;
    const cupRadius = hole.cupRadius ?? GOLF_BALANCE.HOLE_RADIUS;

    // Suction aura circle
    ctx.beginPath();
    ctx.arc(cup.x, cup.y, GOLF_BALANCE.HOLE_SUCTION_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.18)';
    ctx.fill();

    // Metallic Cup Rim
    ctx.beginPath();
    ctx.arc(cup.x, cup.y, cupRadius + 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fill();

    // Dark Cup Core
    ctx.beginPath();
    ctx.arc(cup.x, cup.y, cupRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Flag Pin Pole
    const flagHeight = 44;
    ctx.beginPath();
    ctx.moveTo(cup.x, cup.y);
    ctx.lineTo(cup.x, cup.y - flagHeight);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Flag Finial Gold Ball
    ctx.beginPath();
    ctx.arc(cup.x, cup.y - flagHeight, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fbbf24';
    ctx.fill();

    // Waving Red Flag Cloth
    const wave = Math.sin(timestamp / 240) * 3.5;
    ctx.beginPath();
    ctx.moveTo(cup.x, cup.y - flagHeight);
    ctx.quadraticCurveTo(cup.x + 12, cup.y - flagHeight + 5 + wave, cup.x + 24, cup.y - flagHeight + 8);
    ctx.lineTo(cup.x + 22, cup.y - flagHeight + 20);
    ctx.quadraticCurveTo(cup.x + 10, cup.y - flagHeight + 16 + wave, cup.x, cup.y - flagHeight + 14);
    ctx.closePath();
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Hole Number on Flag
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${hole.number}`, cup.x + 10, cup.y - flagHeight + 14);
    ctx.restore();

    // ─── 7. Static Obstacles ──────────────────────────────────────────
    hole.obstacles.forEach((obs) => {
      this.renderObstacleBox(ctx, obs);
    });

    // ─── 8. Moving Obstacles ──────────────────────────────────────────
    hole.movingObstacles.forEach((movingObs) => {
      const pos = getMovingObstaclePosition(movingObs, timestamp);
      this.renderMovingObstacle(ctx, movingObs, pos);
    });

    // ─── 9. Course Perimeter Walls ───────────────────────────────────
    ctx.save();
    hole.walls.forEach((wall) => {
      // Wood/cushion wall shadow
      ctx.beginPath();
      ctx.moveTo(wall.x1, wall.y1 + 4);
      ctx.lineTo(wall.x2, wall.y2 + 4);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Wall wood beam
      ctx.beginPath();
      ctx.moveTo(wall.x1, wall.y1);
      ctx.lineTo(wall.x2, wall.y2);
      ctx.strokeStyle = '#78350f'; // Dark amber wood
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Top highlight bevel
      ctx.beginPath();
      ctx.moveTo(wall.x1, wall.y1 - 1.5);
      ctx.lineTo(wall.x2, wall.y2 - 1.5);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    });
    ctx.restore();

    // ─── 10. Aiming Guide & Trajectory Preview ─────────────────────────
    const activePlayer = players[activePlayerId];
    if (activePlayer && !activePlayer.finishedHole && !activePlayer.isMoving && isAiming) {
      this.renderAimingGuide(ctx, activePlayer.ballPosition, aimAngle, aimPower, trajectoryPreview);
    }

    // ─── 11. Other Players' Balls ─────────────────────────────────────
    Object.values(players).forEach((p) => {
      if (p.playerId !== activePlayerId) {
        this.renderBall(ctx, p, false);
      }
    });

    // ─── 12. Active Player Ball (Drawn on top) ────────────────────────
    if (activePlayer) {
      this.renderBall(ctx, activePlayer, true);
    }

    // ─── 13. Particles System ─────────────────────────────────────────
    this.renderParticles(ctx);

    ctx.restore();
  }

  private renderObstacleBox(ctx: CanvasRenderingContext2D, obs: ObstacleBox) {
    ctx.save();
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(obs.x + 3, obs.y + 3, obs.width, obs.height);

    if (obs.isBumper) {
      // Pinball bumper style
      const bumpGrad = ctx.createRadialGradient(
        obs.x + obs.width / 2,
        obs.y + obs.height / 2,
        2,
        obs.x + obs.width / 2,
        obs.y + obs.height / 2,
        obs.width / 2
      );
      bumpGrad.addColorStop(0, '#fde047');
      bumpGrad.addColorStop(0.7, '#eab308');
      bumpGrad.addColorStop(1, '#a16207');

      ctx.fillStyle = bumpGrad;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 8);
      ctx.fill();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else {
      // Polished brick/stone obstacle
      const stoneGrad = ctx.createLinearGradient(obs.x, obs.y, obs.x + obs.width, obs.y + obs.height);
      stoneGrad.addColorStop(0, '#475569');
      stoneGrad.addColorStop(1, '#1e293b');

      ctx.fillStyle = stoneGrad;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 6);
      ctx.fill();

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderMovingObstacle(
    ctx: CanvasRenderingContext2D,
    obs: MovingObstacle,
    pos: { x: number; y: number; width: number; height: number }
  ) {
    ctx.save();
    // Moving barrier shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fillRect(pos.x + 3, pos.y + 3, pos.width, pos.height);

    // Hazard striped mechanical gate
    const gateGrad = ctx.createLinearGradient(pos.x, pos.y, pos.x + pos.width, pos.y + pos.height);
    gateGrad.addColorStop(0, '#f59e0b');
    gateGrad.addColorStop(1, '#d97706');

    ctx.fillStyle = gateGrad;
    ctx.beginPath();
    ctx.roundRect(pos.x, pos.y, pos.width, pos.height, 6);
    ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Diagonal hazard stripes
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let sy = pos.y - 10; sy < pos.y + pos.height + 10; sy += 14) {
      ctx.moveTo(pos.x, sy);
      ctx.lineTo(pos.x + pos.width, sy + pos.width);
    }
    ctx.clip();
    ctx.stroke();

    ctx.restore();
  }

  private renderAimingGuide(
    ctx: CanvasRenderingContext2D,
    ballPos: Vector2D,
    angle: number,
    power: number,
    trajectoryPreview: GolfTrajectoryPoint[]
  ) {
    ctx.save();

    // 1. Dotted Trajectory Line
    if (trajectoryPreview.length > 1) {
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.moveTo(trajectoryPreview[0].x, trajectoryPreview[0].y);
      for (let i = 1; i < trajectoryPreview.length; i++) {
        ctx.lineTo(trajectoryPreview[i].x, trajectoryPreview[i].y);
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 2. Aim Ray Arrow (Length proportional to power)
    const arrowLength = 35 + (power / 100) * 80;
    const endX = ballPos.x + Math.cos(angle) * arrowLength;
    const endY = ballPos.y + Math.sin(angle) * arrowLength;

    // Power gradient arrow (Green -> Yellow -> Red)
    const arrowGrad = ctx.createLinearGradient(ballPos.x, ballPos.y, endX, endY);
    if (power < 50) {
      arrowGrad.addColorStop(0, '#4ade80');
      arrowGrad.addColorStop(1, '#facc15');
    } else {
      arrowGrad.addColorStop(0, '#facc15');
      arrowGrad.addColorStop(1, '#f43f5e');
    }

    ctx.beginPath();
    ctx.moveTo(ballPos.x, ballPos.y);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = arrowGrad;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Arrowhead
    const headLength = 12;
    const headAngle = Math.PI / 6;
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(
      endX - headLength * Math.cos(angle - headAngle),
      endY - headLength * Math.sin(angle - headAngle)
    );
    ctx.moveTo(endX, endY);
    ctx.lineTo(
      endX - headLength * Math.cos(angle + headAngle),
      endY - headLength * Math.sin(angle + headAngle)
    );
    ctx.strokeStyle = arrowGrad;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Aim Ring around ball
    ctx.beginPath();
    ctx.arc(ballPos.x, ballPos.y, GOLF_BALANCE.BALL_RADIUS + 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }

  private renderBall(ctx: CanvasRenderingContext2D, player: GolfPlayer, isActive: boolean) {
    if (player.ballInHole) {
      // In hole, render subtle indicator near cup
      return;
    }

    const { x, y } = player.ballPosition;
    const r = GOLF_BALANCE.BALL_RADIUS;

    ctx.save();

    // 1. Soft Ball Drop Shadow
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 3, r * 1.1, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fill();

    // 2. Ball Sphere with 3D Radial Highlight
    const ballGrad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(0.35, player.color);
    ballGrad.addColorStop(1, '#0f172a');

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = ballGrad;
    ctx.fill();

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 3. Active Player Pulsing Ring & Name Tag
    if (isActive) {
      ctx.beginPath();
      ctx.arc(x, y, r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Name Tag & Stroke Count Pill
      const tagText = `${player.playerName} (${player.currentHoleStrokes || 0})`;
      ctx.font = 'bold 10px sans-serif';
      const textWidth = ctx.measureText(tagText).width;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.roundRect(x - textWidth / 2 - 6, y - r - 22, textWidth + 12, 16, 6);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(tagText, x, y - r - 10);
    }

    ctx.restore();
  }

  private renderParticles(ctx: CanvasRenderingContext2D) {
    ctx.save();
    this.particles.forEach((p) => {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
}
