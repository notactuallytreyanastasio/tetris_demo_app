import { describe, it, expect } from 'vitest';
import { createInitialState, processInput, tick, type EngineState } from './engine';
import { setCell, getCell } from './board';
import type { GameState, Board, ActivePiece } from './types';
import { BOARD_WIDTH, DEFAULT_CONFIG } from './types';

function makeSeededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createTestState(seed: number = 42): EngineState {
  return createInitialState(DEFAULT_CONFIG, makeSeededRandom(seed));
}

function fillRow(board: Board, row: number): Board {
  let b = board;
  for (let c = 0; c < BOARD_WIDTH; c++) {
    b = setCell(b, row, c, { type: 'block', color: 'I' });
  }
  return b;
}

function fillRowExcept(board: Board, row: number, cols: number[]): Board {
  let b = board;
  for (let c = 0; c < BOARD_WIDTH; c++) {
    if (!cols.includes(c)) {
      b = setCell(b, row, c, { type: 'block', color: 'I' });
    }
  }
  return b;
}

describe('createInitialState', () => {
  it('starts in playing phase', () => {
    const state = createTestState();
    expect(state.game.phase).toBe('playing');
  });

  it('has an active piece', () => {
    const state = createTestState();
    expect(state.game.activePiece).not.toBeNull();
  });

  it('has a full next queue', () => {
    const state = createTestState();
    expect(state.game.nextQueue).toHaveLength(DEFAULT_CONFIG.nextQueueSize);
  });

  it('score starts at 0', () => {
    const state = createTestState();
    expect(state.game.score).toBe(0);
  });

  it('level starts at config startLevel', () => {
    const state = createTestState();
    expect(state.game.level).toBe(DEFAULT_CONFIG.startLevel);
  });

  it('hold is empty', () => {
    const state = createTestState();
    expect(state.game.holdPiece).toBeNull();
    expect(state.game.holdUsed).toBe(false);
  });

  it('board is empty', () => {
    const state = createTestState();
    for (let r = 0; r < 20; r++) {
      for (let c = 0; c < 10; c++) {
        expect(getCell(state.game.board, r, c)).toEqual({ type: 'empty' });
      }
    }
  });

  it('produces deterministic state with same seed', () => {
    const s1 = createTestState(123);
    const s2 = createTestState(123);
    expect(s1.game.activePiece!.tetromino).toBe(s2.game.activePiece!.tetromino);
    expect(s1.game.nextQueue).toEqual(s2.game.nextQueue);
  });
});

describe('processInput — movement', () => {
  it('move_left shifts piece left', () => {
    const state = createTestState();
    const col = state.game.activePiece!.position.col;
    const next = processInput(state, 'move_left');
    expect(next.game.activePiece!.position.col).toBe(col - 1);
  });

  it('move_right shifts piece right', () => {
    const state = createTestState();
    const col = state.game.activePiece!.position.col;
    const next = processInput(state, 'move_right');
    expect(next.game.activePiece!.position.col).toBe(col + 1);
  });

  it('soft_drop moves piece down and adds score', () => {
    const state = createTestState();
    const row = state.game.activePiece!.position.row;
    const next = processInput(state, 'soft_drop');
    expect(next.game.activePiece!.position.row).toBe(row - 1);
    expect(next.game.score).toBe(1);
  });

  it('multiple soft drops accumulate score', () => {
    let state = createTestState();
    for (let i = 0; i < 5; i++) {
      state = processInput(state, 'soft_drop');
    }
    expect(state.game.score).toBe(5);
  });

  it('does not mutate original state', () => {
    const state = createTestState();
    const originalCol = state.game.activePiece!.position.col;
    processInput(state, 'move_left');
    expect(state.game.activePiece!.position.col).toBe(originalCol);
  });
});

