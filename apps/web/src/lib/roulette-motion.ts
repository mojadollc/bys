const FULL_TURN = Math.PI * 2;

export function planWheelLanding(angle: number, winningIndex: number, segmentCount: number, velocity: number) {
  const segmentAngle = FULL_TURN / segmentCount;
  const segmentCenter = winningIndex * segmentAngle + segmentAngle / 2;
  const offset = ((-segmentCenter - angle) % FULL_TURN + FULL_TURN) % FULL_TURN;

  if (velocity <= 0) return { target: angle + offset, duration: 0 };

  const minimumDistance = velocity * 0.6;
  const turns = Math.max(0, Math.ceil((minimumDistance - offset) / FULL_TURN));
  const distance = offset + turns * FULL_TURN;
  return { target: angle + distance, duration: (2 * distance / velocity) * 1000 };
}
