export type GameStatus = 'playing' | 'game_over' | 'win' | 'level_transition';

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  integrity: number;
  facingLeft: boolean;
  grounded: boolean;
  burstCooldown: number;
  isBursting: boolean;
  burstRadius: number;
  burstOpacity: number;
  damageCooldown: number;
}

export interface Enemy {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  baseSpeed: number;
  cooldown: number;
  platformIndex: number; // which platform this enemy patrols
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
  life: number;
  color: string;
  size: number;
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

// Physics
const GRAVITY = 920;
const JUMP_FORCE = -490;
const PLAYER_ACCEL = 2200;
const PLAYER_FRICTION_GROUND = 3600; // High = stops fast, tight feel
const PLAYER_FRICTION_AIR = 350;     // Low = maintains momentum in air
const MAX_RUN_SPEED = 230;
const BURST_COOLDOWN_MAX = 8;
const BURST_RADIUS_MAX = 160;
const ENEMY_CHASE_DIST = 280;
const LEVEL_WIDTH = 3200;
const TOKEN_SIZE = 18;
const ENEMY_W = 22;
const ENEMY_H = 22;

let nextEnemyId = 1;
let nextTokenId = 1;

// ─── Level layouts ──────────────────────────────────────────────────────────
// Platforms defined as [x, width, yOffset] where yOffset is pixels above ground
// Tokens defined as platformIndex (token placed centered on top of that platform)
// Enemies defined as [platformIndex, facing] (-1 = left, 1 = right)

function buildPlatforms(groundY: number, defs: Array<[number, number, number]>): Platform[] {
  const ground: Platform = { x: 0, y: groundY, width: LEVEL_WIDTH, height: 60 };
  const rest = defs.map(([x, w, yOff]) => ({
    x,
    y: groundY - yOff,
    width: w,
    height: 16,
  }));
  return [ground, ...rest];
}

function buildTokens(platforms: Platform[], platformIndices: number[]): Token[] {
  return platformIndices.map((pi) => {
    const p = platforms[pi];
    return {
      id: nextTokenId++,
      x: p.x + p.width / 2 - TOKEN_SIZE / 2,
      y: p.y - TOKEN_SIZE - 6,
      width: TOKEN_SIZE,
      height: TOKEN_SIZE,
      collected: false,
    };
  });
}

function buildEnemies(
  platforms: Platform[],
  defs: Array<[number, number]>, // [platformIndex, facing]
  baseSpeed: number
): Enemy[] {
  return defs.map(([pi, facing]) => {
    const plat = platforms[pi];
    return {
      id: nextEnemyId++,
      x: plat.x + plat.width / 2 - ENEMY_W / 2,
      y: plat.y - ENEMY_H,
      width: ENEMY_W,
      height: ENEMY_H,
      vx: facing * baseSpeed,
      baseSpeed,
      cooldown: 0,
      platformIndex: pi,
    };
  });
}

function getLevelData(
  levelNumber: number,
  groundY: number
): { platDefs: Array<[number, number, number]>; tokenPlatforms: number[]; enemyDefs: Array<[number, number]> } {
  if (levelNumber === 1) {
    // Easy: wide platforms, small gaps, gentle rises. Player starts at x=100 on ground.
    // Platform indices: 0=ground, 1..N = rest
    const platDefs: Array<[number, number, number]> = [
      // [x,   width, yAboveGround]
      [150,  220,  95],   // 1 - first step
      [430,  200,  150],  // 2
      [680,  240,  95],   // 3 - back down a bit
      [980,  200,  165],  // 4
      [1230, 220,  115],  // 5
      [1510, 200,  175],  // 6
      [1760, 240,  115],  // 7
      [2040, 200,  170],  // 8
      [2290, 220,  110],  // 9
      [2560, 200,  165],  // 10
      [2820, 240,  115],  // 11
    ];
    const tokenPlatforms = [1, 3, 5, 7, 10]; // 1-indexed within platDefs → actual indices 1..11
    const enemyDefs: Array<[number, number]> = [
      [2, 1], [4, -1], [6, 1], [8, -1], [10, 1],
    ];
    return { platDefs, tokenPlatforms, enemyDefs };
  } else if (levelNumber === 2) {
    const platDefs: Array<[number, number, number]> = [
      [120,  180,  100],  // 1
      [360,  160,  175],  // 2
      [580,  180,  110],  // 3
      [820,  160,  185],  // 4
      [1040, 170,  120],  // 5
      [1270, 155,  190],  // 6
      [1490, 170,  125],  // 7
      [1720, 155,  195],  // 8
      [1940, 170,  130],  // 9
      [2180, 155,  200],  // 10
      [2400, 170,  135],  // 11
      [2640, 155,  195],  // 12
      [2870, 170,  130],  // 13
    ];
    const tokenPlatforms = [2, 4, 6, 9, 12];
    const enemyDefs: Array<[number, number]> = [
      [1, 1], [3, -1], [5, 1], [7, -1], [9, 1], [11, -1], [13, 1],
    ];
    return { platDefs, tokenPlatforms, enemyDefs };
  } else {
    // Level 3: harder but still reachable
    const platDefs: Array<[number, number, number]> = [
      [100,  155,  105],  // 1
      [325,  130,  180],  // 2
      [530,  140,  115],  // 3
      [740,  130,  190],  // 4
      [950,  140,  125],  // 5
      [1155, 130,  195],  // 6
      [1360, 140,  130],  // 7
      [1565, 130,  195],  // 8
      [1770, 140,  130],  // 9
      [1975, 130,  200],  // 10
      [2180, 140,  135],  // 11
      [2390, 130,  200],  // 12
      [2600, 140,  135],  // 13
      [2810, 130,  200],  // 14
      [3010, 140,  135],  // 15
    ];
    const tokenPlatforms = [2, 5, 8, 11, 14];
    const enemyDefs: Array<[number, number]> = [
      [1, 1], [3, -1], [5, 1], [7, -1], [9, 1], [11, -1], [13, 1], [15, -1],
    ];
    return { platDefs, tokenPlatforms, enemyDefs };
  }
}

export function createLevel(levelNumber: number, existingStats?: GameStats): GameState {
  nextEnemyId = 1;
  nextTokenId = 1;

  const canvasH = window.innerHeight;
  const groundY = Math.floor(canvasH * 0.86);

  const baseSpeed = levelNumber * 28 + 62;
  const { platDefs, tokenPlatforms, enemyDefs } = getLevelData(levelNumber, groundY);

  const platforms = buildPlatforms(groundY, platDefs);
  // tokenPlatforms values are 1-based indices into platDefs, map to actual platform array (which has ground at 0)
  const tokens = buildTokens(platforms, tokenPlatforms.map((i) => i)); // already correct: platDefs index+1 = platform index (ground=0)
  const enemies = buildEnemies(platforms, enemyDefs, baseSpeed);

  return {
    level: levelNumber,
    status: 'playing',
    player: {
      x: 80,
      y: groundY - 32,
      vx: 0,
      vy: 0,
      width: 20,
      height: 32,
      integrity: 100,
      facingLeft: false,
      grounded: true,
      burstCooldown: 0,
      isBursting: false,
      burstRadius: 0,
      burstOpacity: 0,
      damageCooldown: 0,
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
      totalTokens: 0,
    },
    levelTransitionTimer: 0,
    time: 0,
  };
}

// ─── Update ──────────────────────────────────────────────────────────────────

export function updateGame(state: GameState, dt: number, keys: Set<string>): void {
  if (state.status !== 'playing' && state.status !== 'level_transition') return;

  if (state.status === 'playing') state.stats.timePlayed += dt;
  state.time += dt;

  // Level transition countdown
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

  // ── Signal Burst ──
  if (p.burstCooldown > 0) p.burstCooldown = Math.max(0, p.burstCooldown - dt);

  if (keys.has('q') && p.burstCooldown <= 0 && !p.isBursting) {
    p.isBursting = true;
    p.burstRadius = 0;
    p.burstOpacity = 1;
    p.burstCooldown = BURST_COOLDOWN_MAX;
  }

  if (p.isBursting) {
    p.burstRadius += (BURST_RADIUS_MAX / 0.38) * dt;
    p.burstOpacity = Math.max(0, 1 - p.burstRadius / BURST_RADIUS_MAX);
    if (p.burstRadius >= BURST_RADIUS_MAX) {
      p.isBursting = false;
      p.burstRadius = 0;
    }
    state.enemies = state.enemies.filter((e) => {
      const dx = e.x + e.width / 2 - (p.x + p.width / 2);
      const dy = e.y + e.height / 2 - (p.y + p.height / 2);
      if (Math.sqrt(dx * dx + dy * dy) <= p.burstRadius) {
        state.stats.score += 50;
        spawnParticles(state, e.x + e.width / 2, e.y + e.height / 2, 20, '#00ff88', 180);
        return false;
      }
      return true;
    });
  }

  // ── Player movement ──
  let moveDir = 0;
  if (keys.has('a') || keys.has('arrowleft')) moveDir -= 1;
  if (keys.has('d') || keys.has('arrowright')) moveDir += 1;

  if (moveDir !== 0) {
    p.vx += moveDir * PLAYER_ACCEL * dt;
    p.facingLeft = moveDir < 0;
  } else {
    // Friction: high on ground, low in air
    const friction = p.grounded ? PLAYER_FRICTION_GROUND : PLAYER_FRICTION_AIR;
    if (p.vx > 0) p.vx = Math.max(0, p.vx - friction * dt);
    else if (p.vx < 0) p.vx = Math.min(0, p.vx + friction * dt);
  }
  p.vx = Math.max(-MAX_RUN_SPEED, Math.min(MAX_RUN_SPEED, p.vx));

  // ── Physics: gravity then move ──
  p.vy += GRAVITY * dt;

  // Store bottom BEFORE moving Y (for swept collision)
  const prevBottom = p.y + p.height;
  const prevTop = p.y;

  // Move X
  p.x += p.vx * dt;
  p.x = Math.max(0, Math.min(LEVEL_WIDTH - p.width, p.x));

  // Move Y
  p.y += p.vy * dt;

  // ── Platform collision ──
  let isGrounded = false;
  const playerBottom = p.y + p.height;
  const playerLeft = p.x;
  const playerRight = p.x + p.width;

  for (const plat of state.platforms) {
    // Horizontal overlap
    if (playerRight <= plat.x || playerLeft >= plat.x + plat.width) continue;

    // TOP surface landing: was above platform top (or within 2px), now at or below, moving downward
    if (p.vy >= 0 && prevBottom <= plat.y + 2 && playerBottom >= plat.y) {
      p.y = plat.y - p.height;
      p.vy = 0;
      isGrounded = true;
      break;
    }

    // CEILING: rising into platform bottom
    if (p.vy < 0 && prevTop >= plat.y + plat.height - 2 && p.y <= plat.y + plat.height) {
      p.y = plat.y + plat.height;
      p.vy = 0;
    }
  }

  p.grounded = isGrounded;

  // Jump — must be grounded, fire on fresh press (not held)
  if (isGrounded && (keys.has('w') || keys.has(' ') || keys.has('arrowup'))) {
    p.vy = JUMP_FORCE;
    p.grounded = false;
  }

  // Damage cooldown
  if (p.damageCooldown > 0) p.damageCooldown -= dt;

  // ── Enemies ──
  for (const e of state.enemies) {
    if (e.cooldown > 0) e.cooldown -= dt;

    const plat = state.platforms[e.platformIndex];
    if (!plat) continue;

    // Snap enemy to platform top
    e.y = plat.y - e.height;

    const dxToPlayer = p.x + p.width / 2 - (e.x + e.width / 2);
    const dyToPlayer = Math.abs(p.y - e.y);
    const isAggro = Math.abs(dxToPlayer) < ENEMY_CHASE_DIST && dyToPlayer < 150;

    const speed = isAggro ? e.baseSpeed * 1.4 : e.baseSpeed;

    if (isAggro) {
      e.vx = dxToPlayer > 0 ? speed : -speed;
    } else {
      e.vx = Math.sign(e.vx || 1) * speed;
    }

    e.x += e.vx * dt;

    // Reverse at platform edges
    const atLeftEdge = e.x < plat.x;
    const atRightEdge = e.x + e.width > plat.x + plat.width;
    if (atLeftEdge) { e.x = plat.x; e.vx = Math.abs(e.vx); }
    if (atRightEdge) { e.x = plat.x + plat.width - e.width; e.vx = -Math.abs(e.vx); }

    // Player contact damage
    if (
      p.damageCooldown <= 0 &&
      playerRight > e.x && playerLeft < e.x + e.width &&
      p.y + p.height > e.y && p.y < e.y + e.height
    ) {
      p.integrity -= 18;
      p.damageCooldown = 1.3;
      spawnParticles(state, p.x + p.width / 2, p.y + p.height / 2, 6, '#ff2200', 120);
      if (p.integrity <= 0) {
        p.integrity = 0;
        state.status = 'game_over';
      }
    }
  }

  // ── Tokens ──
  let uncollected = 0;
  for (const t of state.tokens) {
    if (t.collected) continue;
    uncollected++;
    if (
      playerRight > t.x && playerLeft < t.x + t.width &&
      p.y + p.height > t.y && p.y < t.y + t.height
    ) {
      t.collected = true;
      uncollected--;
      state.stats.score += 100;
      state.stats.tokensCollected++;
      state.stats.totalTokens++;
      spawnParticles(state, t.x + t.width / 2, t.y + t.height / 2, 10, '#00ffcc', 100);
    }
  }

  if (uncollected === 0 && state.status === 'playing') {
    state.stats.score += 500;
    state.stats.levelReached = state.level;
    state.status = 'level_transition';
    state.levelTransitionTimer = 1.8;
  }

  // ── Particles ──
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 200 * dt; // gravity on particles
    pt.life -= dt * 2.2;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  // ── Camera: smooth follow ──
  const targetCamX = p.x + p.width / 2 - window.innerWidth / 2;
  state.camera.x += (targetCamX - state.camera.x) * Math.min(1, 8 * dt);
  state.camera.x = Math.max(0, Math.min(LEVEL_WIDTH - window.innerWidth, state.camera.x));
}

function spawnParticles(
  state: GameState,
  cx: number,
  cy: number,
  count: number,
  color: string,
  speed: number
) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const s = speed * (0.5 + Math.random() * 0.8);
    state.particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * s,
      vy: Math.sin(angle) * s - 40,
      life: 1,
      color,
      size: 2 + Math.random() * 2,
    });
  }
}

