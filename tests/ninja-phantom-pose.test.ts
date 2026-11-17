import { describe, expect, it } from 'vitest';
import { PHANTOM_CYCLE, phantomMoveAt, phantomPose } from '../src/cenas/ninja-phantom-pose';
describe('Ninja Phantom choreography', () => {
  it('cycles through all moves', () => {
    const seen = new Set<string>(); for (let t = 0; t < PHANTOM_CYCLE; t += 0.1) seen.add(phantomMoveAt(t).move);
    expect([...seen].sort()).toEqual(['jump', 'reappear', 'run', 'spin', 'strike', 'vanish', 'walk']);
  });
  it('vanishes into particles and reappears', () => {
    expect(phantomPose(4 + 2.5 + 1.4 + 1.6 + 1.8 + 1.19).visibility).toBeLessThan(0.05);
    expect(phantomPose(PHANTOM_CYCLE - 0.01).visibility).toBeGreaterThan(0.95);
  });
  it('jump leaves the ground and stays finite', () => {
    expect(phantomPose(4 + 2.5 + 0.7).y).toBeGreaterThan(1);
    for (let t = 0; t < 40; t += 0.37) Object.values(phantomPose(t)).flat().forEach(v => typeof v === 'number' && expect(Number.isFinite(v)).toBe(true));
  });
});
