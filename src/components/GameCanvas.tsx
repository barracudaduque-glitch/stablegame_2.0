import React, { useRef, useEffect } from 'react';
import { GameState } from '../types/game';
import { getEnemyColor, WEAPONS } from '../utils/gameUtils';

interface GameCanvasProps {
  gameState: GameState;
  width: number;
  height: number;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ gameState, width, height }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastRenderTime = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Performance optimization - limit render frequency
    const now = Date.now();
    if (now - lastRenderTime.current < 16) return; // Max 60fps
    lastRenderTime.current = now;

    // Screen shake effect for damage feedback
    let shakeX = 0;
    let shakeY = 0;
    if (gameState.playerScreenShake) {
      shakeX = (Math.random() - 0.5) * 8;
      shakeY = (Math.random() - 0.5) * 8;
      ctx.translate(shakeX, shakeY);
    }

    // Clear canvas efficiently
    ctx.clearRect(0, 0, width, height);

    // Draw realistic battlefield terrain
    // Sky gradient
    const skyGradient = ctx.createLinearGradient(0, 0, 0, height * 0.4);
    skyGradient.addColorStop(0, '#2c1810'); // Dark brown sky
    skyGradient.addColorStop(1, '#1a0f08'); // Darker brown
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, width, height * 0.4);
    
    // Ground gradient
    const groundGradient = ctx.createLinearGradient(0, height * 0.4, 0, height);
    groundGradient.addColorStop(0, '#3d2f1f'); // Dirt brown
    groundGradient.addColorStop(0.5, '#2d1f0f'); // Darker dirt
    groundGradient.addColorStop(1, '#1a0f08'); // Very dark
    ctx.fillStyle = groundGradient;
    ctx.fillRect(0, height * 0.4, width, height * 0.6);
    
    // Add terrain texture
    ctx.fillStyle = '#4a3426';
    ctx.globalAlpha = 0.3;
    for (let i = 0; i < 25; i++) {
      const x = Math.random() * width;
      const y = height * 0.4 + Math.random() * height * 0.6;
      const size = Math.random() * 3 + 1;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    
    // Add some rocks and debris
    ctx.fillStyle = '#2a1f15';
    for (let i = 0; i < 8; i++) {
      const x = Math.random() * width;
      const y = height * 0.5 + Math.random() * height * 0.4;
      const w = Math.random() * 20 + 10;
      const h = Math.random() * 15 + 8;
      ctx.fillRect(x, y, w, h);
    }
    
    // Horizon line
    ctx.strokeStyle = '#5a4332';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.4);
    ctx.lineTo(width, height * 0.4);
    ctx.stroke();

    // Draw bullets
    gameState.bullets.forEach(bullet => {
      const weapon = WEAPONS[bullet.weaponType] || WEAPONS.pistol;
      
      // Simplified bullet rendering for performance
      ctx.fillStyle = weapon.color;
      ctx.shadowColor = weapon.color;
      ctx.shadowBlur = 8; // Reduced shadow blur
      ctx.beginPath();
      ctx.arc(bullet.position.x, bullet.position.y, 3, 0, 2 * Math.PI);
      ctx.fill();
      ctx.shadowBlur = 0;
      
      // Different bullet animations based on weapon type
      if (bullet.weaponType === 'sniper' || bullet.weaponType === 'rifle') {
        // Only add trails for high-impact weapons
        ctx.strokeStyle = weapon.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.moveTo(bullet.position.x - bullet.velocity.x * 2, bullet.position.y - bullet.velocity.y * 2);
        ctx.lineTo(bullet.position.x, bullet.position.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      
      /* Simplified - removed complex weapon-specific rendering
      switch (bullet.weaponType) {
        case 'pistol':
          ctx.fillStyle = weapon.color;
          ctx.shadowColor = weapon.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(bullet.position.x, bullet.position.y, 3, 0, 2 * Math.PI);
          ctx.fill();
          break;
          
        case 'rifle':
          ctx.fillStyle = weapon.color;
          ctx.shadowColor = weapon.color;
          ctx.shadowBlur = 15;
          ctx.beginPath();
          ctx.arc(bullet.position.x, bullet.position.y, 4, 0, 2 * Math.PI);
          ctx.fill();
          // Add trail effect
          ctx.strokeStyle = weapon.color;
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.7;
          ctx.beginPath();
          ctx.moveTo(bullet.position.x - bullet.velocity.x * 3, bullet.position.y - bullet.velocity.y * 3);
          ctx.lineTo(bullet.position.x, bullet.position.y);
          ctx.stroke();
          ctx.globalAlpha = 1;
          break;
          
        case 'sniper':
          ctx.fillStyle = weapon.color;
          ctx.shadowColor = weapon.color;
          ctx.shadowBlur = 20;
          ctx.beginPath();
          ctx.arc(bullet.position.x, bullet.position.y, 5, 0, 2 * Math.PI);
          ctx.fill();
          // Add long trail effect
          ctx.strokeStyle = weapon.color;
          ctx.lineWidth = 4;
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.moveTo(bullet.position.x - bullet.velocity.x * 6, bullet.position.y - bullet.velocity.y * 6);
          ctx.lineTo(bullet.position.x, bullet.position.y);
          ctx.stroke();
          ctx.globalAlpha = 1;
          break;
          
        case 'shotgun':
          // Multiple pellets effect
          for (let i = 0; i < 5; i++) {
            const offsetX = (Math.random() - 0.5) * 12;
            const offsetY = (Math.random() - 0.5) * 12;
            ctx.fillStyle = weapon.color;
            ctx.shadowColor = weapon.color;
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(bullet.position.x + offsetX, bullet.position.y + offsetY, 3, 0, 2 * Math.PI);
            ctx.fill();
          }
          break;
          
        case 'machinegun':
          ctx.fillStyle = weapon.color;
          ctx.shadowColor = weapon.color;
          ctx.shadowBlur = 15;
          ctx.beginPath();
          ctx.arc(bullet.position.x, bullet.position.y, 3.5, 0, 2 * Math.PI);
          ctx.fill();
          // Add rapid fire trail
          ctx.strokeStyle = weapon.color;
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.moveTo(bullet.position.x - bullet.velocity.x * 2, bullet.position.y - bullet.velocity.y * 2);
          ctx.lineTo(bullet.position.x, bullet.position.y);
          ctx.stroke();
          ctx.globalAlpha = 1;
          break;
          
        default:
          ctx.fillStyle = weapon.color;
          ctx.shadowColor = weapon.color;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(bullet.position.x, bullet.position.y, 4, 0, 2 * Math.PI);
          ctx.fill();
      }
      ctx.shadowBlur = 0; */
    });

    // Draw player (DOOM marine style)
    const player = gameState.player;
    
    // Player shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(player.position.x + 4, player.position.y + 4, 28, 20, 0, 0, 2 * Math.PI);
    ctx.fill();
    
    // Player body - Enhanced DOOM Marine
    const healthPercent = player.health / player.maxHealth;
    let uniformColor = '#1a4d1a'; // Deep military green
    if (healthPercent < 0.5) uniformColor = '#4d4d1a'; // Olive when hurt
    if (healthPercent < 0.25) uniformColor = '#4d1a1a'; // Dark red when critical
    
    // Main body - larger and more imposing
    ctx.fillStyle = uniformColor;
    ctx.shadowColor = uniformColor;
    ctx.shadowBlur = 25;
    ctx.beginPath();
    ctx.arc(player.position.x, player.position.y, 25, 0, 2 * Math.PI);
    ctx.fill();
    ctx.shadowBlur = 0;
    
    // Enhanced tactical helmet
  // Draw weapon drops
  gameState.weaponDrops.forEach(drop => {
    const timeLeft = drop.timeLeft;
    const shouldBlink = timeLeft < 3000; // Reduced from 5000
    const blinkRate = timeLeft < 1000 ? 150 : 300; // Faster blink
    const isVisible = !shouldBlink || Math.floor(Date.now() / blinkRate) % 2 === 0;
    
    if (!isVisible) return;
    
    // Draw glow effect
    ctx.shadowColor = drop.weapon.color;
    ctx.shadowBlur = 15; // Reduced from 20
    ctx.fillStyle = drop.weapon.color;
    ctx.globalAlpha = 0.3 + Math.sin(Date.now() * 0.005) * 0.2; // Reduced opacity
    ctx.beginPath();
    ctx.arc(drop.position.x, drop.position.y, 25, 0, 2 * Math.PI); // Reduced from 30
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // Draw weapon box
    ctx.fillStyle = '#1f2937';
    ctx.strokeStyle = drop.weapon.color;
    ctx.lineWidth = 2; // Reduced from 3
    ctx.fillRect(drop.position.x - 15, drop.position.y - 15, 30, 30); // Reduced from 18x18, 36x36
    ctx.strokeRect(drop.position.x - 15, drop.position.y - 15, 30, 30);

    // Draw weapon icon
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px monospace'; // Reduced from 18px
    ctx.textAlign = 'center';
    ctx.fillText(drop.weapon.icon, drop.position.x, drop.position.y + 4);

    // Draw weapon name
    ctx.fillStyle = drop.weapon.color;
    ctx.font = 'bold 10px monospace'; // Reduced from 12px
    ctx.fillText(drop.weapon.name, drop.position.x, drop.position.y + 35); // Reduced from 40
  });

  // Draw ammo drops
  gameState.ammoDrops.forEach(drop => {
    const timeLeft = drop.timeLeft;
    const shouldBlink = timeLeft < 2000; // Reduced from 3000
    const blinkRate = timeLeft < 500 ? 100 : 250; // Faster blink
    const isVisible = !shouldBlink || Math.floor(Date.now() / blinkRate) % 2 === 0;
    
    if (!isVisible) return;
    
    // Draw glow effect
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 12; // Reduced from 18
    ctx.fillStyle = '#fbbf24';
    ctx.globalAlpha = 0.4 + Math.sin(Date.now() * 0.008) * 0.2; // Reduced opacity
    ctx.beginPath();
    ctx.arc(drop.position.x, drop.position.y, 20, 0, 2 * Math.PI); // Reduced from 25
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // Draw ammo box
    ctx.fillStyle = '#1f2937';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2; // Reduced from 3
    ctx.fillRect(drop.position.x - 12, drop.position.y - 12, 24, 24); // Reduced from 15x15, 30x30
    ctx.strokeRect(drop.position.x - 12, drop.position.y - 12, 24, 24);

    // Draw ammo icon
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px monospace'; // Reduced from 16px
    ctx.textAlign = 'center';
    ctx.fillText('💥', drop.position.x, drop.position.y + 4);

    // Draw ammo amount
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 8px monospace'; // Reduced from 10px
    ctx.fillText(`+${drop.ammoAmount}`, drop.position.x, drop.position.y + 28); // Reduced from 32
  });

  // Draw health drops
  gameState.healthDrops.forEach(drop => {
    const timeLeft = drop.timeLeft;
    const shouldBlink = timeLeft < 3000; // Reduced from 5000
    const blinkRate = timeLeft < 1000 ? 150 : 350; // Faster blink
    const isVisible = !shouldBlink || Math.floor(Date.now() / blinkRate) % 2 === 0;
    
    if (!isVisible) return;
    
    // Draw glow effect
    ctx.shadowColor = '#22c55e';
    ctx.shadowBlur = 15; // Reduced from 20
    ctx.fillStyle = '#22c55e';
    ctx.globalAlpha = 0.5 + Math.sin(Date.now() * 0.006) * 0.2; // Reduced opacity
    ctx.beginPath();
    ctx.arc(drop.position.x, drop.position.y, 22, 0, 2 * Math.PI); // Reduced from 28
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // Draw health pack
    ctx.fillStyle = '#1f2937';
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2; // Reduced from 3
    ctx.fillRect(drop.position.x - 13, drop.position.y - 13, 26, 26); // Reduced from 16x16, 32x32
    ctx.strokeRect(drop.position.x - 13, drop.position.y - 13, 26, 26);

    // Draw health cross
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px monospace'; // Reduced from 20px
    ctx.textAlign = 'center';
    ctx.fillText('❤️', drop.position.x, drop.position.y + 6);

    // Draw heal amount
    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 8px monospace'; // Reduced from 10px
    ctx.fillText(`+${drop.healAmount}`, drop.position.x, drop.position.y + 30); // Reduced from 36
  });

    ctx.fillStyle = '#0d1117'; // Very dark helmet
    ctx.strokeStyle = '#30363d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(player.position.x, player.position.y - 12, 15, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    
    // Helmet visor - reflective
    const visorGradient = ctx.createRadialGradient(
      player.position.x - 3, player.position.y - 15, 0,
      player.position.x, player.position.y - 12, 10
    );
    visorGradient.addColorStop(0, '#1e3a8a');
    visorGradient.addColorStop(0.7, '#0f172a');
    visorGradient.addColorStop(1, '#000000');
    ctx.fillStyle = visorGradient;
    ctx.beginPath();
    ctx.arc(player.position.x, player.position.y - 12, 10, 0, 2 * Math.PI);
    ctx.fill();
    
    // Helmet details - tactical elements
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(player.position.x - 8, player.position.y - 15, 3, 0, 2 * Math.PI);
    ctx.arc(player.position.x + 8, player.position.y - 15, 3, 0, 2 * Math.PI);
    ctx.fill();
    
    // Enhanced body armor system
    ctx.fillStyle = '#4b5563'; // Steel gray armor
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 3;
    
    // Main chest plate - larger
    ctx.fillRect(player.position.x - 15, player.position.y - 6, 30, 22);
    ctx.strokeRect(player.position.x - 15, player.position.y - 6, 30, 22);
    
    // Additional armor segments
    ctx.fillRect(player.position.x - 12, player.position.y + 3, 10, 8);
    ctx.strokeRect(player.position.x - 12, player.position.y + 3, 10, 8);
    ctx.fillRect(player.position.x + 2, player.position.y + 3, 10, 8);
    ctx.strokeRect(player.position.x + 2, player.position.y + 3, 10, 8);
    
    // Enhanced shoulder armor
    ctx.fillStyle = '#6b7280';
    ctx.beginPath();
    ctx.arc(player.position.x - 20, player.position.y - 10, 8, 0, 2 * Math.PI);
    ctx.arc(player.position.x + 20, player.position.y - 10, 8, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    
    // Shoulder spikes/details
    ctx.fillStyle = '#374151';
    for (let i = 0; i < 3; i++) {
      const angle = (i - 1) * 0.5;
      const spikeX = player.position.x - 16 + Math.cos(angle) * 8;
      const spikeY = player.position.y - 8 + Math.sin(angle) * 8;
      ctx.beginPath();
      ctx.arc(spikeX, spikeY, 2, 0, 2 * Math.PI);
      ctx.fill();
      
      const spikeX2 = player.position.x + 16 + Math.cos(Math.PI - angle) * 8;
      const spikeY2 = player.position.y - 8 + Math.sin(Math.PI - angle) * 8;
      ctx.beginPath();
      ctx.arc(spikeX2, spikeY2, 2, 0, 2 * Math.PI);
      ctx.fill();
    }
    
    // Enhanced military insignia
    ctx.fillStyle = '#fbbf24'; // Gold insignia
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1;
    
    // Rank stripes
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(player.position.x - 8 + i * 3, player.position.y - 2, 2, 4);
      ctx.strokeRect(player.position.x - 8 + i * 3, player.position.y - 2, 2, 4);
    }
    
    // Unit patch
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#7f1d1d';
    ctx.fillRect(player.position.x + 4, player.position.y - 1, 6, 4);
    ctx.strokeRect(player.position.x + 4, player.position.y - 1, 6, 4);
    
    // Enhanced tactical gear
    ctx.fillStyle = '#1f2937';
    // Ammo pouches
    ctx.fillRect(player.position.x - 14, player.position.y + 8, 4, 6);
    ctx.fillRect(player.position.x - 8, player.position.y + 8, 4, 6);
    ctx.fillRect(player.position.x + 4, player.position.y + 8, 4, 6);
    ctx.fillRect(player.position.x + 10, player.position.y + 8, 4, 6);
    
    // Tactical straps
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(player.position.x - 12, player.position.y - 5);
    ctx.lineTo(player.position.x + 12, player.position.y + 13);
    ctx.moveTo(player.position.x + 12, player.position.y - 5);
    ctx.lineTo(player.position.x - 12, player.position.y + 13);
    ctx.stroke();
    
    // Enhanced combat boots
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 2;
    
    // Left boot
    ctx.fillRect(player.position.x - 8, player.position.y + 16, 6, 8);
    ctx.strokeRect(player.position.x - 8, player.position.y + 16, 6, 8);
    
    // Right boot
    ctx.fillRect(player.position.x + 2, player.position.y + 16, 6, 8);
    ctx.strokeRect(player.position.x + 2, player.position.y + 16, 6, 8);
    
    // Boot details
    ctx.fillStyle = '#374151';
    ctx.fillRect(player.position.x - 7, player.position.y + 18, 4, 2);
    ctx.fillRect(player.position.x + 3, player.position.y + 18, 4, 2);
    
    // Weapon holster/attachment point
    ctx.fillStyle = '#1f2937';
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 1;
    ctx.fillRect(player.position.x + 12, player.position.y + 2, 3, 8);
    ctx.strokeRect(player.position.x + 12, player.position.y + 2, 3, 8);
    
    // Health indicator glow
    if (healthPercent <= 0.25) {
      ctx.shadowColor = '#dc2626';
      ctx.shadowBlur = 25;
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.position.x, player.position.y, 25, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Draw enemies
    gameState.enemies.forEach(enemy => {
      const color = getEnemyColor(enemy.type);
      
      // Draw enemy shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.beginPath();
      ctx.ellipse(enemy.position.x + 3, enemy.position.y + 3, enemy.size / 2, enemy.size / 3, 0, 0, 2 * Math.PI);
      ctx.fill();

      // Draw health bar
      if (enemy.health < enemy.maxHealth) {
        const barWidth = enemy.size;
        const barHeight = 5;
        const barY = enemy.position.y - enemy.size / 2 - 10;
        
        // Background
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(enemy.position.x - barWidth / 2, barY, barWidth, barHeight);
        
        // Health bar
        const healthPercent = enemy.health / enemy.maxHealth;
        ctx.fillStyle = healthPercent > 0.5 ? '#22c55e' : healthPercent > 0.25 ? '#f59e0b' : '#ef4444';
        ctx.fillRect(enemy.position.x - barWidth / 2, barY, barWidth * healthPercent, barHeight);
        
        // Health bar border
        ctx.strokeStyle = '#374151';
        ctx.lineWidth = 1;
        ctx.strokeRect(enemy.position.x - barWidth / 2, barY, barWidth, barHeight);
      }

      // Simplified enemy rendering for performance
      ctx.fillStyle = enemy.isHit ? '#ffffff' : color;
      ctx.shadowColor = color;
      ctx.shadowBlur = enemy.isHit ? 15 : 8; // Reduced shadow blur
      
      // Main body - simplified
      ctx.beginPath();
      ctx.arc(enemy.position.x, enemy.position.y, enemy.size / 2, 0, 2 * Math.PI);
      ctx.fill();
      
      // Simple type indicators
      if (enemy.type === 'zombie') {
        // Eyes
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(enemy.position.x - 4, enemy.position.y - 2, 2, 0, 2 * Math.PI);
        ctx.arc(enemy.position.x + 4, enemy.position.y - 2, 2, 0, 2 * Math.PI);
        ctx.fill();
      } else if (enemy.type === 'runner') {
        // Speed lines
        ctx.strokeStyle = enemy.isHit ? '#ffffff' : '#654321';
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(enemy.position.x - 10 - i * 3, enemy.position.y);
          ctx.lineTo(enemy.position.x - 15 - i * 3, enemy.position.y);
          ctx.stroke();
        }
      } else if (enemy.type === 'tank') {
        // Armor plates
        ctx.strokeStyle = enemy.isHit ? '#ffffff' : '#2a2a2a';
        ctx.lineWidth = 1;
        for (let i = 0; i < 2; i++) {
          const radius = (enemy.size / 2) - (i * 6);
          ctx.beginPath();
          ctx.arc(enemy.position.x, enemy.position.y, radius, 0, 2 * Math.PI);
          ctx.stroke();
        }
      } else if (enemy.type === 'boss') {
        // Horns
        ctx.fillStyle = enemy.isHit ? '#ffffff' : '#2d0000';
        ctx.beginPath();
        ctx.moveTo(enemy.position.x - 15, enemy.position.y - enemy.size / 2);
        ctx.lineTo(enemy.position.x - 25, enemy.position.y - enemy.size / 2 - 15);
        ctx.lineTo(enemy.position.x - 10, enemy.position.y - enemy.size / 2 - 5);
        ctx.closePath();
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(enemy.position.x + 15, enemy.position.y - enemy.size / 2);
        ctx.lineTo(enemy.position.x + 25, enemy.position.y - enemy.size / 2 - 15);
        ctx.lineTo(enemy.position.x + 10, enemy.position.y - enemy.size / 2 - 5);
        ctx.closePath();
        ctx.fill();
        
        // Glowing eyes
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.arc(enemy.position.x - 8, enemy.position.y - 5, 4, 0, 2 * Math.PI);
        ctx.arc(enemy.position.x + 8, enemy.position.y - 5, 4, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    });

    // Draw boss projectiles
    gameState.projectiles.forEach(projectile => {
      ctx.fillStyle = '#ff0000';
      ctx.shadowColor = '#dc2626';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(projectile.position.x, projectile.position.y, projectile.size, 0, 2 * Math.PI);
      ctx.fill();
      ctx.shadowBlur = 0;
      
      // Add projectile trail
      ctx.strokeStyle = '#ff6666';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(
        projectile.position.x - projectile.velocity.x * 2,
        projectile.position.y - projectile.velocity.y * 2
      );
      ctx.lineTo(projectile.position.x, projectile.position.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    // Draw damage indicators
    gameState.damageIndicators.forEach(indicator => {
      const alpha = indicator.timeLeft / 800; // Faster fade out
      ctx.fillStyle = `rgba(255, 0, 0, ${alpha})`;
      ctx.font = 'bold 14px monospace'; // Smaller text
      ctx.textAlign = 'center';
      ctx.strokeStyle = `rgba(0, 0, 0, ${alpha})`;
      ctx.lineWidth = 2;
      
      // Draw damage number with outline
      ctx.strokeText(`-${indicator.damage}`, indicator.position.x, indicator.position.y);
      ctx.fillText(`-${indicator.damage}`, indicator.position.x, indicator.position.y);
    });

    // Draw crosshair pointing to mouse
    const mouseX = gameState.mousePosition.x;
    const mouseY = gameState.mousePosition.y;
    
    ctx.strokeStyle = gameState.isMeleeAttacking ? '#ff0000' : '#00ff00';
    ctx.lineWidth = 3;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 10;

    if (gameState.isMeleeAttacking) {
      // Melee attack indicator
      const attackTime = Date.now() - gameState.lastMeleeTime;
      const attackProgress = Math.min(attackTime / 400, 1); // 400ms duration for better visibility
      
      // Clear circular attack area indicator
      const attackRadius = 100;
      
      // Attack area circle - clear boundary
      ctx.strokeStyle = `rgba(255, 0, 0, ${0.8 - attackProgress * 0.6})`;
      ctx.lineWidth = 6;
      ctx.setLineDash([10, 5]); // Dashed line for clarity
      ctx.beginPath();
      ctx.arc(player.position.x, player.position.y, attackRadius, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]); // Reset line dash
      
      // Fill attack area with semi-transparent red
      ctx.fillStyle = `rgba(255, 50, 50, ${0.3 - attackProgress * 0.2})`;
      ctx.beginPath();
      ctx.arc(player.position.x, player.position.y, attackRadius, 0, 2 * Math.PI);
      ctx.fill();
      
      // Expanding shockwave rings for impact feedback
      for (let i = 0; i < 2; i++) {
        const ringRadius = attackRadius + (attackProgress * 60) - (i * 30);
        const alpha = (0.6 - attackProgress * 0.4) * (1 - i * 0.3);
        ctx.strokeStyle = `rgba(255, 255, 0, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(player.position.x, player.position.y, ringRadius, 0, 2 * Math.PI);
        ctx.stroke();
      }
      
      // Central impact point
      ctx.fillStyle = `rgba(255, 255, 255, ${0.9 - attackProgress * 0.7})`;
      ctx.beginPath();
      ctx.arc(player.position.x, player.position.y, 8 + attackProgress * 12, 0, 2 * Math.PI);
      ctx.fill();
      
      ctx.shadowBlur = 0;
    } else {
      // Draw crosshair pointing to mouse
      const crosshairSize = 15;
      const gap = 5;
      
      // Horizontal lines
      ctx.beginPath();
      ctx.moveTo(mouseX - crosshairSize - gap, mouseY);
      ctx.lineTo(mouseX - gap, mouseY);
      ctx.moveTo(mouseX + gap, mouseY);
      ctx.lineTo(mouseX + crosshairSize + gap, mouseY);
      
      // Vertical lines
      ctx.moveTo(mouseX, mouseY - crosshairSize - gap);
      ctx.lineTo(mouseX, mouseY - gap);
      ctx.moveTo(mouseX, mouseY + gap);
      ctx.lineTo(mouseX, mouseY + crosshairSize + gap);
      ctx.stroke();
      
      // Center dot
      ctx.fillStyle = '#00ff00';
      ctx.shadowColor = '#00ff00';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(mouseX, mouseY, 3, 0, 2 * Math.PI);
      ctx.fill();
      ctx.shadowBlur = 0;
      
      // Outer circle for precision
      ctx.strokeStyle = '#00ff00';
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.arc(mouseX, mouseY, 25, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    
    // Muzzle flash effects from player position
    if (Date.now() - gameState.lastShotTime < 150) {
      const weapon = player.currentWeapon;
      const dx = mouseX - player.position.x;
      const dy = mouseY - player.position.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const flashX = player.position.x + (dx / distance) * 20;
      const flashY = player.position.y + (dy / distance) * 20;
      
      // Different muzzle flash effects based on weapon
      switch (weapon.id) {
        case 'pistol':
          ctx.fillStyle = weapon.color;
          ctx.shadowColor = weapon.color;
          ctx.shadowBlur = 20;
          ctx.beginPath();
          ctx.arc(flashX, flashY, 15, 0, 2 * Math.PI);
          ctx.fill();
          break;
          
        case 'rifle':
          ctx.fillStyle = weapon.color;
          ctx.shadowColor = weapon.color;
          ctx.shadowBlur = 30;
          ctx.beginPath();
          ctx.arc(flashX, flashY, 20, 0, 2 * Math.PI);
          ctx.fill();
          // Add sparks
          for (let i = 0; i < 5; i++) {
            const angle = Math.random() * Math.PI * 2;
            const sparkDistance = 25 + Math.random() * 15;
            const sparkX = flashX + Math.cos(angle) * sparkDistance;
            const sparkY = flashY + Math.sin(angle) * sparkDistance;
            ctx.fillStyle = '#ffaa00';
            ctx.beginPath();
            ctx.arc(sparkX, sparkY, 3, 0, 2 * Math.PI);
            ctx.fill();
          }
          break;
          
        case 'sniper':
          ctx.fillStyle = weapon.color;
          ctx.shadowColor = weapon.color;
          ctx.shadowBlur = 40;
          ctx.beginPath();
          ctx.arc(flashX, flashY, 25, 0, 2 * Math.PI);
          ctx.fill();
          // Add shockwave effect
          ctx.strokeStyle = weapon.color;
          ctx.lineWidth = 4;
          ctx.globalAlpha = 0.6;
          ctx.beginPath();
          ctx.arc(flashX, flashY, 40, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.globalAlpha = 1;
          break;
          
        case 'shotgun':
          ctx.fillStyle = weapon.color;
          ctx.shadowColor = weapon.color;
          ctx.shadowBlur = 35;
          ctx.beginPath();
          ctx.arc(flashX, flashY, 22, 0, 2 * Math.PI);
          ctx.fill();
          // Add wide spread effect
          ctx.strokeStyle = weapon.color;
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.7;
          for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(flashX, flashY);
            ctx.lineTo(
              flashX + Math.cos(angle) * 35,
              flashY + Math.sin(angle) * 35
            );
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
          break;
          
        case 'machinegun':
          ctx.fillStyle = weapon.color;
          ctx.shadowColor = weapon.color;
          ctx.shadowBlur = 25;
          ctx.beginPath();
          ctx.arc(flashX, flashY, 18, 0, 2 * Math.PI);
          ctx.fill();
          // Add continuous fire effect
          ctx.strokeStyle = weapon.color;
          ctx.lineWidth = 5;
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.moveTo(flashX, flashY);
          ctx.lineTo(gameState.mousePosition.x, gameState.mousePosition.y);
          ctx.stroke();
          ctx.globalAlpha = 1;
          break;
      }
      ctx.shadowBlur = 0;
    }

    // Reset transform if screen shake was applied
    if (gameState.playerScreenShake) {
      ctx.translate(-shakeX, -shakeY);
    }
  }, [gameState, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="border-4 border-red-900 rounded-lg bg-gradient-to-br from-slate-900 to-red-950 shadow-2xl shadow-red-900/50"
    />
  );
};