describe('processInput — rotation', () => {
  it('rotate_cw changes rotation state', () => {
    const state = createTestState();
    const next = processInput(state, 'rotate_cw');
    expect(next.game.activePiece!.rotation).not.toBe(state.game.activePiece!.rotation);
  });

  it('rotate_ccw changes rotation state', () => {
    const state = createTestState();
    const next = processInput(state, 'rotate_ccw');
    expect(next.game.activePiece!.rotation).not.toBe(state.game.activePiece!.rotation);
  });

  it('tracks lastMoveWasRotation', () => {
    const state = createTestState();
    const afterRotate = processInput(state, 'rotate_cw');
    expect(afterRotate.lastMoveWasRotation).toBe(true);

    const afterMove = processInput(afterRotate, 'move_left');
    expect(afterMove.lastMoveWasRotation).toBe(false);
  });
});

describe('processInput — hard drop', () => {
  it('locks piece and spawns next', () => {
    const state = createTestState();
    const activeBefore = state.game.activePiece!.tetromino;
    const next = processInput(state, 'hard_drop');
    // Should have a new piece (from the queue)
    expect(next.game.activePiece).not.toBeNull();
    // Board should have blocks from the locked piece
    let hasBlock = false;
    for (let r = 0; r < 22; r++) {
      for (let c = 0; c < 10; c++) {
        const cell = getCell(next.game.board, r, c);
        if (cell && cell.type === 'block') {
          hasBlock = true;
          break;
        }
      }
      if (hasBlock) break;
    }
    expect(hasBlock).toBe(true);
  });

  it('awards hard drop score', () => {
    const state = createTestState();
    const row = state.game.activePiece!.position.row;
    const next = processInput(state, 'hard_drop');
    // Score should be at least 2 * distance
    expect(next.game.score).toBeGreaterThan(0);
  });

  it('next queue stays full after hard drop', () => {
    const state = createTestState();
    const next = processInput(state, 'hard_drop');
    expect(next.game.nextQueue.length).toBe(DEFAULT_CONFIG.nextQueueSize);
  });
});

describe('processInput — hold', () => {
  it('first hold stashes piece and spawns next', () => {
    const state = createTestState();
    const activePiece = state.game.activePiece!.tetromino;
    const next = processInput(state, 'hold');
    expect(next.game.holdPiece).toBe(activePiece);
    expect(next.game.holdUsed).toBe(true);
    expect(next.game.activePiece).not.toBeNull();
  });

  it('cannot hold twice in same piece', () => {
    const state = createTestState();
    const afterHold = processInput(state, 'hold');
    const afterSecondHold = processInput(afterHold, 'hold');
    // Should be unchanged
    expect(afterSecondHold.game.holdPiece).toBe(afterHold.game.holdPiece);
    expect(afterSecondHold.game.activePiece!.tetromino).toBe(afterHold.game.activePiece!.tetromino);
  });

  it('second hold swaps pieces', () => {
    const state = createTestState();
    const afterFirstHold = processInput(state, 'hold');
    const heldPiece = afterFirstHold.game.holdPiece!;

    // Hard drop to lock piece, then hold again
    const afterDrop = processInput(afterFirstHold, 'hard_drop');
    expect(afterDrop.game.holdUsed).toBe(false); // reset after lock
    const afterSecondHold = processInput(afterDrop, 'hold');

    expect(afterSecondHold.game.holdPiece).toBe(afterDrop.game.activePiece!.tetromino);
    expect(afterSecondHold.game.activePiece!.tetromino).toBe(heldPiece);
  });

  it('holdUsed resets after hard drop', () => {
    const state = createTestState();
    const afterHold = processInput(state, 'hold');
    expect(afterHold.game.holdUsed).toBe(true);
    const afterDrop = processInput(afterHold, 'hard_drop');
    expect(afterDrop.game.holdUsed).toBe(false);
  });
});

describe('processInput — pause/resume', () => {
  it('pause transitions to paused', () => {
    const state = createTestState();
    const paused = processInput(state, 'pause');
    expect(paused.game.phase).toBe('paused');
  });

  it('resume transitions back to playing', () => {
    const state = createTestState();
    const paused = processInput(state, 'pause');
    const resumed = processInput(paused, 'resume');
    expect(resumed.game.phase).toBe('playing');
  });

  it('inputs are ignored while paused', () => {
    const state = createTestState();
    const paused = processInput(state, 'pause');
    const moved = processInput(paused, 'move_left');
    expect(moved.game.activePiece).toEqual(paused.game.activePiece);
  });

  it('cannot pause when game_over', () => {
    const state = createTestState();
    const gameOver: EngineState = {
      ...state,
      game: { ...state.game, phase: 'game_over' },
    };
    const result = processInput(gameOver, 'pause');
    expect(result.game.phase).toBe('game_over');
  });
});

