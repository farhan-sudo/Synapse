// Physics utilities for inertia-based movement

export interface Velocity {
  vx: number;
  vy: number;
}

export interface PhysicsConfig {
  friction: number; // 0-1, higher = more friction
  minVelocity: number; // Minimum velocity before stopping
}

const DEFAULT_CONFIG: PhysicsConfig = {
  friction: 0.92,
  minVelocity: 0.1,
};

/**
 * Calculate velocity from drag deltas
 */
export function calculateVelocity(
  deltaX: number,
  deltaY: number,
  deltaTime: number
): Velocity {
  if (deltaTime === 0) return { vx: 0, vy: 0 };
  return {
    vx: deltaX / deltaTime,
    vy: deltaY / deltaTime,
  };
}

/**
 * Apply friction decay to velocity
 */
export function applyFriction(
  velocity: Velocity,
  config: PhysicsConfig = DEFAULT_CONFIG
): Velocity {
  return {
    vx: velocity.vx * config.friction,
    vy: velocity.vy * config.friction,
  };
}

/**
 * Check if velocity is below threshold
 */
export function isBelowThreshold(
  velocity: Velocity,
  config: PhysicsConfig = DEFAULT_CONFIG
): boolean {
  return (
    Math.abs(velocity.vx) < config.minVelocity &&
    Math.abs(velocity.vy) < config.minVelocity
  );
}

/**
 * Animate inertia movement with decay
 */
export function animateInertia(
  initialVelocity: Velocity,
  onUpdate: (dx: number, dy: number) => void,
  onComplete?: () => void,
  config: PhysicsConfig = DEFAULT_CONFIG
): () => void {
  let velocity = { ...initialVelocity };
  let animationId: number;
  let lastTime = performance.now();

  const animate = (currentTime: number) => {
    const deltaTime = (currentTime - lastTime) / 16.67; // Normalize to 60fps
    lastTime = currentTime;

    // Apply movement
    const dx = velocity.vx * deltaTime * 16.67;
    const dy = velocity.vy * deltaTime * 16.67;
    onUpdate(dx, dy);

    // Apply friction
    velocity = applyFriction(velocity, config);

    // Continue or stop
    if (!isBelowThreshold(velocity, config)) {
      animationId = requestAnimationFrame(animate);
    } else {
      onComplete?.();
    }
  };

  animationId = requestAnimationFrame(animate);

  // Return cancel function
  return () => cancelAnimationFrame(animationId);
}

/**
 * Calculate throw velocity from drag history
 */
export function calculateThrowVelocity(
  history: { x: number; y: number; time: number }[]
): Velocity {
  if (history.length < 2) return { vx: 0, vy: 0 };

  // Use last few points for velocity calculation
  const recentPoints = history.slice(-5);
  const first = recentPoints[0];
  const last = recentPoints[recentPoints.length - 1];
  const deltaTime = last.time - first.time;

  if (deltaTime === 0) return { vx: 0, vy: 0 };

  // Scale velocity for natural feel
  const scale = 0.5;
  return {
    vx: ((last.x - first.x) / deltaTime) * scale,
    vy: ((last.y - first.y) / deltaTime) * scale,
  };
}
