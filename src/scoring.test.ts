import { describe, it, expect } from 'vitest';
import {
  getLineClearType,
  isBackToBackEligible,
  calculateScore,
  softDropScore,
  hardDropScore,
  calculateLevel,
} from './scoring';

describe('getLineClearType', () => {
  it('maps 1-4 lines to correct types', () => {
    expect(getLineClearType(1)).toBe('single');
    expect(getLineClearType(2)).toBe('double');
    expect(getLineClearType(3)).toBe('triple');
    expect(getLineClearType(4)).toBe('tetris');
  });

  it('returns null for 0 lines', () => {
    expect(getLineClearType(0)).toBeNull();
  });

  it('returns null for impossible counts', () => {
    expect(getLineClearType(5)).toBeNull();
    expect(getLineClearType(-1)).toBeNull();
  });
});

describe('isBackToBackEligible', () => {
  it('tetris is eligible', () => {
    expect(isBackToBackEligible('tetris', 'none')).toBe(true);
  });

  it('T-spin is eligible regardless of clear type', () => {
    expect(isBackToBackEligible('single', 'full')).toBe(true);
    expect(isBackToBackEligible(null, 'full')).toBe(true);
  });

  it('single/double/triple without T-spin are not eligible', () => {
    expect(isBackToBackEligible('single', 'none')).toBe(false);
    expect(isBackToBackEligible('double', 'none')).toBe(false);
    expect(isBackToBackEligible('triple', 'none')).toBe(false);
  });
});

describe('calculateScore', () => {
  it('single at level 1 = 100', () => {
    const result = calculateScore(1, 1, 'none', 0, false);
    expect(result.points).toBe(100);
  });

  it('double at level 1 = 300', () => {
    const result = calculateScore(2, 1, 'none', 0, false);
    expect(result.points).toBe(300);
  });

  it('triple at level 1 = 500', () => {
    const result = calculateScore(3, 1, 'none', 0, false);
    expect(result.points).toBe(500);
  });

  it('tetris at level 1 = 800', () => {
    const result = calculateScore(4, 1, 'none', 0, false);
    expect(result.points).toBe(800);
  });

  it('scales with level', () => {
    const result = calculateScore(4, 5, 'none', 0, false);
    expect(result.points).toBe(4000); // 800 * 5
  });

  it('T-spin single at level 1 = 800', () => {
    const result = calculateScore(1, 1, 'full', 0, false);
    expect(result.points).toBe(800);
  });

  it('T-spin double at level 1 = 1200', () => {
    const result = calculateScore(2, 1, 'full', 0, false);
    expect(result.points).toBe(1200);
  });

  it('T-spin triple at level 1 = 1600', () => {
    const result = calculateScore(3, 1, 'full', 0, false);
    expect(result.points).toBe(1600);
  });

  it('T-spin no lines at level 1 = 400', () => {
    const result = calculateScore(0, 1, 'full', 0, false);
    expect(result.points).toBe(400);
  });

  it('back-to-back tetris applies 1.5x multiplier', () => {
    const result = calculateScore(4, 1, 'none', 0, true);
    expect(result.points).toBe(1200); // 800 * 1.5
  });

  it('back-to-back T-spin single applies 1.5x', () => {
    const result = calculateScore(1, 1, 'full', 0, true);
    expect(result.points).toBe(1200); // 800 * 1.5
  });

  it('no back-to-back bonus on regular single', () => {
    const result = calculateScore(1, 1, 'none', 0, true);
    // Single is not b2b eligible, so no 1.5x
    expect(result.points).toBe(100);
  });

  it('combo adds 50 * combo * level', () => {
    // combo=2 means 2 previous consecutive clears
    const result = calculateScore(1, 1, 'none', 2, false);
    expect(result.points).toBe(100 + 50 * 2 * 1); // 200
  });

  it('combo resets to 0 when no lines cleared', () => {
    const result = calculateScore(0, 1, 'none', 5, false);
    expect(result.newCombo).toBe(0);
  });

  it('combo increments on clear', () => {
    const result = calculateScore(1, 1, 'none', 3, false);
    expect(result.newCombo).toBe(4);
  });

  it('newBackToBack tracks eligibility correctly', () => {
    // Tetris sets b2b
    expect(calculateScore(4, 1, 'none', 0, false).newBackToBack).toBe(true);
    // Single breaks b2b
    expect(calculateScore(1, 1, 'none', 0, true).newBackToBack).toBe(false);
    // No clear preserves previous state
    expect(calculateScore(0, 1, 'none', 0, true).newBackToBack).toBe(true);
    expect(calculateScore(0, 1, 'none', 0, false).newBackToBack).toBe(false);
  });

  it('zero lines no T-spin = 0 points', () => {
    const result = calculateScore(0, 1, 'none', 0, false);
    expect(result.points).toBe(0);
  });
});

describe('softDropScore', () => {
  it('awards 1 point per row', () => {
    expect(softDropScore(1)).toBe(1);
    expect(softDropScore(5)).toBe(5);
    expect(softDropScore(0)).toBe(0);
  });
});

describe('hardDropScore', () => {
  it('awards 2 points per row', () => {
    expect(hardDropScore(1)).toBe(2);
    expect(hardDropScore(10)).toBe(20);
    expect(hardDropScore(0)).toBe(0);
  });
});

describe('calculateLevel', () => {
  it('starts at startLevel with 0 lines', () => {
    expect(calculateLevel(0, 1)).toBe(1);
    expect(calculateLevel(0, 5)).toBe(5);
  });

  it('advances every 10 lines', () => {
    expect(calculateLevel(10, 1)).toBe(2);
    expect(calculateLevel(20, 1)).toBe(3);
    expect(calculateLevel(9, 1)).toBe(1);
  });

  it('works with custom start level', () => {
    expect(calculateLevel(10, 3)).toBe(4);
    expect(calculateLevel(30, 5)).toBe(8);
  });
});