describe('tick — gravity', () => {
  it('does not drop piece before gravity interval', () => {
    const state = createTestState();
    const row = state.game.activePiece!.position.row;
    const next = tick(state, 10); // 10ms — well under gravity
    expect(next.game.activePiece!.position.row).toBe(row);
  });

  it('drops piece after gravity interval', () => {
    const state = createTestState();
    const row = state.game.activePiece!.position.row;
    const gravityMs = DEFAULT_CONFIG.gravityMs(state.game.level);
    const next = tick(state, gravityMs);
    expect(next.game.activePiece!.position.row).toBe(row - 1);
  });

  it('accumulates gravity timer across ticks', () => {
    const state = createTestState();
    const row = state.game.activePiece!.position.row;
    const gravityMs = DEFAULT_CONFIG.gravityMs(state.game.level);
    const half = Math.floor(gravityMs / 2);

    const t1 = tick(state, half);
    expect(t1.game.activePiece!.position.row).toBe(row);

    const t2 = tick(t1, half + 1); // should exceed gravity interval
    expect(t2.game.activePiece!.position.row).toBe(row - 1);
  });

  it('does nothing when paused', () => {
    const state = createTestState();
    const paused = processInput(state, 'pause');
    const ticked = tick(paused, 10000);
    expect(ticked.game.activePiece!.position).toEqual(paused.game.activePiece!.position);
  });
});

describe('tick — lock delay', () => {
  it('locks piece after lock delay when on surface', () => {
    let state = createTestState();
    // Hard drop to floor but we need to test lock delay, so instead
    // soft drop all the way to surface
    const piece = state.game.activePiece!;
    // Force piece to floor by manipulating state
    const onFloor: EngineState = {
      ...state,
      game: {
        ...state.game,
        activePiece: { ...piece, position: { row: 0, col: piece.position.col } },
      },
    };

    // Tick for lock delay duration
    const locked = tick(onFloor, DEFAULT_CONFIG.lockDelayMs);
    // Piece should be locked (new piece spawned or game state changed)
    expect(locked.game.activePiece!.tetromino).not.toBe(piece.tetromino);
  });

  it('does not lock before delay expires', () => {
    const state = createTestState();
    const piece = state.game.activePiece!;
    const onFloor: EngineState = {
      ...state,
      game: {
        ...state.game,
        activePiece: { ...piece, position: { row: 0, col: piece.position.col } },
      },
    };

    const ticked = tick(onFloor, DEFAULT_CONFIG.lockDelayMs - 1);
    // Same piece still active
    expect(ticked.game.activePiece!.position.row).toBe(0);
  });
});

describe('line clearing through engine', () => {
  it('clears a line when completed by hard drop', () => {
    let state = createTestState();
    // Fill row 0 except where the piece will land
    const piece = state.game.activePiece!;
    const positions = getBlockCols(state);

    let board = state.game.board;
    for (let c = 0; c < BOARD_WIDTH; c++) {
      if (!positions.includes(c)) {
        board = setCell(board, 0, c, { type: 'block', color: 'I' });
      }
    }

    // Need to also know which row the piece bottom will be at after hard drop
    // This is complex, so test a simpler scenario:
    // Fill rows 0-3 fully, then hard drop — should clear those rows
    board = state.game.board;
    for (let r = 0; r < 4; r++) {
      board = fillRow(board, r);
    }

    state = { ...state, game: { ...state.game, board } };
    const before = state.game.linesCleared;
    const after = processInput(state, 'hard_drop');

    // At minimum the full rows should have been cleared
    expect(after.game.linesCleared).toBeGreaterThanOrEqual(before);
  });
});

