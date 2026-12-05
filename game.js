'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Skins ─────────────────────────────────────────────────────────────────────
const SKIN_STORAGE_KEY = 'asteroids.skin';

const SKINS = [
  {
    name: 'CLÁSICA',
    color: '#fff',
    flame: { color: 'rgba(255, 130, 0, 0.85)', x: -8, spread: 4 },
    points: [[20, 0], [-12, -9], [-7, 0], [-12, 9]],
  },
  {
    name: 'NEÓN',
    color: '#00e5ff',
    glow: true,
    flame: { color: 'rgba(0, 229, 255, 0.85)', x: -10, spread: 5 },
    points: [[21, 0], [2, -10], [-9, -8], [-14, -4], [-8, 0], [-14, 4], [-9, 8], [2, 10]],
  },
  {
    name: 'CARMESÍ',
    color: '#ff3b5c',
    flame: { color: 'rgba(255, 90, 60, 0.85)', x: -9, spread: 4 },
    points: [[22, 0], [-6, -11], [-2, 0], [-6, 11]],
  },
  {
    name: 'DORADA',
    color: '#ffd166',
    fill: 'rgba(255, 209, 102, 0.15)',
    flame: { color: 'rgba(255, 200, 80, 0.85)', x: -10, spread: 5 },
    points: [[18, 0], [6, -8], [-6, -10], [-13, -5], [-9, 0], [-13, 5], [-6, 10], [6, 8]],
  },
];

let currentSkinIndex = loadSkinIndex();

function loadSkinIndex() {
  try {
    const raw = localStorage.getItem(SKIN_STORAGE_KEY);
    if (raw === null) return 0;
    const index = Number(raw);
    return Number.isInteger(index) && index >= 0 && index < SKINS.length ? index : 0;
  } catch {
    return 0;
  }
}

function saveSkinIndex() {
  try { localStorage.setItem(SKIN_STORAGE_KEY, String(currentSkinIndex)); } catch {}
}

function currentSkin() { return SKINS[currentSkinIndex]; }

function cycleSkin() {
  currentSkinIndex = (currentSkinIndex + 1) % SKINS.length;
  saveSkinIndex();
}

function drawShipShape(scale = 1, glow = true) {
  const skin = currentSkin();
  const [[x0, y0], ...rest] = skin.points;

  ctx.beginPath();
  ctx.moveTo(x0 * scale, y0 * scale);
  for (const [x, y] of rest) ctx.lineTo(x * scale, y * scale);
  ctx.closePath();

  if (skin.fill) {
    ctx.fillStyle = skin.fill;
    ctx.fill();
  }

  ctx.strokeStyle = skin.color;
  ctx.lineWidth   = 1.5;
  ctx.lineJoin    = 'round';
  if (glow && skin.glow) {
    ctx.shadowColor = skin.color;
    ctx.shadowBlur  = 12;
  }
  ctx.stroke();
}

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Shooting Star ─────────────────────────────────────────────────────────────
const SHOOTING_STAR_POINTS = 150;
const SHOOTING_STAR_MIN_DELAY = 8;
const SHOOTING_STAR_MAX_DELAY = 16;

