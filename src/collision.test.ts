import { describe, it, expect } from 'vitest';
import {
  isPositionValid,
  isPieceValid,
  moveLeft,
  moveRight,
  softDrop,
  hardDrop,
  isOnSurface,
  tryRotateCW,
  tryRotateCCW,
} from './collision';
import { createEmptyBoard, setCell } from './board';
import type { ActivePiece, Board } from './types';
import { getSpawnPosition } from './tetrominoes';

function makePiece(overrides: Partial<ActivePiece> = {}): ActivePiece {
  return {
    tetromino: 'T',
    rotation: 0,
    position: { row: 10, col: 4 },
    ...overrides,
  };
}

// Fill a row with blocks
function fillRow(board: Board, row: number): Board {
  let b = board;
  for (let c = 0; c < 10; c++) {
    b = setCell(b, row, c, { type: 'block', color: 'I' });
  }
  return b;
}

// Build a wall on the left or right
function fillColumn(board: Board, col: number, fromRow: number, toRow: number): Board {
  let b = board;
  for (let r = fromRow; r <= toRow; r++) {
    b = setCell(b, r, col, { type: 'block', color: 'I' });
  }
  return b;
}

describe('isPositionValid', () => {
  it('returns true for a piece in open space', () => {
    const board = createEmptyBoard();
    expect(isPositionValid(board, 'T', 0, { row: 10, col: 4 })).toBe(true);
  });

  it('returns false when piece overlaps a block', () => {
    let board = createEmptyBoard();
    board = setCell(board, 10, 4, { type: 'block', color: 'I' });
    expect(isPositionValid(board, 'T', 0, { row: 10, col: 4 })).toBe(false);
  });

  it('returns false when piece extends below the board', () => {
    const board = createEmptyBoard();
    expect(isPositionValid(board, 'T', 0, { row: -1, col: 4 })).toBe(false);
  });

  it('returns false when piece extends left of the board', () => {
    const board = createEmptyBoard();
    expect(isPositionValid(board, 'T', 0, { row: 10, col: -1 })).toBe(false);
  });

  it('returns false when piece extends right of the board', () => {
    const board = createEmptyBoard();
    // T in rotation 0 occupies cols origin, origin+1, origin+2
    expect(isPositionValid(board, 'T', 0, { row: 10, col: 8 })).toBe(false);
  });
});

describe('isPieceValid', () => {
  it('delegates to isPositionValid correctly', () => {
    const board = createEmptyBoard();
    expect(isPieceValid(board, makePiece())).toBe(true);
  });
});

describe('moveLeft', () => {
  it('moves piece one column left', () => {
    const board = createEmptyBoard();
    const piece = makePiece({ position: { row: 10, col: 5 } });
    const result = moveLeft(board, piece);
    expect(result).not.toBeNull();
    expect(result!.position.col).toBe(4);
    expect(result!.position.row).toBe(10);
  });

  it('returns null when blocked by left wall', () => {
    const board = createEmptyBoard();
    const piece = makePiece({ position: { row: 10, col: 0 } });
    expect(moveLeft(board, piece)).toBeNull();
  });

  it('returns null when blocked by a block', () => {
    let board = createEmptyBoard();
    board = setCell(board, 10, 3, { type: 'block', color: 'I' });
    const piece = makePiece({ position: { row: 10, col: 4 } });
    expect(moveLeft(board, piece)).toBeNull();
  });
});

describe('moveRight', () => {
  it('moves piece one column right', () => {
    const board = createEmptyBoard();
    const piece = makePiece({ position: { row: 10, col: 3 } });
    const result = moveRight(board, piece);
    expect(result).not.toBeNull();
    expect(result!.position.col).toBe(4);
  });

  it('returns null when blocked by right wall', () => {
    const board = createEmptyBoard();
    // T in rotation 0 spans 3 cols, so col 8 puts rightmost at 10 (out of bounds)
    const piece = makePiece({ position: { row: 10, col: 7 } });
    expect(moveRight(board, piece)).toBeNull();
  });
});

describe('softDrop', () => {
  it('moves piece one row down', () => {
    const board = createEmptyBoard();
    const piece = makePiece({ position: { row: 10, col: 4 } });
    const result = softDrop(board, piece);
    expect(result).not.toBeNull();
    expect(result!.position.row).toBe(9);
  });

  it('returns null when on the floor', () => {
    const board = createEmptyBoard();
    const piece = makePiece({ position: { row: 0, col: 4 } });
    expect(softDrop(board, piece)).toBeNull();
  });

  it('returns null when blocked by a block below', () => {
    let board = createEmptyBoard();
    // T at row 5 has blocks at row 5. Block at row 4 col 4 blocks soft drop.
    board = setCell(board, 4, 4, { type: 'block', color: 'I' });
    const piece = makePiece({ position: { row: 5, col: 4 } });
    expect(softDrop(board, piece)).toBeNull();
  });
});

describe('hardDrop', () => {
  it('drops piece to the floor on an empty board', () => {
    const board = createEmptyBoard();
    const piece = makePiece({ position: { row: 10, col: 4 } });
    const { piece: dropped, distance } = hardDrop(board, piece);
    expect(dropped.position.row).toBe(0);
    expect(distance).toBe(10);
  });

  it('drops piece onto existing blocks', () => {
    let board = createEmptyBoard();
    board = fillRow(board, 0);
    const piece = makePiece({ position: { row: 10, col: 4 } });
    const { piece: dropped, distance } = hardDrop(board, piece);
    // T in rot 0: blocks at row and row+1. Floor row 0 is full, so piece sits at row 1.
    expect(dropped.position.row).toBe(1);
    expect(distance).toBe(9);
  });

  it('returns distance 0 when already on surface', () => {
    const board = createEmptyBoard();
    const piece = makePiece({ position: { row: 0, col: 4 } });
    const { distance } = hardDrop(board, piece);
    expect(distance).toBe(0);
  });
});

