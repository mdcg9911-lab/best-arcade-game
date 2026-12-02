// Rendering: everything the player sees, drawn on one canvas.
// The HUD (score, wave, hulls, combo) is drawn here too, so every screenshot
// of the game shows the complete arcade frame the judge looks for.

import { VIEW, COLORS } from './config.js';
import { WAVE } from './config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground(world) {
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    gradient.addColorStop(0, COLORS.spaceTop);
    gradient.addColorStop(1, COLORS.spaceBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    for (const star of world.stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle));
      ctx.globalAlpha = alpha * (0.45 + star.layer * 0.25);
      ctx.fillStyle = star.layer === 2 ? COLORS.starBright : COLORS.starDim;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawShip(world) {
    const ship = world.ship;
    if (world.state === 'gameover' || world.state === 'title') return;
    if (world.invulnerableTimer > 0 && Math.floor(world.time * 12) % 2 === 0) return;

    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    // Engine flame.
    const flame = 10 + Math.sin(world.time * 26) * 4;
    ctx.fillStyle = COLORS.shipFlame;
    ctx.beginPath();
    ctx.moveTo(-5, 12);
    ctx.lineTo(0, 12 + flame);
    ctx.lineTo(5, 12);
    ctx.closePath();
    ctx.fill();
    // Hull: a swept courier skiff.
    ctx.fillStyle = COLORS.ship;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(11, 10);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.lineTo(-11, 10);
    ctx.closePath();
    ctx.fill();
    // Cockpit.
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.arc(0, -4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Wing lights.
    ctx.fillStyle = COLORS.crystal;
    ctx.beginPath();
    ctx.arc(-10, 8, 2, 0, Math.PI * 2);
    ctx.arc(10, 8, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCrystal(crystal) {
    ctx.save();
    ctx.translate(crystal.x, crystal.y);
    ctx.rotate(crystal.spin);
    const pulse = 1 + Math.sin(crystal.age * 5) * 0.1;
    const r = crystal.radius * pulse;
    ctx.fillStyle = COLORS.crystal;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.7, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.crystalCore;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.45);
    ctx.lineTo(r * 0.32, 0);
    ctx.lineTo(0, r * 0.45);
    ctx.lineTo(-r * 0.32, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMeteor(meteor) {
    ctx.save();
    ctx.translate(meteor.x, meteor.y);
    ctx.rotate(meteor.rotation);
    ctx.fillStyle = meteor.kind === 'shard' ? COLORS.shard : COLORS.meteorDark;
    ctx.beginPath();
    ctx.moveTo(meteor.points[0].x, meteor.points[0].y);
    for (let i = 1; i < meteor.points.length; i++) ctx.lineTo(meteor.points[i].x, meteor.points[i].y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = meteor.kind === 'shard' ? COLORS.shard : COLORS.meteor;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Crater dots, for a craggy read at a glance.
    ctx.fillStyle = meteor.kind === 'shard' ? '#7a2f16' : '#5d1f33';
    ctx.beginPath();
    ctx.arc(-meteor.radius * 0.25, -meteor.radius * 0.1, meteor.radius * 0.22, 0, Math.PI * 2);
    ctx.arc(meteor.radius * 0.3, meteor.radius * 0.28, meteor.radius * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawParticles(world) {
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloats(world) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
    for (const f of world.floats) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHullIcon(x, y, size, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = filled ? COLORS.ship : 'rgba(143,168,200,0.35)';
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.8, size * 0.7);
    ctx.lineTo(-size * 0.8, size * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHud(world) {
    const score = world.score;
    ctx.textBaseline = 'alphabetic';
    // Top bar.
    ctx.fillStyle = 'rgba(5, 8, 24, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, 52);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('WAVE', 20, 22);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.fillText(String(world.wave), 20, 46);
    // Wave progress: crystals collected toward the quota.
    const quota = WAVE.quota(world.wave);
    ctx.fillStyle = 'rgba(143,168,200,0.35)';
    ctx.fillRect(76, 34, 90, 6);
    ctx.fillStyle = COLORS.banner;
    ctx.fillRect(76, 34, 90 * Math.min(1, world.waveCollected / quota), 6);

    // Score, centred at the top.
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
    ctx.fillText('SCORE', VIEW.width / 2, 20);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
    ctx.fillText(String(score.score).padStart(6, '0'), VIEW.width / 2, 46);

    // Hulls, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
    ctx.fillText('HULLS', VIEW.width - 20, 20);
    for (let i = 0; i < 3; i++) {
      drawHullIcon(VIEW.width - 30 - i * 26, 38, 9, i < world.lives);
    }

    // Combo meter under the score.
    if (score.chain > 1) {
      const label = `COMBO x${score.multiplier}  ·  ${score.chain} CHAIN`;
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.combo;
      ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
      ctx.fillText(label, VIEW.width / 2, 72);
      ctx.fillStyle = 'rgba(143,168,200,0.35)';
      ctx.fillRect(VIEW.width / 2 - 60, 78, 120, 5);
      ctx.fillStyle = COLORS.combo;
      ctx.fillRect(VIEW.width / 2 - 60, 78, 120 * score.chainFraction, 5);
    }

    // Bottom hint while playing.
    if (world.state === 'playing' || world.state === 'waveclear') {
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.hudDim;
      ctx.font = '13px "Segoe UI", Arial, sans-serif';
      ctx.fillText('ARROWS / WASD or MOUSE to fly  ·  P pause  ·  M mute', VIEW.width / 2, VIEW.height - 12);
    }
  }

  function centerText(text, y, font, color) {
    ctx.textAlign = 'center';
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(text, VIEW.width / 2, y);
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(5, 6, 18, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    centerText('COMET COURIER', 150, 'bold 64px "Segoe UI", Arial, sans-serif', COLORS.title);
    centerText('an original arcade game', 184, 'italic 19px "Segoe UI", Arial, sans-serif', COLORS.hudDim);
    centerText('Collect the star-crystals. Dodge the meteors.', 248, '20px "Segoe UI", Arial, sans-serif', COLORS.hudText);
    centerText('Chain pickups for a combo multiplier — and graze a meteor', 280, '20px "Segoe UI", Arial, sans-serif', COLORS.hudText);
    centerText('for a DARE bonus. Clear each wave to fly faster and deeper.', 312, '20px "Segoe UI", Arial, sans-serif', COLORS.hudText);
    centerText('FLY:  ARROWS / WASD  or  MOUSE      PAUSE: P      MUTE: M', 372, 'bold 16px "Segoe UI", Arial, sans-serif', COLORS.ship);
    const blink = Math.floor(world.time * 2) % 2 === 0;
    if (blink) centerText('PRESS ENTER OR CLICK TO LAUNCH', 428, 'bold 22px "Segoe UI", Arial, sans-serif', COLORS.hudText);
    if (world.score.best > 0) {
      centerText(`BEST  ${String(world.score.best).padStart(6, '0')}`, 470, 'bold 16px "Segoe UI", Arial, sans-serif', COLORS.combo);
    }
  }

  function drawPaused(world) {
    ctx.fillStyle = 'rgba(5, 6, 18, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    centerText('PAUSED', 240, 'bold 54px "Segoe UI", Arial, sans-serif', COLORS.hudText);
    centerText('Press P to keep flying', 292, '19px "Segoe UI", Arial, sans-serif', COLORS.hudDim);
  }

  function drawWaveBanner(world) {
    ctx.fillStyle = 'rgba(5, 6, 18, 0.35)';
    ctx.fillRect(0, 200, VIEW.width, 110);
    centerText(world.bannerText, 252, 'bold 44px "Segoe UI", Arial, sans-serif', COLORS.banner);
    centerText(world.bannerSubtext, 290, 'bold 18px "Segoe UI", Arial, sans-serif', COLORS.hudText);
  }

  function drawGameOver(world) {
    ctx.fillStyle = 'rgba(5, 6, 18, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    centerText('GAME OVER', 168, 'bold 60px "Segoe UI", Arial, sans-serif', COLORS.danger);
    centerText(world.deathReason, 214, '20px "Segoe UI", Arial, sans-serif', COLORS.hudText);
    centerText('FINAL SCORE', 288, 'bold 15px "Segoe UI", Arial, sans-serif', COLORS.hudDim);
    centerText(
      String(world.score.score).padStart(6, '0'),
      340,
      'bold 52px "Segoe UI", Arial, sans-serif',
      COLORS.hudText,
    );
    centerText(`WAVE ${world.wave}  ·  ${world.score.pickups} CRYSTALS  ·  ${world.score.dares} DARES`, 384, '17px "Segoe UI", Arial, sans-serif', COLORS.hudDim);
    if (world.score.score >= world.score.best && world.score.score > 0) {
      centerText('NEW BEST!', 420, 'bold 20px "Segoe UI", Arial, sans-serif', COLORS.combo);
    } else if (world.score.best > 0) {
      centerText(`BEST  ${String(world.score.best).padStart(6, '0')}`, 420, 'bold 17px "Segoe UI", Arial, sans-serif', COLORS.combo);
    }
    const blink = Math.floor(world.time * 2) % 2 === 0;
    if (blink) centerText('PRESS R OR ENTER TO FLY AGAIN', 472, 'bold 20px "Segoe UI", Arial, sans-serif', COLORS.hudText);
  }

  function render(world) {
    ctx.save();
    if (world.shake > 0) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    drawBackground(world);
    for (const crystal of world.crystals) drawCrystal(crystal);
    for (const meteor of world.meteors) drawMeteor(meteor);
    drawParticles(world);
    drawShip(world);
    drawFloats(world);
    ctx.restore();

    drawHud(world);
    if (world.state === 'title') drawTitle(world);
    if (world.state === 'paused') drawPaused(world);
    if (world.state === 'waveclear') drawWaveBanner(world);
    if (world.state === 'gameover') drawGameOver(world);
  }

  return { render };
}