class ShootingStar {
  constructor() {
    const edge = randInt(0, 3);
    if (edge === 0) { this.x = -20; this.y = rand(0, H); }
    else if (edge === 1) { this.x = W + 20; this.y = rand(0, H); }
    else if (edge === 2) { this.x = rand(0, W); this.y = -20; }
    else { this.x = rand(0, W); this.y = H + 20; }

    const targetX = rand(W * 0.2, W * 0.8);
    const targetY = rand(H * 0.2, H * 0.8);
    const angle = Math.atan2(targetY - this.y, targetX - this.x);
    const speed = rand(280, 360);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;

    this.radius = 14;
    this.life = rand(3.5, 4.8);
    this.ttl = this.life;
    this.rot = rand(0, Math.PI * 2);
    this.rotSpeed = rand(-2.5, 2.5);
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = Math.max(0, Math.min(1, this.ttl / Math.min(this.life, 0.8)));
    const tailLen = 26;
    const speed = Math.hypot(this.vx, this.vy) || 1;
    const tx = -(this.vx / speed) * tailLen;
    const ty = -(this.vy / speed) * tailLen;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.globalAlpha = alpha;

    // Estela
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(0, 0);
    ctx.stroke();

    // Núcleo
    ctx.rotate(this.rot);
    ctx.fillStyle = '#fff6bf';
    ctx.strokeStyle = '#ffcc4d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const b = a + Math.PI / 5;
      const outer = this.radius * 0.7;
      const inner = this.radius * 0.32;
      if (i === 0) ctx.moveTo(Math.cos(a) * outer, Math.sin(a) * outer);
      else ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.lineTo(Math.cos(b) * inner, Math.sin(b) * inner);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}

function scheduleShootingStar() {
  shootingStarTimer = rand(SHOOTING_STAR_MIN_DELAY, SHOOTING_STAR_MAX_DELAY);
}

function spawnShootingStar() {
  if (shootingStars.length === 0) shootingStars.push(new ShootingStar());
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.speedBoost    = 0;
    this.tripleShot    = 0;
    this.shieldCharges = 0;
    this.shieldFlash   = 0;
    this.shieldPulse   = 0;
    this.dead          = false;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedBoost    > 0) this.speedBoost    -= dt;
    if (this.tripleShot    > 0) this.tripleShot    -= dt;
    if (this.shieldFlash   > 0) this.shieldFlash   -= dt;
    this.shieldPulse += dt * 4;