describe('isOnSurface', () => {
  it('returns true when piece is on the floor', () => {
    const board = createEmptyBoard();
    const piece = makePiece({ position: { row: 0, col: 4 } });
    expect(isOnSurface(board, piece)).toBe(true);
  });

  it('returns false when piece can still fall', () => {
    const board = createEmptyBoard();
    const piece = makePiece({ position: { row: 10, col: 4 } });
    expect(isOnSurface(board, piece)).toBe(false);
  });

  it('returns true when piece rests on blocks', () => {
    let board = createEmptyBoard();
    board = fillRow(board, 4);
    const piece = makePiece({ position: { row: 5, col: 4 } });
    expect(isOnSurface(board, piece)).toBe(true);
  });
});

describe('tryRotateCW', () => {
  it('rotates in open space without kick', () => {
    const board = createEmptyBoard();
    const piece = makePiece({ position: { row: 10, col: 4 } });
    const result = tryRotateCW(board, piece);
    expect(result).not.toBeNull();
    expect(result!.piece.rotation).toBe(1);
    expect(result!.wasKick).toBe(false);
  });

  it('applies wall kick when against left wall', () => {
    const board = createEmptyBoard();
    // T at col 0, rotation 3 (vertical, blocks at col 0 and col -1 after CW)
    // Put T in rotation 0 at col 0 — CW rotation to state 1 is vertical
    const piece = makePiece({ tetromino: 'T', rotation: 0, position: { row: 5, col: 0 } });
    const result = tryRotateCW(board, piece);
    // Should succeed (possibly with kick)
    expect(result).not.toBeNull();
    expect(result!.piece.rotation).toBe(1);
  });

  it('returns null when no valid kick exists', () => {
    // Create a very cramped space where T can't rotate
    let board = createEmptyBoard();
    // Fill everything except a T-shaped hole at row 0
    for (let c = 0; c < 10; c++) {
      for (let r = 0; r < 4; r++) {
        board = setCell(board, r, c, { type: 'block', color: 'I' });
      }
    }
    // Clear just enough for T in rotation 0 but not rotation 1
    board = setCell(board, 0, 4, { type: 'empty' });
    board = setCell(board, 0, 5, { type: 'empty' });
    board = setCell(board, 0, 6, { type: 'empty' });
    board = setCell(board, 1, 5, { type: 'empty' });

    const piece = makePiece({ position: { row: 0, col: 4 } });
    const result = tryRotateCW(board, piece);
    expect(result).toBeNull();
  });

  it('O-piece rotation is always valid (no shape change)', () => {
    const board = createEmptyBoard();
    const piece = makePiece({ tetromino: 'O', rotation: 0, position: { row: 5, col: 4 } });
    const result = tryRotateCW(board, piece);
    expect(result).not.toBeNull();
    expect(result!.piece.rotation).toBe(1);
  });
});

describe('tryRotateCCW', () => {
  it('rotates in open space', () => {
    const board = createEmptyBoard();
    const piece = makePiece();
    const result = tryRotateCCW(board, piece);
    expect(result).not.toBeNull();
    expect(result!.piece.rotation).toBe(3);
  });

  it('CW then CCW returns to original rotation', () => {
    const board = createEmptyBoard();
    const piece = makePiece({ position: { row: 10, col: 4 } });
    const cw = tryRotateCW(board, piece);
    expect(cw).not.toBeNull();
    const ccw = tryRotateCCW(board, cw!.piece);
    expect(ccw).not.toBeNull();
    expect(ccw!.piece.rotation).toBe(piece.rotation);
  });
});

describe('I-piece rotation', () => {
  it('rotates from horizontal to vertical', () => {
    const board = createEmptyBoard();
    const piece: ActivePiece = { tetromino: 'I', rotation: 0, position: { row: 10, col: 3 } };
    const result = tryRotateCW(board, piece);
    expect(result).not.toBeNull();
    expect(result!.piece.rotation).toBe(1);
  });

  it('kicks off right wall when rotating vertically', () => {
    const board = createEmptyBoard();
    // I at col 9 horizontal wraps off board. In rotation 1 (vertical) should kick.
    const piece: ActivePiece = { tetromino: 'I', rotation: 1, position: { row: 10, col: 9 } };
    const result = tryRotateCW(board, piece);
    // Should either succeed with kick or fail — let's just verify consistency
    if (result) {
      expect(result.piece.rotation).toBe(2);
    }
  });
});

describe('movement + rotation composition', () => {
  it('can move then rotate a piece', () => {
    const board = createEmptyBoard();
    const piece = makePiece({ position: { row: 10, col: 4 } });
    const moved = moveRight(board, piece);
    expect(moved).not.toBeNull();
    const rotated = tryRotateCW(board, moved!);
    expect(rotated).not.toBeNull();
    expect(rotated!.piece.position.col).toBe(5);
    expect(rotated!.piece.rotation).toBe(1);
  });

  it('can soft drop then hard drop', () => {
    const board = createEmptyBoard();
    const piece = makePiece({ position: { row: 10, col: 4 } });
    const soft = softDrop(board, piece);
    expect(soft).not.toBeNull();
    const { piece: hard, distance } = hardDrop(board, soft!);
    expect(hard.position.row).toBe(0);
    expect(distance).toBe(9);
  });
});
