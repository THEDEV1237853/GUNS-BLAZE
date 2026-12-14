// Simple AABB character physics shared by the player and bots
export const PLAYER_RADIUS = 0.35;
export const STAND_HEIGHT = 1.75;
export const CROUCH_HEIGHT = 1.2;
const STEP = 0.45;
const GRAVITY = 22;

function overlaps(pos, h, b) {
  return pos.x + PLAYER_RADIUS > b.min.x && pos.x - PLAYER_RADIUS < b.max.x &&
    pos.z + PLAYER_RADIUS > b.min.z && pos.z - PLAYER_RADIUS < b.max.z &&
    pos.y + h > b.min.y && pos.y + 0.02 < b.max.y;
}

// body: { pos: Vector3, vel: Vector3, onGround, height }
export function stepBody(body, moveX, moveZ, dt, colliders, bounds) {
  const h = body.height;
  // horizontal per-axis with step-up
  for (const axis of ['x', 'z']) {
    const d = axis === 'x' ? moveX : moveZ;
    if (!d) continue;
    body.pos[axis] += d;
    for (const c of colliders) {
      const b = c.box;
      if (!overlaps(body.pos, h, b)) continue;
      const rise = b.max.y - body.pos.y;
      if (rise <= STEP && body.onGround && !blockedAbove(body, b.max.y, h, colliders)) {
        body.pos.y = b.max.y; // step up
        continue;
      }
      body.pos[axis] = d > 0 ? b.min[axis] - PLAYER_RADIUS - 0.001 : b.max[axis] + PLAYER_RADIUS + 0.001;
    }
  }
  if (bounds) {
    body.pos.x = Math.max(-bounds + 0.9, Math.min(bounds - 0.9, body.pos.x));
    body.pos.z = Math.max(-bounds + 0.9, Math.min(bounds - 0.9, body.pos.z));
  }
  // vertical
  body.vel.y -= GRAVITY * dt;
  body.pos.y += body.vel.y * dt;
  body.onGround = false;
  if (body.pos.y <= 0) { body.pos.y = 0; body.vel.y = 0; body.onGround = true; }
  for (const c of colliders) {
    const b = c.box;
    if (!(body.pos.x + PLAYER_RADIUS > b.min.x && body.pos.x - PLAYER_RADIUS < b.max.x &&
      body.pos.z + PLAYER_RADIUS > b.min.z && body.pos.z - PLAYER_RADIUS < b.max.z)) continue;
    if (body.pos.y < b.max.y && body.pos.y + h > b.min.y) {
      if (body.vel.y <= 0 && body.pos.y > b.max.y - 0.6) {
        body.pos.y = b.max.y; body.vel.y = 0; body.onGround = true;
      } else if (body.vel.y > 0 && body.pos.y + h < b.min.y + 0.6) {
        body.pos.y = b.min.y - h; body.vel.y = 0;
      }
    } else if (Math.abs(body.pos.y - b.max.y) < 0.03 && body.vel.y <= 0) {
      body.pos.y = b.max.y; body.vel.y = 0; body.onGround = true;
    }
  }
}

function blockedAbove(body, newY, h, colliders) {
  const p = { x: body.pos.x, y: newY, z: body.pos.z };
  for (const c of colliders) if (overlaps(p, h, c.box)) return true;
  return false;
}

export function canStand(body, colliders) {
  const p = body.pos;
  for (const c of colliders) {
    const b = c.box;
    if (p.x + PLAYER_RADIUS > b.min.x && p.x - PLAYER_RADIUS < b.max.x && p.z + PLAYER_RADIUS > b.min.z && p.z - PLAYER_RADIUS < b.max.z &&
      p.y + STAND_HEIGHT > b.min.y && p.y + CROUCH_HEIGHT <= b.min.y + 0.01) return false;
  }
  return true;
}
