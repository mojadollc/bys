import { planWheelLanding } from './roulette-motion';

describe('planWheelLanding', () => {
  it.each([0, 1, 7, 15])('lands on the centre of winning segment %i without accelerating', (index) => {
    const velocity = Math.PI * 2;
    const start = 14.3;
    const plan = planWheelLanding(start, index, 16, velocity);
    const normalized = ((plan.target + (index + 0.5) * (Math.PI * 2 / 16)) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    expect(Math.min(normalized, Math.PI * 2 - normalized)).toBeCloseTo(0, 8);
    expect(plan.target).toBeGreaterThan(start);
    expect(plan.duration).toBeGreaterThanOrEqual(1200);
    expect(2 * (plan.target - start) / (plan.duration / 1000)).toBeCloseTo(velocity);
  });

  it('restores a locked result without starting another spin', () => {
    const plan = planWheelLanding(0, 3, 16, 0);
    expect(plan.duration).toBe(0);
    expect((plan.target + 3.5 * (Math.PI * 2 / 16)) % (Math.PI * 2)).toBeCloseTo(0);
  });
});