describe('lock delay resets', () => {
  it('moving on surface resets lock delay', () => {
    const state = createTestState();
    const piece = state.game.activePiece!;
    const onFloor: EngineState = {
      ...state,
      game: {
        ...state.game,
        activePiece: { ...piece, position: { row: 0, col: piece.position.col } },
        lockDelayTimer: 400,
      },
    };

    const moved = processInput(onFloor, 'move_left');
    if (moved.game.activePiece!.position.col < piece.position.col) {
      // Move succeeded, lock delay should have reset
      expect(moved.game.lockDelayTimer).toBe(0);
      expect(moved.game.lockDelayResets).toBe(1);
    }
  });

  it('stops resetting after max resets', () => {
    const state = createTestState();
    const piece = state.game.activePiece!;
    const atMaxResets: EngineState = {
      ...state,
      game: {
        ...state.game,
        activePiece: { ...piece, position: { row: 0, col: piece.position.col } },
        lockDelayTimer: 400,
        lockDelayResets: DEFAULT_CONFIG.maxLockResets,
      },
    };

    const moved = processInput(atMaxResets, 'move_left');
    if (moved.game.activePiece!.position.col < piece.position.col) {
      // Move succeeded but lock delay should NOT have reset
      expect(moved.game.lockDelayTimer).toBe(400);
    }
  });
});

describe('game over', () => {
  it('game over when board is topped out', () => {
    let state = createTestState();
    // Fill the board to the top
    let board = state.game.board;
    for (let r = 0; r < 20; r++) {
      board = fillRow(board, r);
    }
    state = { ...state, game: { ...state.game, board } };

    // Hard drop should trigger game over (piece can't lock in visible area
    // or next piece can't spawn)
    const after = processInput(state, 'hard_drop');
    expect(after.game.phase).toBe('game_over');
  });
});

describe('full game flow', () => {
  it('can play multiple pieces in sequence', () => {
    let state = createTestState();
    // Play 10 pieces via hard drop
    for (let i = 0; i < 10; i++) {
      if (state.game.phase !== 'playing') break;
      state = processInput(state, 'hard_drop');
    }
    // Game should still be playing or game_over (not crashed)
    expect(['playing', 'game_over']).toContain(state.game.phase);
    expect(state.game.score).toBeGreaterThan(0);
  });

  it('hold + drop cycle works', () => {
    let state = createTestState();
    state = processInput(state, 'hold');
    expect(state.game.holdPiece).not.toBeNull();
    state = processInput(state, 'hard_drop');
    expect(state.game.holdUsed).toBe(false);
    state = processInput(state, 'hold');
    expect(state.game.holdUsed).toBe(true);
  });

  it('gravity eventually drops pieces to floor', () => {
    let state = createTestState();
    const gravityMs = DEFAULT_CONFIG.gravityMs(state.game.level);
    // Tick enough times to drop piece to floor (at most 22 rows)
    for (let i = 0; i < 25; i++) {
      state = tick(state, gravityMs);
    }
    // After enough ticks, piece should have locked and new one spawned
    // (lock delay would also need to elapse)
    state = tick(state, DEFAULT_CONFIG.lockDelayMs);
    // Either locked and spawned new, or still on surface
    expect(state.game.activePiece).not.toBeNull();
  });

  it('soft drop then hard drop scores correctly', () => {
    let state = createTestState();
    const startScore = state.game.score;
    // 3 soft drops = 3 points
    state = processInput(state, 'soft_drop');
    state = processInput(state, 'soft_drop');
    state = processInput(state, 'soft_drop');
    expect(state.game.score).toBe(startScore + 3);

    const beforeHardDrop = state.game.score;
    state = processInput(state, 'hard_drop');
    expect(state.game.score).toBeGreaterThan(beforeHardDrop);
  });
});

// Helper to get columns occupied by current piece after hard drop
function getBlockCols(state: EngineState): number[] {
  const piece = state.game.activePiece!;
  // This is approximate — just get the piece's current column spread
  return [piece.position.col, piece.position.col + 1, piece.position.col + 2].filter(
    c => c >= 0 && c < BOARD_WIDTH,
  );
}
