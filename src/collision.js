window.RR = window.RR || {};

window.RR.Collision = (() => {
  "use strict";

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function lerpAngle(current, target, maxStep) {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) <= maxStep) return target;
    return current + Math.sign(diff) * maxStep;
  }

  /**
   * Returns centered sprite bounding box for an entity { x, y, width, height }.
   */
  function getSpriteBox(entity) {
    const hw = (entity.width || 24) * 0.5;
    const hh = (entity.height || 24) * 0.5;
    return {
      x: entity.x - hw,
      y: entity.y - hh,
      w: entity.width || 24,
      h: entity.height || 24,
    };
  }

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function spritesOverlap(entityA, entityB) {
    return rectsOverlap(getSpriteBox(entityA), getSpriteBox(entityB));
  }

  /**
   * Resolves sprite AABB overlap against a static rectangle, pushing the entity along the shallowest axis.
   */
  function resolveSpriteRect(entity, rect) {
    const box = getSpriteBox(entity);
    if (!rectsOverlap(box, rect)) return false;

    const overlapLeft = box.x + box.w - rect.x;
    const overlapRight = rect.x + rect.w - box.x;
    const overlapTop = box.y + box.h - rect.y;
    const overlapBottom = rect.y + rect.h - box.y;

    const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
    if (minOverlap === overlapLeft) {
      entity.x -= overlapLeft;
    } else if (minOverlap === overlapRight) {
      entity.x += overlapRight;
    } else if (minOverlap === overlapTop) {
      entity.y -= overlapTop;
    } else {
      entity.y += overlapBottom;
    }
    return true;
  }

  /**
   * Separates two dynamic sprite entities softly on collision.
   */
  function separateSprites(a, b) {
    const boxA = getSpriteBox(a);
    const boxB = getSpriteBox(b);
    if (!rectsOverlap(boxA, boxB)) return false;

    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const overlapX = (boxA.w + boxB.w) * 0.5 - Math.abs(dx);
    const overlapY = (boxA.h + boxB.h) * 0.5 - Math.abs(dy);

    if (overlapX < overlapY) {
      const sign = dx >= 0 ? 1 : -1;
      a.x += sign * overlapX * 0.5;
      b.x -= sign * overlapX * 0.5;
    } else {
      const sign = dy >= 0 ? 1 : -1;
      a.y += sign * overlapY * 0.5;
      b.y -= sign * overlapY * 0.5;
    }
    return true;
  }

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const lenSq = vx * vx + vy * vy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = clamp(((px - x1) * vx + (py - y1) * vy) / lenSq, 0, 1);
    return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
  }

  /**
   * Liang-Barsky segment vs AABB intersection test.
   */
  function segmentIntersectsRect(x1, y1, x2, y2, rect) {
    let t0 = 0;
    let t1 = 1;
    const dx = x2 - x1;
    const dy = y2 - y1;

    const checks = [
      [-dx, x1 - rect.x],
      [dx, rect.x + rect.w - x1],
      [-dy, y1 - rect.y],
      [dy, rect.y + rect.h - y1],
    ];

    for (let i = 0; i < checks.length; i++) {
      const p = checks[i][0];
      const q = checks[i][1];
      if (Math.abs(p) < 1e-8) {
        if (q < 0) return false;
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) return false;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return false;
          if (r < t1) t1 = r;
        }
      }
    }
    return t0 <= t1;
  }

  function hasLineOfSight(x1, y1, x2, y2, obstacles) {
    for (let i = 0; i < obstacles.length; i++) {
      if (segmentIntersectsRect(x1, y1, x2, y2, obstacles[i])) {
        return false;
      }
    }
    return true;
  }

  return {
    clamp,
    dist,
    lerpAngle,
    getSpriteBox,
    rectsOverlap,
    spritesOverlap,
    resolveSpriteRect,
    separateSprites,
    pointToSegmentDist,
    segmentIntersectsRect,
    hasLineOfSight,
  };
})();