// ─── Draw ────────────────────────────────────────────────────────────────────

export function drawGame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  canvasWidth: number,
  canvasHeight: number
) {
  // Background
  const grad = ctx.createLinearGradient(0, 0, 0, canvasHeight);
  grad.addColorStop(0, '#010d04');
  grad.addColorStop(1, '#031208');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  // Subtle scrolling frequency lines
  ctx.strokeStyle = 'rgba(0,255,136,0.025)';
  ctx.lineWidth = 1;
  const lineOff = (state.time * 40) % 120;
  for (let i = -120; i < canvasWidth + 120; i += 120) {
    ctx.beginPath();
    ctx.moveTo(i + lineOff, 0);
    ctx.lineTo(i + lineOff, canvasHeight);
    ctx.stroke();
  }

  // ── World space ──
  ctx.save();
  ctx.translate(-Math.round(state.camera.x), 0);

  // Platforms
  for (const plat of state.platforms) {
    // Body
    ctx.fillStyle = '#071509';
    ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
    // Circuit trace top
    ctx.fillStyle = '#00ff88';
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 4;
    ctx.fillRect(plat.x, plat.y, plat.width, 2);
    ctx.shadowBlur = 0;
    // Side edges
    ctx.fillStyle = 'rgba(0,255,136,0.25)';
    ctx.fillRect(plat.x, plat.y + 2, 1, plat.height - 2);
    ctx.fillRect(plat.x + plat.width - 1, plat.y + 2, 1, plat.height - 2);
    // End nodes
    ctx.fillStyle = '#00ff88';
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 6;
    ctx.fillRect(plat.x - 3, plat.y - 2, 5, 5);
    ctx.fillRect(plat.x + plat.width - 2, plat.y - 2, 5, 5);
    ctx.shadowBlur = 0;
    // Circuit line dashes
    ctx.strokeStyle = 'rgba(0,255,136,0.15)';
    ctx.lineWidth = 1;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.moveTo(plat.x + 8, plat.y + 8);
    ctx.lineTo(plat.x + plat.width - 8, plat.y + 8);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Tokens
  const tokenPulse = Math.sin(state.time * 3.5) * 0.5 + 0.5;
  const tokenGlow = 6 + tokenPulse * 10;
  for (const t of state.tokens) {
    if (t.collected) continue;
    const cx = t.x + t.width / 2;
    const cy = t.y + t.height / 2;

    ctx.strokeStyle = '#00ffcc';
    ctx.lineWidth = 1.5;
    ctx.shadowColor = '#00ffcc';
    ctx.shadowBlur = tokenGlow;
    ctx.strokeRect(t.x, t.y, t.width, t.height);

    // Waveform inside token
    ctx.beginPath();
    ctx.moveTo(t.x + 2, cy);
    ctx.lineTo(t.x + 5, cy);
    ctx.lineTo(t.x + 6, t.y + 4);
    ctx.lineTo(t.x + 8, t.y + t.height - 4);
    ctx.lineTo(t.x + 10, t.y + 4);
    ctx.lineTo(t.x + 12, t.y + t.height - 4);
    ctx.lineTo(t.x + 13, cy);
    ctx.lineTo(t.x + t.width - 2, cy);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Enemies (corrupted drone pixel art)
  for (const e of state.enemies) {
    drawEnemy(ctx, e, state.time);
  }

  // Particles
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.color;
    ctx.shadowColor = pt.color;
    ctx.shadowBlur = 4;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;

  // Player
  const p = state.player;
  drawPlayer(ctx, p, state.time);

  // Signal burst ring
  if (p.isBursting && p.burstRadius > 0) {
    ctx.strokeStyle = `rgba(0,255,136,${p.burstOpacity * 0.9})`;
    ctx.lineWidth = 3 * p.burstOpacity + 1;
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 20 * p.burstOpacity;
    ctx.beginPath();
    ctx.arc(p.x + p.width / 2, p.y + p.height / 2, p.burstRadius, 0, Math.PI * 2);
    ctx.stroke();
    // Second inner ring
    if (p.burstRadius > 20) {
      ctx.globalAlpha = p.burstOpacity * 0.4;
      ctx.beginPath();
      ctx.arc(p.x + p.width / 2, p.y + p.height / 2, p.burstRadius * 0.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.shadowBlur = 0;
  }

  ctx.restore();

  // ── HUD (screen space) ──
  drawHUD(ctx, state, canvasWidth, canvasHeight);

  // Level transition flash
  if (state.status === 'level_transition') {
    const alpha = Math.min(0.75, state.levelTransitionTimer / 1.8) * 0.7;
    ctx.fillStyle = `rgba(0,255,136,${alpha})`;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    ctx.fillStyle = '#001a08';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 42px "Share Tech Mono"';
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 20;
    ctx.fillText('FREQUENCIES SECURED', canvasWidth / 2, canvasHeight / 2 - 20);
    ctx.font = '18px "Share Tech Mono"';
    ctx.fillText(
      state.level < 3 ? `LOADING LEVEL ${state.level + 1}...` : 'MISSION COMPLETE',
      canvasWidth / 2,
      canvasHeight / 2 + 28
    );
    ctx.shadowBlur = 0;
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: Player, time: number) {
  const cx = Math.round(p.x + p.width / 2);
  const py = Math.round(p.y);

  // Flicker if recently damaged
  if (p.damageCooldown > 0 && Math.sin(time * 40) < 0) return;

  ctx.fillStyle = '#00ff88';
  ctx.strokeStyle = '#00ff88';
  ctx.shadowColor = '#00ff88';
  ctx.shadowBlur = 10;

  const walking = Math.abs(p.vx) > 10;
  const walkPhase = time * 11;

  // Legs
  const legSwing = walking ? Math.sin(walkPhase) * 4 : 0;
  // Left leg
  ctx.fillRect(cx - 7, py + 20, 5, 10 + (walking && legSwing > 0 ? legSwing : 0));
  // Right leg
  ctx.fillRect(cx + 2, py + 20, 5, 10 + (walking && legSwing < 0 ? -legSwing : 0));

  // Body / torso
  ctx.fillRect(cx - 7, py + 9, 14, 13);

  // Arm
  const armY = py + 12;
  if (p.facingLeft) {
    ctx.fillRect(cx - 12, armY, 6, 4);
  } else {
    ctx.fillRect(cx + 6, armY, 6, 4);
  }

  // Head
  ctx.fillRect(cx - 5, py, 10, 9);

  // Visor (dark horizontal bar = tech helmet)
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#001a08';
  ctx.fillRect(cx - 4, py + 2, 8, 3);

  // Eye glow in visor
  ctx.fillStyle = '#00ffcc';
  ctx.shadowColor = '#00ffcc';
  ctx.shadowBlur = 4;
  const eyeX = p.facingLeft ? cx - 3 : cx + 1;
  ctx.fillRect(eyeX, py + 2, 2, 3);

  ctx.shadowBlur = 0;
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
  const flickerOn = Math.sin(time * 18 + e.id * 2.3) > -0.7;

  ctx.shadowColor = '#ff1a00';
  ctx.shadowBlur = flickerOn ? 12 : 4;

  // Body
  ctx.fillStyle = flickerOn ? '#cc1100' : '#880800';
  ctx.fillRect(e.x, e.y, e.width, e.height);

  // Static noise texture
  ctx.fillStyle = '#ff3300';
  for (let i = 0; i < 4; i++) {
    const nx = e.x + ((time * 37 * (i + 1)) % (e.width - 4));
    const ny = e.y + ((time * 23 * (i + 1)) % (e.height - 4));
    ctx.fillRect(nx, ny, 3, 2);
  }

  // Red eye
  ctx.fillStyle = '#ff0000';
  ctx.shadowColor = '#ff0000';
  ctx.shadowBlur = 8;
  ctx.fillRect(e.x + 4, e.y + 5, 4, 4);
  ctx.fillRect(e.x + e.width - 8, e.y + 5, 4, 4);

  // Antenna
  ctx.strokeStyle = '#ff2200';
  ctx.lineWidth = 1.5;
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.moveTo(e.x + e.width / 2, e.y);
  ctx.lineTo(e.x + e.width / 2, e.y - 7);
  ctx.lineTo(e.x + e.width / 2 + 3, e.y - 11);
  ctx.stroke();

  ctx.shadowBlur = 0;
}

function drawHUD(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  w: number,
  h: number
) {
  const p = state.player;
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;

  // ── Top left ──
  ctx.fillStyle = '#00ff88';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = 'bold 22px "Share Tech Mono"';
  ctx.shadowColor = '#00ff88';
  ctx.shadowBlur = 8;
  ctx.fillText('SIGNAL', 20, 18);
  ctx.shadowBlur = 0;
  ctx.font = '10px "Share Tech Mono"';
  ctx.fillStyle = 'rgba(0,255,136,0.6)';
  ctx.fillText('FM 67.3', 90, 26);

  // Integrity bar
  ctx.fillStyle = 'rgba(0,255,136,0.55)';
  ctx.font = '10px "Share Tech Mono"';
  ctx.fillText('SIGNAL INTEGRITY', 20, 52);

  const intW = 120;
  const intH = 9;
  const intFill = Math.max(0, (p.integrity / 100) * intW);
  const intColor = p.integrity > 50 ? '#00ff88' : p.integrity > 25 ? '#ffaa00' : '#ff2200';

  ctx.strokeStyle = intColor;
  ctx.lineWidth = 1;
  ctx.strokeRect(20, 66, intW, intH);
  ctx.fillStyle = intColor;
  if (p.integrity > 25) {
    ctx.shadowColor = intColor;
    ctx.shadowBlur = 4;
  }
  ctx.fillRect(20, 66, intFill, intH);
  ctx.shadowBlur = 0;

  // ── Top right ──
  ctx.textAlign = 'right';
  ctx.fillStyle = '#00ff88';
  ctx.font = '11px "Share Tech Mono"';
  ctx.fillText(`LEVEL ${state.level} / 3`, w - 20, 20);
  ctx.fillText(`SCORE: ${String(state.stats.score).padStart(5, '0')}`, w - 20, 38);

  const collected = state.tokens.filter((t) => t.collected).length;
  ctx.fillText(`TOKENS: ${collected} / 5`, w - 20, 56);

  // Token dots
  for (let i = 0; i < 5; i++) {
    const dx = w - 80 + i * 13;
    const dy = 70;
    if (i < collected) {
      ctx.fillStyle = '#00ffcc';
      ctx.shadowColor = '#00ffcc';
      ctx.shadowBlur = 5;
      ctx.fillRect(dx, dy, 9, 9);
      ctx.shadowBlur = 0;
    } else {
      ctx.strokeStyle = 'rgba(0,255,136,0.4)';
      ctx.strokeRect(dx, dy, 9, 9);
    }
  }

  // ── Bottom left: Signal Burst ──
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = 'rgba(0,255,136,0.7)';
  ctx.font = '10px "Share Tech Mono"';
  const cdText = p.burstCooldown > 0 ? `(${Math.ceil(p.burstCooldown)}s)` : 'READY';
  ctx.fillText(`Q — SIGNAL BURST  ${cdText}`, 20, h - 38);

  const barW = 110;
  const barFill = (1 - p.burstCooldown / BURST_COOLDOWN_MAX) * barW;
  const burstReady = p.burstCooldown <= 0;
  ctx.strokeStyle = burstReady ? '#00ff88' : 'rgba(0,255,136,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(20, h - 30, barW, 7);
  ctx.fillStyle = burstReady ? '#00ff88' : '#005533';
  if (burstReady) { ctx.shadowColor = '#00ff88'; ctx.shadowBlur = 6; }
  ctx.fillRect(20, h - 30, barFill, 7);
  ctx.shadowBlur = 0;

  // ── Bottom right ──
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(0,255,136,0.5)';
  ctx.font = '10px "Share Tech Mono"';
  ctx.fillText(`JAMMER FREQ: ${state.level * 22 + 45}hz`, w - 20, h - 20);
}