    const ROT    = 3.5;   // rad/s
    const THRUST = 260 * (this.speedBoost > 0 ? SPEED_BOOST_MULT : 1); // px/s²
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    const angles = this.tripleShot > 0 ? TRIPLE_SHOT_ANGLES : [0];
    return angles.map(offset => new Bullet(ox, oy, this.angle + offset));
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    const blinking = this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0;
    if (!blinking) this.drawBody();
    if (this.shieldCharges > 0) this.drawShield();
  }

  drawBody() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    drawShipShape();

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      const flame = currentSkin().flame;
      ctx.beginPath();
      ctx.moveTo(flame.x, -flame.spread);
      ctx.lineTo(flame.x - rand(6, 14), 0);
      ctx.lineTo(flame.x,  flame.spread);
      ctx.strokeStyle = flame.color;
      ctx.lineWidth   = 1.5;
      ctx.stroke();
    }

    ctx.restore();
  }

  drawShield() {
    const R      = 24;
    const alpha  = 0.5 + 0.2 * Math.sin(this.shieldPulse);
    const flash  = Math.max(0, this.shieldFlash) / SHIELD_FLASH_DURATION;
    const color  = 'rgba(124, 255, 138, ';

    ctx.save();
    ctx.translate(this.x, this.y);

    // Burbuja
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fillStyle   = `${color}${0.06 + flash * 0.25})`;
    ctx.strokeStyle = `${color}${Math.min(1, alpha + flash)})`;
    ctx.lineWidth   = 1.5 + flash * 2;
    ctx.fill();
    ctx.stroke();

    // Cargas restantes como arcos
    const arcSize = (Math.PI * 2) / SHIELD_CHARGES;
    for (let i = 0; i < SHIELD_CHARGES; i++) {
      const start = -Math.PI / 2 + i * arcSize + 0.15;
      ctx.beginPath();
      ctx.arc(0, 0, R + 4, start, start + arcSize - 0.3);
      ctx.strokeStyle = i < this.shieldCharges
        ? `${color}${Math.min(1, alpha + 0.35)})`
        : `${color}0.18)`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Power-up ──────────────────────────────────────────────────────────────────
const SPEED_BOOST_DURATION = 5;    // s
const SPEED_BOOST_MULT     = 2;    // movimiento al doble
const TRIPLE_SHOT_DURATION = 5;    // s
const TRIPLE_SHOT_ANGLES   = [-0.175, 0, 0.175]; // rad, abanico ±10°
const POWERUP_DROP_CHANCE  = 0.15; // probabilidad al destruir asteroide
const POWERUP_TTL          = 12;   // s en el mapa si no se recoge

const SHIELD_CHARGES        = 3;
const SHIELD_FLASH_DURATION = 0.3; // s de brillo al absorber un impacto
const POWERUP_TYPES         = ['speed', 'triple', 'shield'];
const POWERUP_COLORS        = {
  speed:  '#00e5ff',
  triple: '#ffb347',
  shield: '#7cff8a',
};

class PowerUp {
  constructor(x, y, type = 'speed') {
    this.x      = x;
    this.y      = y;
    this.type   = type;
    this.color  = POWERUP_COLORS[type];
    this.radius = 11;
    this.ttl    = POWERUP_TTL;
    this.pulse  = rand(0, Math.PI * 2);
    this.dead   = false;
  }

  update(dt) {
    this.pulse += dt * 5;
    this.ttl   -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = 0.55 + 0.45 * Math.abs(Math.sin(this.pulse));
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = this.color;
    ctx.fillStyle   = this.color;

    // Halo circular pulsante
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.globalAlpha = alpha * 0.18;
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.lineWidth   = 1.5;
    ctx.stroke();

    if (this.type === 'shield')      this.drawShieldIcon();
    else if (this.type === 'triple') this.drawTripleShotIcon();
    else                             this.drawSpeedIcon();

    ctx.restore();
  }

  drawSpeedIcon() {
    ctx.beginPath();
    ctx.moveTo( 2, -7);
    ctx.lineTo(-3,  0);
    ctx.lineTo( 1,  0);
    ctx.lineTo(-2,  7);
    ctx.lineTo( 4, -1);
    ctx.lineTo( 0, -1);
    ctx.closePath();
    ctx.fill();
  }

  drawTripleShotIcon() {
    ctx.strokeStyle = this.color;
    ctx.lineWidth   = 1.6;
    ctx.lineCap     = 'round';
    for (const dx of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.moveTo(dx * 0.3, 6);
      ctx.lineTo(dx, -6);
      ctx.stroke();
    }
  }

  drawShieldIcon() {
    ctx.beginPath();
    ctx.moveTo( 0, -8);
    ctx.lineTo( 6, -5);
    ctx.lineTo( 6,  1);
    ctx.quadraticCurveTo(6, 6, 0, 8);
    ctx.quadraticCurveTo(-6, 6, -6, 1);
    ctx.lineTo(-6, -5);
    ctx.closePath();
    ctx.fill();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerUps, shootingStars;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let shootingStarTimer;

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function initGame() {
  ship          = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerUps  = [];
  shootingStars = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  shootingStarTimer = 0;
  spawnAsteroids(4);
  scheduleShootingStar();
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  powerUps  = [];
  shootingStars = [];
  ship.reset();
  spawnAsteroids(3 + level);
  scheduleShootingStar();
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function randomPowerUpType() {
  return POWERUP_TYPES[randInt(0, POWERUP_TYPES.length - 1)];
}

function destroyAsteroid(asteroid) {
  asteroid.dead = true;
  score += POINTS[asteroid.size];
  explode(asteroid.x, asteroid.y, asteroid.size * 5);
  if (Math.random() < POWERUP_DROP_CHANCE)
    powerUps.push(new PowerUp(asteroid.x, asteroid.y, randomPowerUpType()));
  return asteroid.split();
}

function destroyShootingStar(star) {
  star.dead = true;
  score += SHOOTING_STAR_POINTS;
  explode(star.x, star.y, 10);
}

function absorbShieldHit() {
  ship.shieldCharges--;
  ship.shieldFlash = SHIELD_FLASH_DURATION;
  // Gracia breve para que los fragmentos no consuman otra carga al instante
  ship.invincible = Math.max(ship.invincible, 0.5);
  explode(ship.x, ship.y, 4);
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  if (pressed('KeyS')) cycleSkin();

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    shootingStars.forEach(s => s.update(dt));
    shootingStars = shootingStars.filter(s => !s.dead);
    powerUps.forEach(p => p.update(dt));
    powerUps = powerUps.filter(p => !p.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  shootingStarTimer -= dt;
  if (shootingStarTimer <= 0) {
    spawnShootingStar();
    scheduleShootingStar();
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  shootingStars.forEach(s => s.update(dt));
  particles.forEach(p => p.update(dt));
  powerUps.forEach(p => p.update(dt));

  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);
  powerUps  = powerUps.filter(p => !p.dead);
  shootingStars = shootingStars.filter(s => !s.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        newAsteroids.push(...destroyAsteroid(a));
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Bala vs estrella fugaz
  for (const b of bullets) {
    for (const s of shootingStars) {
      if (!s.dead && !b.dead && dist(b, s) < s.radius) {
        b.dead = true;
        destroyShootingStar(s);
      }
    }
  }
  bullets = bullets.filter(b => !b.dead);
  shootingStars = shootingStars.filter(s => !s.dead);

  // Nave vs asteroide / estrella fugaz
  let shieldFragments = [];
  if (ship.invincible <= 0) {
    const hitAsteroid = asteroids.find(a =>
      !a.dead && dist(ship, a) < ship.radius + a.radius * 0.82);
    if (hitAsteroid) {
      if (ship.shieldCharges > 0) {
        shieldFragments = destroyAsteroid(hitAsteroid);
        absorbShieldHit();
      } else {
        killShip();
      }
    }

    const hitStar = state === 'playing' && ship.invincible <= 0
      ? shootingStars.find(s => !s.dead && dist(ship, s) < ship.radius + s.radius * 0.82)
      : null;
    if (hitStar) {
      if (ship.shieldCharges > 0) {
        destroyShootingStar(hitStar);
        absorbShieldHit();
      } else {
        killShip();
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(shieldFragments);
  shootingStars = shootingStars.filter(s => !s.dead);

  // Nave vs power-up
  if (!ship.dead) {
    for (const p of powerUps) {
      if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
        if (p.type === 'shield')     ship.shieldCharges = SHIELD_CHARGES;
        else if (p.type === 'triple') ship.tripleShot = TRIPLE_SHOT_DURATION;
        else                          ship.speedBoost = SPEED_BOOST_DURATION;
        p.dead = true;
        explode(p.x, p.y, 6);
      }
    }
  }
  powerUps = powerUps.filter(p => !p.dead);

  // Nivel completado
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  drawShipShape(0.45, false);
  ctx.restore();
}

function drawBuffBar(label, remaining, duration, color, row) {
  const barX = 14, barY = 38 + row * 30, barW = 110, barH = 6;

  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  ctx.font      = '13px monospace';
  ctx.fillText(label, barX, barY);

  ctx.globalAlpha = 0.2;
  ctx.fillRect(barX, barY + 8, barW, barH);
  ctx.globalAlpha = 1;
  ctx.fillRect(barX, barY + 8, barW * (remaining / duration), barH);

  ctx.fillText(`${remaining.toFixed(1)}s`, barX + barW + 8, barY);
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  let row = 0;

  if (ship.speedBoost > 0)
    drawBuffBar('VELOCIDAD', ship.speedBoost, SPEED_BOOST_DURATION, POWERUP_COLORS.speed, row++);

  if (ship.tripleShot > 0)
    drawBuffBar('TRIPLE', ship.tripleShot, TRIPLE_SHOT_DURATION, POWERUP_COLORS.triple, row++);

  if (ship.shieldCharges > 0) {
    const hudY = 38 + row * 30;

    ctx.textAlign = 'left';
    ctx.fillStyle = POWERUP_COLORS.shield;
    ctx.font      = '13px monospace';
    ctx.fillText('ESCUDO', 14, hudY);

    for (let i = 0; i < SHIELD_CHARGES; i++) {
      ctx.beginPath();
      ctx.arc(72 + i * 16, hudY - 4, 4, 0, Math.PI * 2);
      ctx.globalAlpha = i < ship.shieldCharges ? 1 : 0.2;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font      = '13px monospace';
  ctx.fillText(`SKIN: ${currentSkin().name}  [S]`, 14, H - 14);
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  shootingStars.forEach(s => s.draw());
  powerUps.forEach(p => p.draw());
  bullets.forEach(b => b.draw());
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
