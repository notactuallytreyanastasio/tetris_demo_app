import { describe, it, expect } from 'vitest';
import {
  BOARD_WIDTH,
  BOARD_VISIBLE_HEIGHT,
  BOARD_TOTAL_HEIGHT,
  ALL_TETROMINOES,
  EMPTY_CELL,
  DEFAULT_CONFIG,
  type TetrominoType,
  type RotationState,
  type Cell,
  type GamePhase,
  type InputAction,
} from './types';

describe('Board Constants', () => {
  it('has correct dimensions', () => {
    expect(BOARD_WIDTH).toBe(10);
    expect(BOARD_VISIBLE_HEIGHT).toBe(20);
    expect(BOARD_TOTAL_HEIGHT).toBe(22);
  });
});

describe('TetrominoType', () => {
  it('enumerates exactly 7 pieces', () => {
    expect(ALL_TETROMINOES).toHaveLength(7);
  });

  it('contains all standard Tetris pieces', () => {
    const expected: TetrominoType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
    expect(ALL_TETROMINOES).toEqual(expected);
  });

  it('contains no duplicates', () => {
    const unique = new Set(ALL_TETROMINOES);
    expect(unique.size).toBe(ALL_TETROMINOES.length);
  });
});

describe('RotationState', () => {
  it('has exactly 4 valid states', () => {
    const validStates: RotationState[] = [0, 1, 2, 3];
    expect(validStates).toHaveLength(4);
    // Type system enforces no other values are valid
  });
});

describe('Cell', () => {
  it('EMPTY_CELL is empty', () => {
    expect(EMPTY_CELL.type).toBe('empty');
  });

  it('block cell carries color from tetromino type', () => {
    const cell: Cell = { type: 'block', color: 'T' };
    expect(cell.type).toBe('block');
    if (cell.type === 'block') {
      expect(cell.color).toBe('T');
    }
  });
});

describe('GamePhase transitions', () => {
  it('defines all valid phases', () => {
    const phases: GamePhase[] = ['idle', 'playing', 'paused', 'game_over'];
    expect(phases).toHaveLength(4);
  });
});

describe('InputAction', () => {
  it('defines all valid actions', () => {
    const actions: InputAction[] = [
      'move_left', 'move_right', 'soft_drop', 'hard_drop',
      'rotate_cw', 'rotate_ccw', 'hold', 'pause', 'resume',
    ];
    expect(actions).toHaveLength(9);
  });
});

describe('DEFAULT_CONFIG', () => {
  it('starts at level 1', () => {
    expect(DEFAULT_CONFIG.startLevel).toBe(1);
  });

  it('shows 5 next pieces', () => {
    expect(DEFAULT_CONFIG.nextQueueSize).toBe(5);
  });

  it('has 500ms lock delay', () => {
    expect(DEFAULT_CONFIG.lockDelayMs).toBe(500);
  });

  it('allows 15 lock resets', () => {
    expect(DEFAULT_CONFIG.maxLockResets).toBe(15);
  });

  it('gravity gets faster at higher levels', () => {
    const level1 = DEFAULT_CONFIG.gravityMs(1);
    const level10 = DEFAULT_CONFIG.gravityMs(10);
    expect(level1).toBeGreaterThan(level10);
  });

  it('gravity never drops below 50ms', () => {
    const level99 = DEFAULT_CONFIG.gravityMs(99);
    expect(level99).toBeGreaterThanOrEqual(50);
  });
});
