export type GameStatus = 'playing' | 'game_over' | 'win' | 'level_transition';

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  integrity: number; // 0-100
  facingLeft: boolean;
  burstCooldown: number; // 0-8
  isBursting: boolean;
  burstRadius: number; // 0-160
}

export interface Enemy {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  baseSpeed: number;
  cooldown: number; // for player damage
}

export interface Platform {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Token {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  collected: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // 1 to 0
  color: string;
}

export interface GameStats {
  score: number;
  tokensCollected: number;
  timePlayed: number;
  levelReached: number;
  totalTokens: number;
}

export interface GameState {
  level: number;
  status: GameStatus;
  player: Player;
  platforms: Platform[];
  enemies: Enemy[];
  tokens: Token[];
  particles: Particle[];
  camera: { x: number; y: number };
  stats: GameStats;
  levelTransitionTimer: number;
  time: number;
}

// Physics Constants
const GRAVITY = 900;
const JUMP_FORCE = -480;
const PLAYER_ACCEL = 1200;
const PLAYER_FRICTION = 800;
const MAX_RUN_SPEED = 220;
const BURST_COOLDOWN_MAX = 8;
const ENEMY_CHASE_DIST = 300;
const LEVEL_WIDTH = 3200;
const CANVAS_WIDTH = window.innerWidth;
const CANVAS_HEIGHT = window.innerHeight;

let nextEnemyId = 1;
let nextTokenId = 1;

export function createLevel(levelNumber: number, existingStats?: GameStats): GameState {
  const platforms: Platform[] = [];
  
  // Ground platform
  platforms.push({
    x: 0,
    y: CANVAS_HEIGHT * 0.9,
    width: LEVEL_WIDTH,
    height: CANVAS_HEIGHT * 0.1
  });

  const enemies: Enemy[] = [];
  const tokens: Token[] = [];
  
  const numEnemies = 3 + levelNumber * 2;
  const baseEnemySpeed = levelNumber * 28 + 60;
  
  // Generate random platforms
  const numPlatforms = 8 + levelNumber * 2;
  let lastX = 200;
  
  for (let i = 0; i < numPlatforms; i++) {
    const pWidth = Math.max(100, 300 - levelNumber * 30);
    const pHeight = 20;
    const gap = 100 + Math.random() * (levelNumber * 50);
    lastX += pWidth + gap;
    
    if (lastX > LEVEL_WIDTH - 300) break;
    
    const pY = CANVAS_HEIGHT * 0.9 - 100 - Math.random() * 250;
    
    platforms.push({
      x: lastX - pWidth,
      y: pY,
      width: pWidth,
      height: pHeight
    });
    
    // Maybe spawn token
    if (tokens.length < 5 && Math.random() > 0.3) {
      tokens.push({
        id: nextTokenId++,
        x: lastX - pWidth / 2 - 9,
        y: pY - 30,
        width: 18,
        height: 18,
        collected: false
      });
    }
    
    // Maybe spawn enemy
    if (enemies.length < numEnemies && Math.random() > 0.4) {
      enemies.push({
        id: nextEnemyId++,
        x: lastX - pWidth / 2 - 10,
        y: pY - 20,
        width: 20,
        height: 20,
        vx: (Math.random() > 0.5 ? 1 : -1) * baseEnemySpeed,
        baseSpeed: baseEnemySpeed,
        cooldown: 0
      });
    }
  }

  // Ensure 5 tokens
  while (tokens.length < 5) {
    const p = platforms[Math.floor(Math.random() * (platforms.length - 1)) + 1];
    tokens.push({
      id: nextTokenId++,
      x: p.x + p.width / 2 - 9,
      y: p.y - 30,
      width: 18,
      height: 18,
      collected: false
    });
  }

  return {
    level: levelNumber,
    status: 'playing',
    player: {
      x: 100,
      y: CANVAS_HEIGHT * 0.9 - 32,
      vx: 0,
      vy: 0,
      width: 24,
      height: 32,
      integrity: 100,
      facingLeft: false,
      burstCooldown: 0,
      isBursting: false,
      burstRadius: 0
    },
    platforms,
    enemies,
    tokens,
    particles: [],
    camera: { x: 0, y: 0 },
    stats: existingStats || {
      score: 0,
      tokensCollected: 0,
      timePlayed: 0,
      levelReached: 1,
      totalTokens: 0
    },
    levelTransitionTimer: 0,
    time: 0
  };
}

export function updateGame(state: GameState, dt: number, keys: Set<string>): void {
  if (state.status !== 'playing' && state.status !== 'level_transition') return;
  
  if (state.status === 'playing') {
    state.stats.timePlayed += dt;
  }
  state.time += dt;

  if (state.status === 'level_transition') {
    state.levelTransitionTimer -= dt;
    if (state.levelTransitionTimer <= 0) {
      if (state.level >= 3) {
        state.status = 'win';
      } else {
        const nextLevel = createLevel(state.level + 1, state.stats);
        Object.assign(state, nextLevel);
      }
    }
    return;
  }

  const p = state.player;
  
  // Burst logic
  if (p.burstCooldown > 0) {
    p.burstCooldown = Math.max(0, p.burstCooldown - dt);
  }
  
  if (keys.has('q') && p.burstCooldown <= 0 && !p.isBursting) {
    p.isBursting = true;
    p.burstRadius = 0;
    p.burstCooldown = BURST_COOLDOWN_MAX;
  }

  if (p.isBursting) {
    p.burstRadius += (160 / 0.4) * dt;
    if (p.burstRadius >= 160) {
      p.isBursting = false;
    }
    
    // Kill enemies
    state.enemies = state.enemies.filter(e => {
      const dx = (e.x + e.width/2) - (p.x + p.width/2);
      const dy = (e.y + e.height/2) - (p.y + p.height/2);
      const dist = Math.sqrt(dx*dx + dy*dy);
      
      if (dist <= p.burstRadius) {
        state.stats.score += 50;
        // Spawn particles
        for(let i=0; i<20; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 50 + Math.random() * 150;
          state.particles.push({
            x: e.x + e.width/2,
            y: e.y + e.height/2,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            color: '#00ff88'
          });
        }
        return false;
      }
      return true;
    });
  }

  // Player input
  let moveDir = 0;
  if (keys.has('a') || keys.has('ArrowLeft')) moveDir -= 1;
  if (keys.has('d') || keys.has('ArrowRight')) moveDir += 1;

  if (moveDir !== 0) {
    p.vx += moveDir * PLAYER_ACCEL * dt;
    p.facingLeft = moveDir < 0;
  } else {
    if (p.vx > 0) p.vx = Math.max(0, p.vx - PLAYER_FRICTION * dt);
    if (p.vx < 0) p.vx = Math.min(0, p.vx + PLAYER_FRICTION * dt);
  }

  p.vx = Math.max(-MAX_RUN_SPEED, Math.min(MAX_RUN_SPEED, p.vx));
  
  // Apply gravity
  p.vy += GRAVITY * dt;

  let isGrounded = false;
  
  // Move X
  p.x += p.vx * dt;
  p.x = Math.max(0, Math.min(LEVEL_WIDTH - p.width, p.x));

  // Move Y
  p.y += p.vy * dt;

  // Collisions
  for (const plat of state.platforms) {
    // Only top collision
    if (
      p.vy > 0 &&
      p.y + p.height - p.vy * dt <= plat.y && // was above before
      p.y + p.height >= plat.y && // now below
      p.x + p.width > plat.x && // horizontally within
      p.x < plat.x + plat.width
    ) {
      p.y = plat.y - p.height;
      p.vy = 0;
      isGrounded = true;
    }
  }

  if (isGrounded && (keys.has('w') || keys.has(' ') || keys.has('ArrowUp'))) {
    p.vy = JUMP_FORCE;
  }

  // Update enemies
  for (const e of state.enemies) {
    if (e.cooldown > 0) e.cooldown -= dt;
    
    // Aggro
    const distToPlayer = Math.abs((p.x + p.width/2) - (e.x + e.width/2));
    const isAggro = distToPlayer < ENEMY_CHASE_DIST && Math.abs(p.y - e.y) < 100;
    
    const speed = isAggro ? e.baseSpeed * 1.5 : e.baseSpeed;
    
    if (isAggro) {
      e.vx = p.x < e.x ? -speed : speed;
    } else {
      e.vx = Math.sign(e.vx || 1) * speed;
    }

    e.x += e.vx * dt;

    // Platform edge detection
    let onPlatform = false;
    for (const plat of state.platforms) {
      if (
        e.y + e.height === plat.y &&
        e.x + e.width > plat.x &&
        e.x < plat.x + plat.width
      ) {
        onPlatform = true;
        // Edge check
        if (e.x < plat.x || e.x + e.width > plat.x + plat.width) {
          if (!isAggro) {
            e.vx *= -1;
            e.x += e.vx * dt;
          }
        }
        break;
      }
    }
    
    if (e.x <= 0 || e.x + e.width >= LEVEL_WIDTH) {
      e.vx *= -1;
    }

    // Player contact
    if (e.cooldown <= 0 &&
        p.x < e.x + e.width && p.x + p.width > e.x &&
        p.y < e.y + e.height && p.y + p.height > e.y) {
      
      p.integrity -= 18;
      e.cooldown = 1.2;
      
      // Damage particles
      for(let i=0; i<5; i++) {
        state.particles.push({
          x: p.x + p.width/2,
          y: p.y + p.height/2,
          vx: (Math.random() - 0.5) * 200,
          vy: (Math.random() - 0.5) * 200,
          life: 1,
          color: '#ff0000'
        });
      }

      if (p.integrity <= 0) {
        state.status = 'game_over';
      }
    }
  }

  // Update tokens
  let uncollectedTokens = 0;
  for (const t of state.tokens) {
    if (!t.collected) {
      if (p.x < t.x + t.width && p.x + p.width > t.x &&
          p.y < t.y + t.height && p.y + p.height > t.y) {
        t.collected = true;
        state.stats.score += 100;
        state.stats.tokensCollected++;
        state.stats.totalTokens++;
        
        // Token particles
        for(let i=0; i<8; i++) {
          const angle = Math.random() * Math.PI * 2;
          state.particles.push({
            x: t.x + t.width/2,
            y: t.y + t.height/2,
            vx: Math.cos(angle) * 100,
            vy: Math.sin(angle) * 100,
            life: 1,
            color: '#00ffcc'
          });
        }
      } else {
        uncollectedTokens++;
      }
    }
  }

  // Level complete?
  if (uncollectedTokens === 0 && state.status === 'playing') {
    state.stats.score += 500;
    state.stats.levelReached = state.level;
    state.status = 'level_transition';
    state.levelTransitionTimer = 1.5;
  }

  // Particles
  for (const part of state.particles) {
    part.x += part.vx * dt;
    part.y += part.vy * dt;
    part.life -= dt * 2;
  }
  state.particles = state.particles.filter(p => p.life > 0);

  // Camera
  const targetCamX = p.x - window.innerWidth / 2;
  state.camera.x += (targetCamX - state.camera.x) * 5 * dt;
  state.camera.x = Math.max(0, Math.min(LEVEL_WIDTH - window.innerWidth, state.camera.x));
  state.camera.y = 0; // Fixed vertical
}

export function drawGame(ctx: CanvasRenderingContext2D, state: GameState, canvasWidth: number, canvasHeight: number) {
  // Background
  const grad = ctx.createLinearGradient(0, 0, 0, canvasHeight);
  grad.addColorStop(0, '#020a05');
  grad.addColorStop(1, '#05140a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  // Frequency lines
  ctx.strokeStyle = 'rgba(0, 255, 136, 0.03)';
  ctx.lineWidth = 1;
  const timeOffset = (state.time * 50) % 100;
  for(let i = 0; i < canvasWidth + 100; i += 100) {
    ctx.beginPath();
    ctx.moveTo(i - timeOffset, 0);
    ctx.lineTo(i - timeOffset, canvasHeight);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(-state.camera.x, -state.camera.y);

  // Platforms
  for (const plat of state.platforms) {
    ctx.fillStyle = '#0a1a0a';
    ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
    
    // Top edge
    ctx.fillStyle = '#00ff88';
    ctx.fillRect(plat.x, plat.y, plat.width, 2);
    
    // Side edges
    ctx.fillStyle = 'rgba(0, 255, 136, 0.3)';
    ctx.fillRect(plat.x, plat.y, 1, plat.height);
    ctx.fillRect(plat.x + plat.width - 1, plat.y, 1, plat.height);
    
    // Dots
    ctx.fillStyle = '#00ff88';
    ctx.fillRect(plat.x - 2, plat.y - 1, 4, 4);
    ctx.fillRect(plat.x + plat.width - 2, plat.y - 1, 4, 4);
  }

  // Tokens
  const tokenGlow = Math.abs(Math.sin(state.time * 3)) * 10 + 5;
  for (const t of state.tokens) {
    if (t.collected) continue;
    
    ctx.strokeStyle = '#00ffcc';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#00ffcc';
    ctx.shadowBlur = tokenGlow;
    ctx.strokeRect(t.x, t.y, t.width, t.height);
    
    ctx.beginPath();
    ctx.moveTo(t.x + 2, t.y + t.height/2);
    ctx.lineTo(t.x + 6, t.y + 4);
    ctx.lineTo(t.x + 12, t.y + t.height - 4);
    ctx.lineTo(t.x + t.width - 2, t.y + t.height/2);
    ctx.stroke();
    
    ctx.shadowBlur = 0;
  }

  // Enemies
  for (const e of state.enemies) {
    ctx.fillStyle = '#ff0000';
    ctx.shadowColor = '#ff0000';
    ctx.shadowBlur = 10;
    
    if (Math.random() > 0.2) {
      ctx.fillRect(e.x, e.y, e.width, e.height);
      
      ctx.fillStyle = '#880000';
      ctx.shadowBlur = 0;
      for(let i=0; i<3; i++) {
        ctx.fillRect(
          e.x + Math.random() * (e.width - 4),
          e.y + Math.random() * (e.height - 4),
          4, 4
        );
      }
    }
    
    // Antenna
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(e.x + e.width/2, e.y);
    ctx.lineTo(e.x + e.width/2, e.y - 5);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Particles
  for (const p of state.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life;
    ctx.fillRect(p.x, p.y, 3, 3);
  }
  ctx.globalAlpha = 1;

  // Player
  const p = state.player;
  if (p.integrity > 0) {
    ctx.fillStyle = '#00ff88';
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 15;
    
    ctx.fillRect(p.x + 4, p.y + 8, p.width - 8, p.height - 8); // Body
    ctx.beginPath();
    ctx.arc(p.x + p.width/2, p.y + 4, 6, 0, Math.PI * 2); // Head
    ctx.fill();
    ctx.shadowBlur = 0;

    // Burst visual
    if (p.isBursting) {
      ctx.strokeStyle = '#00ff88';
      ctx.lineWidth = 3 * (1 - p.burstRadius / 160);
      ctx.beginPath();
      ctx.arc(p.x + p.width/2, p.y + p.height/2, p.burstRadius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();

  // HUD
  ctx.font = '11px "Share Tech Mono"';
  ctx.fillStyle = '#00ff88';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  
  // Top Left
  ctx.font = '24px "Share Tech Mono"';
  ctx.fillText('SIGNAL', 20, 20);
  ctx.font = '11px "Share Tech Mono"';
  ctx.fillText('FM 67.3', 100, 28);
  
  ctx.fillText('SIGNAL INTEGRITY', 20, 55);
  ctx.strokeStyle = '#00ff88';
  ctx.strokeRect(20, 70, 100, 10);
  ctx.fillRect(20, 70, Math.max(0, p.integrity), 10);

  // Top Right
  ctx.textAlign = 'right';
  ctx.fillText(`LEVEL ${state.level} / 3`, canvasWidth - 20, 20);
  ctx.fillText(`SCORE: ${state.stats.score.toString().padStart(5, '0')}`, canvasWidth - 20, 40);
  
  const tokensOnLevel = state.tokens.filter(t => t.collected).length;
  ctx.fillText(`TOKENS: ${tokensOnLevel} / 5`, canvasWidth - 20, 60);
  
  for(let i=0; i<5; i++) {
    if (i < tokensOnLevel) {
      ctx.fillRect(canvasWidth - 80 + i * 12, 75, 8, 8);
    } else {
      ctx.strokeRect(canvasWidth - 80 + i * 12, 75, 8, 8);
    }
  }

  // Bottom Left
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  const cooldownText = p.burstCooldown > 0 ? `(${Math.ceil(p.burstCooldown)}s)` : 'READY';
  ctx.fillText(`Q - SIGNAL BURST ${cooldownText}`, 20, canvasHeight - 40);
  ctx.strokeRect(20, canvasHeight - 30, 100, 6);
  ctx.fillRect(20, canvasHeight - 30, 100 * (1 - p.burstCooldown / BURST_COOLDOWN_MAX), 6);

  // Bottom Right
  ctx.textAlign = 'right';
  ctx.fillText(`JAMMER FREQ: ${state.level * 22 + 45}hz`, canvasWidth - 20, canvasHeight - 20);

  // Level transition flash
  if (state.status === 'level_transition') {
    ctx.fillStyle = `rgba(0, 255, 136, ${state.levelTransitionTimer / 1.5})`;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '48px "Share Tech Mono"';
    ctx.fillText('FREQUENCIES SECURED', canvasWidth/2, canvasHeight/2);
  }
}
