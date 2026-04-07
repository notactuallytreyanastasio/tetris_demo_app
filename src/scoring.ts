import type { LineClearType, TSpinType } from './types';

export function getLineClearType(linesCleared: number): LineClearType | null {
  switch (linesCleared) {
    case 1: return 'single';
    case 2: return 'double';
    case 3: return 'triple';
    case 4: return 'tetris';
    default: return null;
  }
}

export function isBackToBackEligible(clearType: LineClearType | null, tSpin: TSpinType): boolean {
  if (tSpin !== 'none') return true;
  return clearType === 'tetris';
}

export type ScoreCalculation = {
  readonly points: number;
  readonly newCombo: number;
  readonly newBackToBack: boolean;
};

/**
 * Calculate score for a line clear event.
 * Pure function — takes all relevant state as arguments.
 */
export function calculateScore(
  linesCleared: number,
  level: number,
  tSpin: TSpinType,
  combo: number,
  wasBackToBack: boolean,
): ScoreCalculation {
  if (linesCleared === 0 && tSpin === 'none') {
    return { points: 0, newCombo: 0, newBackToBack: wasBackToBack };
  }

  const clearType = getLineClearType(linesCleared);

  let basePoints = 0;

  if (tSpin === 'full') {
    switch (linesCleared) {
      case 0: basePoints = 400; break;   // T-spin no lines
      case 1: basePoints = 800; break;
      case 2: basePoints = 1200; break;
      case 3: basePoints = 1600; break;
      default: basePoints = 0;
    }
  } else if (tSpin === 'mini') {
    switch (linesCleared) {
      case 0: basePoints = 100; break;
      case 1: basePoints = 200; break;
      default: basePoints = 0;
    }
  } else {
    switch (linesCleared) {
      case 1: basePoints = 100; break;
      case 2: basePoints = 300; break;
      case 3: basePoints = 500; break;
      case 4: basePoints = 800; break;
      default: basePoints = 0;
    }
  }

  let points = basePoints * level;

  // Back-to-back bonus
  const eligible = isBackToBackEligible(clearType, tSpin);
  if (eligible && wasBackToBack && linesCleared > 0) {
    points = Math.floor(points * 1.5);
  }

  // Combo bonus
  const newCombo = linesCleared > 0 ? combo + 1 : 0;
  if (linesCleared > 0 && combo > 0) {
    points += 50 * combo * level;
  }

  const newBackToBack = linesCleared > 0 ? eligible : wasBackToBack;

  return { points, newCombo, newBackToBack };
}

/**
 * Calculate soft drop score.
 */
export function softDropScore(rows: number): number {
  return rows;
}

/**
 * Calculate hard drop score.
 */
export function hardDropScore(rows: number): number {
  return rows * 2;
}

/**
 * Calculate the new level based on total lines cleared.
 * Level advances every 10 lines.
 */
export function calculateLevel(totalLinesCleared: number, startLevel: number): number {
  return startLevel + Math.floor(totalLinesCleared / 10);
}
