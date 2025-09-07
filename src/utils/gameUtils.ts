import { Position, Enemy, Bullet } from '../types/game';
import type { Weapon, WeaponDrop } from '../types/game';

let enemyIdCounter = 0;
let bulletIdCounter = 0;
let weaponDropIdCounter = 0;
let ammoDropIdCounter = 0;
let projectileIdCounter = 0;
let healthDropIdCounter = 0;
let damageIndicatorIdCounter = 0;

export const generateEnemyId = (): string => `enemy_${++enemyIdCounter}`;
export const generateBulletId = (): string => `bullet_${++bulletIdCounter}`;
export const generateWeaponDropId = (): string => `weaponDrop_${++weaponDropIdCounter}`;
export const generateAmmoDropId = (): string => `ammoDrop_${++ammoDropIdCounter}`;
export const generateProjectileId = (): string => `projectile_${++projectileIdCounter}`;
export const generateHealthDropId = (): string => `healthDrop_${++healthDropIdCounter}`;
export const generateDamageIndicatorId = (): string => `damageIndicator_${++damageIndicatorIdCounter}`;

export const WEAPONS: { [key: string]: Weapon } = {
  pistol: {
    id: 'pistol',
    name: 'Pistola',
    damage: 35, // Increased from 25
    maxAmmo: 12,
    reloadTime: 800,
    fireRate: 250, // Faster fire rate
    range: 500, // Shorter range
    bulletSpeed: 12,
    color: '#fbbf24',
    icon: '🔫',
  },
  rifle: {
    id: 'rifle',
    name: 'Rifle de Asalto',
    damage: 45, // Increased from 40
    maxAmmo: 30,
    reloadTime: 1200,
    fireRate: 120, // Faster fire rate
    range: 700, // Reduced range
    bulletSpeed: 18,
    color: '#ef4444',
    icon: '⚡',
  },
  sniper: {
    id: 'sniper',
    name: 'Rifle de Francotirador',
    damage: 200, // Increased from 180
    maxAmmo: 6, // Reduced ammo
    reloadTime: 2000,
    fireRate: 800, // Slower fire rate
    range: 1200,
    bulletSpeed: 25,
    color: '#8b5cf6',
    icon: '🎯',
  },
  shotgun: {
    id: 'shotgun',
    name: 'Escopeta',
    damage: 60, // Reduced per pellet
    maxAmmo: 8,
    reloadTime: 1500,
    fireRate: 500, // Faster fire rate
    range: 300, // Shorter range
    bulletSpeed: 15,
    color: '#f97316',
    icon: '💥',
  },
  machinegun: {
    id: 'machinegun',
    name: 'Ametralladora',
    damage: 25, // Reduced from 30
    maxAmmo: 100,
    reloadTime: 3000,
    fireRate: 60, // Faster fire rate
    range: 600, // Reduced range
    bulletSpeed: 16,
    color: '#10b981',
    icon: '🔥',
  }
};

export const calculateDistance = (pos1: Position, pos2: Position): number => {
  const dx = pos2.x - pos1.x;
  const dy = pos2.y - pos1.y;
  return Math.sqrt(dx * dx + dy * dy);
};

export const checkCollision = (pos1: Position, size1: number, pos2: Position, size2: number): boolean => {
  const distance = calculateDistance(pos1, pos2);
  return distance < (size1 + size2) / 2;
};

export const moveTowards = (from: Position, to: Position, speed: number): Position => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  if (distance === 0) return from;
  
  return {
    x: from.x + (dx / distance) * speed,
    y: from.y + (dy / distance) * speed,
  };
};

export const isPositionInBounds = (position: Position, bounds: { width: number; height: number }): boolean => {
  return position.x >= 0 && position.x <= bounds.width && position.y >= 0 && position.y <= bounds.height;
};

export const clampPosition = (position: Position, bounds: { width: number; height: number }): Position => {
  return {
    x: Math.max(30, Math.min(bounds.width - 30, position.x)),
    y: Math.max(30, Math.min(bounds.height - 30, position.y)),
  };
};

export const getEnemyColor = (type: Enemy['type']): string => {
  switch (type) {
    case 'zombie': return '#000000';
    case 'runner': return '#d97706';
    case 'tank': return '#a78bfa';
    case 'boss': return '#dc2626';
    default: return '#64748b';
  }
};

export const getWaveEnemyCount = (wave: number): number => {
  return Math.min(8 + Math.floor(wave * 2.2), 35); // Reduced enemy count
};

export const isBossWave = (wave: number): boolean => {
  return wave % 7 === 0;
};

export const getRandomEnemyType = (wave: number): Enemy['type'] => {
  const rand = Math.random();
  
  if (wave < 3) {
    return rand < 0.8 ? 'zombie' : 'runner';
  } else if (wave < 5) {
    if (rand < 0.5) return 'zombie';
    if (rand < 0.85) return 'runner';
    return 'tank';
  } else {
    if (rand < 0.2) return 'zombie';
    if (rand < 0.6) return 'runner';
    return 'tank';
  }
};

export const shouldDropWeapon = (enemyType: Enemy['type']): boolean => {
  const dropChances = {
    zombie: 0.05,  // 5%
    runner: 0.08,  // 8%
    tank: 0.15     // 15%
  };
  return Math.random() < dropChances[enemyType];
};

export const shouldDropAmmo = (enemyType: Enemy['type']): boolean => {
  const dropChances = {
    zombie: 0.50,  // 50%
    runner: 0.60,  // 60%
    tank: 0.70     // 70%
  };
  return Math.random() < dropChances[enemyType];
};

export const shouldDropHealth = (enemyType: Enemy['type']): boolean => {
  const dropChances = {
    zombie: 0.25,  // 25%
    runner: 0.35,  // 35%
    tank: 0.45     // 45%
  };
  return Math.random() < dropChances[enemyType];
};

export const getHealthAmount = (enemyType: Enemy['type']): number => {
  const healthAmounts = {
    zombie: Math.floor(Math.random() * 15) + 10,   // 10-24 HP
    runner: Math.floor(Math.random() * 20) + 15,   // 15-34 HP
    tank: Math.floor(Math.random() * 25) + 20      // 20-44 HP
  };
  return healthAmounts[enemyType];
};

export const getAmmoAmount = (enemyType: Enemy['type']): number => {
  const ammoAmounts = {
    zombie: Math.floor(Math.random() * 15) + 10,   // 10-24 balas
    runner: Math.floor(Math.random() * 20) + 15,   // 15-34 balas
    tank: Math.floor(Math.random() * 30) + 25      // 25-54 balas
  };
  return ammoAmounts[enemyType];
};

export const getRandomWeapon = (wave: number): Weapon => {
  const availableWeapons = ['pistol', 'rifle'];
  
  if (wave >= 3) availableWeapons.push('shotgun');
  if (wave >= 5) availableWeapons.push('sniper');
  if (wave >= 8) availableWeapons.push('machinegun');
  
  const randomWeaponId = availableWeapons[Math.floor(Math.random() * availableWeapons.length)];
  return WEAPONS[randomWeaponId];
};

export const getWeaponByNumber = (num: number): Weapon | null => {
  const weaponKeys = Object.keys(WEAPONS);
  const weaponKey = weaponKeys[num - 1];
  return weaponKey ? WEAPONS[weaponKey] : null;
};