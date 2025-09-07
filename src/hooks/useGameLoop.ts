import { useEffect, useCallback, useRef } from 'react';
import { GameState, Enemy } from '../types/game';
import type { WeaponDrop, HealthDrop, Projectile, DamageIndicator } from '../types/game';
import { 
  calculateDistance, 
  checkCollision, 
  moveTowards, 
  isPositionInBounds, 
  clampPosition,
  getWaveEnemyCount,
  getRandomEnemyType,
  shouldDropWeapon,
  shouldDropAmmo,
  shouldDropHealth,
  getAmmoAmount,
  getHealthAmount,
  getRandomWeapon,
  generateWeaponDropId,
  generateAmmoDropId,
  generateHealthDropId,
  generateProjectileId,
  isBossWave,
  generateDamageIndicatorId
} from '../utils/gameUtils';

interface GameLoopProps {
  gameState: GameState;
  updateGameState: (updates: Partial<GameState>) => void;
  spawnEnemy: (type: Enemy['type']) => Enemy;
  gameOver: () => void;
  gameLoopRef: React.MutableRefObject<number | undefined>;
}

export const useGameLoop = ({ 
  gameState, 
  updateGameState, 
  spawnEnemy, 
  gameOver, 
  gameLoopRef,
}: GameLoopProps) => {
  // Performance optimization - limit update frequency for expensive operations
  const lastCleanupTime = useRef(0);
  const frameCount = useRef(0);

  const gameLoop = useCallback(() => {
    if (gameState.gameStatus !== 'playing') return;

    const gameArea = { width: 1200, height: 800 };
    const deltaTime = 16;
    frameCount.current++;

    // Update player position based on keys
    let newPlayerPos = { ...gameState.player.position };
    const moveSpeed = 3;

    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) {
      newPlayerPos.y -= moveSpeed;
    }
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) {
      newPlayerPos.y += moveSpeed;
    }
    if (gameState.keys['KeyA'] || gameState.keys['ArrowLeft']) {
      newPlayerPos.x -= moveSpeed;
    }
    if (gameState.keys['KeyD'] || gameState.keys['ArrowRight']) {
      newPlayerPos.x += moveSpeed;
    }

    // Clamp player position
    newPlayerPos = clampPosition(newPlayerPos, { width: gameArea.width - 40, height: gameArea.height - 40 });

    // Initialize updated player early
    let updatedPlayer = {
      ...gameState.player,
      position: newPlayerPos,
    };

    // Update bullets
    const updatedBullets = gameState.bullets
      .map(bullet => ({
        ...bullet,
        position: {
          x: bullet.position.x + bullet.velocity.x,
          y: bullet.position.y + bullet.velocity.y,
        },
        distanceTraveled: bullet.distanceTraveled + Math.sqrt(
          bullet.velocity.x * bullet.velocity.x + bullet.velocity.y * bullet.velocity.y
        ),
      }))
      .filter(bullet => 
        isPositionInBounds(bullet.position, gameArea) && 
        bullet.distanceTraveled < bullet.range
      )
      .slice(0, 50); // Limit bullets to prevent lag

    // Update enemies with scaling
    let updatedEnemies = gameState.enemies.map(enemy => {
      // Scale enemy stats based on wave
      const healthMultiplier = 1 + (gameState.wave - 1) * 0.15;
      const speedMultiplier = 1 + (gameState.wave - 1) * 0.08;
      
      const scaledSpeed = enemy.speed * speedMultiplier;
      const newPos = moveTowards(enemy.position, newPlayerPos, scaledSpeed);
      
      // Boss attack logic
      if (enemy.type === 'boss') {
        const now = Date.now();
        const timeSinceLastAttack = now - (enemy.lastAttackTime || 0);
        
        if (timeSinceLastAttack > 800) { // Attack every 0.8 seconds (much faster)
          // Create multiple projectiles in a spread pattern
          const dx = newPlayerPos.x - enemy.position.x;
          const dy = newPlayerPos.y - enemy.position.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          // Fire 5 projectiles in a spread (more dangerous)
          for (let i = 0; i < 5; i++) {
            const spreadAngle = (i - 2) * 0.3; // -0.6, -0.3, 0, 0.3, 0.6 radians spread
            const angle = Math.atan2(dy, dx) + spreadAngle;
            
            const projectile: Projectile = {
              id: generateProjectileId(),
              position: { ...enemy.position },
              velocity: {
                x: Math.cos(angle) * 7, // Much faster projectiles
                y: Math.sin(angle) * 7,
              },
              damage: 35 + Math.floor(gameState.wave * 3), // Higher scaling damage
              size: 12,
            };
            
            gameState.projectiles.push(projectile);
          }
          enemy.lastAttackTime = now;
        }
      }
      
      return {
        ...enemy,
        position: newPos,
        isHit: false,
      };
    });

    // Update boss projectiles
    let updatedProjectiles = gameState.projectiles
      .map(projectile => ({
        ...projectile,
        position: {
          x: projectile.position.x + projectile.velocity.x,
          y: projectile.position.y + projectile.velocity.y,
        },
      }))
      .filter(projectile => isPositionInBounds(projectile.position, gameArea))
      .slice(0, 30); // Limit projectiles

    // Check bullet-enemy collisions
    const bulletsToRemove = new Set<string>();
    const enemiesToRemove = new Set<string>();
    const newWeaponDrops: WeaponDrop[] = [];
    const newAmmoDrops = [];
    const newHealthDrops: HealthDrop[] = [];

    updatedBullets.forEach(bullet => {
      let bulletHitSomething = false;
      updatedEnemies.forEach(enemy => {
        if (checkCollision(bullet.position, 6, enemy.position, enemy.size)) {
          // Only remove bullet if it's not piercing or if it's piercing but hit a tank/boss
          if (!bullet.piercing || enemy.type === 'tank' || enemy.type === 'boss') {
            bulletsToRemove.add(bullet.id);
          }
          bulletHitSomething = true;
          
          const newHealth = enemy.health - bullet.damage;
          if (newHealth <= 0) {
            enemiesToRemove.add(enemy.id);
            updatedPlayer.kills++;
            const scoreMultiplier = { zombie: 10, runner: 15, tank: 25, boss: 200 };
            updatedPlayer.score += scoreMultiplier[enemy.type] * gameState.wave;
            
            // Boss drops health packs
            if (enemy.type === 'boss') {
              for (let i = 0; i < 3; i++) {
                newHealthDrops.push({
                  id: generateHealthDropId(),
                  position: {
                    x: enemy.position.x + (Math.random() - 0.5) * 100,
                    y: enemy.position.y + (Math.random() - 0.5) * 100,
                  },
                  healAmount: 50,
                  timeLeft: 30000, // 30 seconds
                });
              }
            }
            
            // Check if enemy should drop a weapon
            if (shouldDropWeapon(enemy.type)) {
              const weapon = getRandomWeapon(gameState.wave);
              newWeaponDrops.push({
                id: generateWeaponDropId(),
                position: { ...enemy.position },
                weapon,
                timeLeft: 20000, // 20 seconds
              });
            }
            
            // Check if enemy should drop ammo
            if (shouldDropAmmo(enemy.type)) {
              const ammoAmount = getAmmoAmount(enemy.type) + 15; // Bonus ammo
              newAmmoDrops.push({
                id: generateAmmoDropId(),
                position: { 
                  x: enemy.position.x + (Math.random() - 0.5) * 40,
                  y: enemy.position.y + (Math.random() - 0.5) * 40
                },
                ammoAmount,
                timeLeft: 15000, // 15 segundos
              });
            }
            
            // Check if enemy should drop health
            if (shouldDropHealth(enemy.type)) {
              const healthAmount = getHealthAmount(enemy.type);
              newHealthDrops.push({
                id: generateHealthDropId(),
                position: { 
                  x: enemy.position.x + (Math.random() - 0.5) * 50,
                  y: enemy.position.y + (Math.random() - 0.5) * 50
                },
                healAmount: healthAmount,
                timeLeft: 20000, // 20 segundos
              });
            }
          } else {
            // Update enemy health and mark as hit
            const enemyIndex = updatedEnemies.findIndex(e => e.id === enemy.id);
            if (enemyIndex !== -1) {
              updatedEnemies[enemyIndex] = {
                ...updatedEnemies[enemyIndex],
                health: newHealth,
                isHit: true,
              };
            }
          }
        }
      });
    });

    // Check projectile-player collisions
    const projectilesToRemove = new Set<string>();
    const newDamageIndicators: DamageIndicator[] = [];
    let playerScreenShake = false;
    updatedProjectiles.forEach(projectile => {
      if (checkCollision(projectile.position, projectile.size, updatedPlayer.position, 30)) {
        projectilesToRemove.add(projectile.id);
        updatedPlayer.health -= projectile.damage;
        playerScreenShake = true;
        
        // Add damage indicator
        newDamageIndicators.push({
          id: generateDamageIndicatorId(),
          position: { ...updatedPlayer.position },
          damage: projectile.damage,
          timeLeft: 1000, // 1 second
          velocity: { x: (Math.random() - 0.5) * 2, y: -2 }
        });
      }
    });
    
    // Remove hit projectiles
    updatedProjectiles = updatedProjectiles.filter(projectile => !projectilesToRemove.has(projectile.id));

    // Remove hit bullets and dead enemies
    const finalBullets = updatedBullets.filter(bullet => !bulletsToRemove.has(bullet.id));
    updatedEnemies = updatedEnemies.filter(enemy => !enemiesToRemove.has(enemy.id));

    // Update weapon drops and check for pickup
    let updatedWeaponDrops = [...gameState.weaponDrops, ...newWeaponDrops]
      .map(drop => ({ ...drop, timeLeft: drop.timeLeft - deltaTime * 3 })) // Disappear 3x faster
      .filter(drop => drop.timeLeft > 0)
      .slice(0, 15); // Limit weapon drops

    // Update ammo drops and check for pickup
    let updatedAmmoDrops = [...gameState.ammoDrops, ...newAmmoDrops]
      .map(drop => ({ ...drop, timeLeft: drop.timeLeft - deltaTime * 4 })) // Disappear 4x faster
      .filter(drop => drop.timeLeft > 0)
      .slice(0, 20); // Limit ammo drops

    // Update health drops and check for pickup
    let updatedHealthDrops = [...gameState.healthDrops, ...newHealthDrops]
      .map(drop => ({ ...drop, timeLeft: drop.timeLeft - deltaTime * 3 })) // Disappear 3x faster
      .filter(drop => drop.timeLeft > 0)
      .slice(0, 10); // Limit health drops

    // Check weapon pickup
    updatedWeaponDrops = updatedWeaponDrops.filter(drop => {
      if (checkCollision(drop.position, 30, updatedPlayer.position, 30)) {
        // Pick up weapon
        updatedPlayer = {
          ...updatedPlayer,
          currentWeapon: drop.weapon,
          ammo: drop.weapon.maxAmmo,
          maxAmmo: drop.weapon.maxAmmo,
          isReloading: false,
        };
        return false; // Remove the drop
      }
      return true;
    });

    // Check ammo pickup
    updatedAmmoDrops = updatedAmmoDrops.filter(drop => {
      if (checkCollision(drop.position, 24, updatedPlayer.position, 30)) {
        // Pick up ammo
        const newAmmo = Math.min(
          updatedPlayer.ammo + drop.ammoAmount,
          updatedPlayer.maxAmmo
        );
        updatedPlayer = {
          ...updatedPlayer,
          ammo: newAmmo,
        };
        return false; // Remove the drop
      }
      return true;
    });

    // Check health pickup
    updatedHealthDrops = updatedHealthDrops.filter(drop => {
      if (checkCollision(drop.position, 24, updatedPlayer.position, 30)) {
        // Pick up health
        const newHealth = Math.min(
          updatedPlayer.health + drop.healAmount,
          updatedPlayer.maxHealth
        );
        updatedPlayer = {
          ...updatedPlayer,
          health: newHealth,
        };
        return false; // Remove the drop
      }
      return true;
    });

    // Check enemy-player collisions
    let meleeKills = 0;
    let meleeScore = 0;
    const meleeEnemiesHit = new Set<string>();
    const knockbackEnemies = new Map<string, Position>();
    
    if (gameState.isMeleeAttacking) {
      // Explosive melee attack - affects all enemies within range
      const meleeRange = 100;
      updatedEnemies.forEach(enemy => {
        const distance = calculateDistance(enemy.position, updatedPlayer.position);
        if (distance <= meleeRange) {
          meleeEnemiesHit.add(enemy.id);
          
          // Calculate knockback direction
          const dx = enemy.position.x - updatedPlayer.position.x;
          const dy = enemy.position.y - updatedPlayer.position.y;
          const knockbackDistance = Math.sqrt(dx * dx + dy * dy);
          if (knockbackDistance > 0) {
            const knockbackForce = 80; // Knockback distance
            const knockbackX = (dx / knockbackDistance) * knockbackForce;
            const knockbackY = (dy / knockbackDistance) * knockbackForce;
            knockbackEnemies.set(enemy.id, { x: knockbackX, y: knockbackY });
          }
          
          // Explosive damage - decreases with distance
          const maxDamage = 300; // Increased melee damage
          const damageMultiplier = 1 - (distance / meleeRange) * 0.3; // 70-100% damage based on distance
          const explosiveDamage = Math.floor(maxDamage * damageMultiplier);
          
          const newHealth = enemy.health - explosiveDamage;
          if (newHealth <= 0) {
            enemiesToRemove.add(enemy.id);
            meleeKills++;
            const scoreMultiplier = { zombie: 25, runner: 40, tank: 60, boss: 300 }; // Higher bonus for explosive melee
            meleeScore += scoreMultiplier[enemy.type] * gameState.wave;
            
            // Guaranteed ammo drop for explosive kills
            if (shouldDropAmmo(enemy.type) || Math.random() < 0.65) { // 65% chance for explosive kills
              const ammoAmount = getAmmoAmount(enemy.type) + 15; // Bonus ammo
              newAmmoDrops.push({
                id: generateAmmoDropId(),
                position: { 
                  x: enemy.position.x + (Math.random() - 0.5) * 40,
                  y: enemy.position.y + (Math.random() - 0.5) * 40
                },
                ammoAmount,
                timeLeft: 15000,
              });
            }
            
            // Health drops for explosive kills
            if (shouldDropHealth(enemy.type) || Math.random() < 0.40) { // 40% chance for explosive kills
              const healthAmount = getHealthAmount(enemy.type) + 10; // Bonus health
              newHealthDrops.push({
                id: generateHealthDropId(),
                position: { 
                  x: enemy.position.x + (Math.random() - 0.5) * 60,
                  y: enemy.position.y + (Math.random() - 0.5) * 60
                },
                healAmount: healthAmount,
                timeLeft: 18000,
              });
            }
          } else {
            // Damage enemy but don't kill
            const enemyIndex = updatedEnemies.findIndex(e => e.id === enemy.id);
            if (enemyIndex !== -1) {
              updatedEnemies[enemyIndex] = {
                ...updatedEnemies[enemyIndex],
                health: newHealth,
                isHit: true,
              };
            }
          }
        }
      });
    } else {
      // Normal collision damage (when not attacking)
      updatedEnemies.forEach(enemy => {
        if (enemy.type === 'boss') return; // Boss doesn't damage on contact
        if (checkCollision(enemy.position, enemy.size, updatedPlayer.position, 30)) {
          const damage = enemy.type === 'tank' ? 18 : enemy.type === 'runner' ? 10 : 12; // Increased contact damage
          updatedPlayer.health -= damage;
          enemiesToRemove.add(enemy.id);
          playerScreenShake = true;
          
          // Add damage indicator for contact damage
          newDamageIndicators.push({
            id: generateDamageIndicatorId(),
            position: { ...updatedPlayer.position },
            damage: damage,
            timeLeft: 1000,
            velocity: { x: (Math.random() - 0.5) * 2, y: -2 }
          });
        }
      });
    }

    // Update player stats with melee kills
    updatedPlayer.kills += meleeKills;
    updatedPlayer.score += meleeScore;

    // Regenerate melee charges over time (every 10 seconds) or after 6 kills
    const now = Date.now();
    const timeSinceLastCharge = now - updatedPlayer.lastMeleeChargeTime;
    
    if (timeSinceLastCharge > 10000) { // Every 10 seconds
      if (updatedPlayer.meleeCharges < updatedPlayer.maxMeleeCharges) {
        updatedPlayer.meleeCharges = updatedPlayer.maxMeleeCharges; // Full recharge
        updatedPlayer.lastMeleeChargeTime = now;
      }
    }
    updatedEnemies = updatedEnemies.filter(enemy => !enemiesToRemove.has(enemy.id));

    // Apply knockback to enemies
    updatedEnemies = updatedEnemies.map(enemy => {
      if (knockbackEnemies.has(enemy.id)) {
        const knockback = knockbackEnemies.get(enemy.id)!;
        const newPos = {
          x: Math.max(0, Math.min(gameArea.width, enemy.position.x + knockback.x)),
          y: Math.max(0, Math.min(gameArea.height, enemy.position.y + knockback.y))
        };
        return { ...enemy, position: newPos };
      }
      return enemy;
    });

    // Update damage indicators
    let updatedDamageIndicators = [...gameState.damageIndicators, ...newDamageIndicators]
      .map(indicator => ({
        ...indicator,
        position: {
          x: indicator.position.x + indicator.velocity.x,
          y: indicator.position.y + indicator.velocity.y
        },
        timeLeft: indicator.timeLeft - deltaTime * 3 // Disappear 3x faster
      }))
      .filter(indicator => indicator.timeLeft > 0)
      .slice(0, 25); // Limit damage indicators

    // Periodic cleanup - only every 60 frames (1 second at 60fps)
    let cleanupNow = Date.now();
    if (frameCount.current % 60 === 0 || cleanupNow - lastCleanupTime.current > 1000) {
      // Force cleanup of old objects
      updatedBullets.splice(40); // Keep only 40 bullets max
      updatedProjectiles.splice(20); // Keep only 20 projectiles max
      updatedDamageIndicators.splice(15); // Keep only 15 indicators max
      lastCleanupTime.current = cleanupNow;
    }
    // Check if player is dead
    if (updatedPlayer.health <= 0) {
      gameOver();
      return;
    }

    // Spawn new wave if no enemies left
    let newWave = gameState.wave;
    let isBossWaveActive = false;
    let waveDelay = false;
    
    if (updatedEnemies.length === 0) {
      // Add small delay between waves
      if (!gameState.waveStartTime || now - gameState.waveStartTime > 1500) { // 1.5 second delay
        newWave++;
        isBossWaveActive = isBossWave(newWave);
        
        if (isBossWaveActive) {
          // Spawn boss
          const boss = spawnEnemy('boss');
          updatedEnemies.push(boss);
        } else {
          // Normal wave
          const enemyCount = Math.min(getWaveEnemyCount(newWave), 35); // Limit enemies per wave
          
          for (let i = 0; i < enemyCount; i++) {
            const enemyType = getRandomEnemyType(newWave);
            const newEnemy = spawnEnemy(enemyType);
            updatedEnemies.push(newEnemy);
          }
        }
        waveDelay = false;
      } else if (!gameState.waveStartTime) {
        // Start wave delay timer
        waveDelay = true;
      }
    }

    // Limit total enemies on screen
    if (updatedEnemies.length > 40) {
      updatedEnemies = updatedEnemies.slice(0, 40);
    }
    // Update game state
    updateGameState({
      player: updatedPlayer,
      enemies: updatedEnemies,
      bullets: finalBullets,
      projectiles: updatedProjectiles,
      weaponDrops: updatedWeaponDrops,
      ammoDrops: updatedAmmoDrops,
      healthDrops: updatedHealthDrops,
      wave: newWave,
      isBossWave: isBossWaveActive,
      damageIndicators: updatedDamageIndicators,
      waveStartTime: waveDelay && !gameState.waveStartTime ? Date.now() : 
                    (!waveDelay && gameState.waveStartTime ? undefined : gameState.waveStartTime),
      playerScreenShake: playerScreenShake,
    });

    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [gameState, updateGameState, spawnEnemy, gameOver, gameLoopRef]);

  useEffect(() => {
    if (gameState.gameStatus === 'playing') {
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    }

    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [gameLoop, gameState.gameStatus]);
};