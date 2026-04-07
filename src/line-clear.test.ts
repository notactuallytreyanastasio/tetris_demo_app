import { describe, it, expect } from 'vitest';
import { lockPiece, clearLines, detectTSpin, isLockOut } from './line-clear';
import { createEmptyBoard, setCell, getCell, isRowEmpty } from './board';
import type { ActivePiece, Board } from './types';
import { BOARD_WIDTH, BOARD_TOTAL_HEIGHT } from './types';

function fillRow(board: Board, row: number): Board {
  let b = board;
  for (let c = 0; c < BOARD_WIDTH; c++) {
    b = setCell(b, row, c, { type: 'block', color: 'I' });
  }
  return b;
}

function fillRowExcept(board: Board, row: number, exceptCol: number): Board {
  let b = board;
  for (let c = 0; c < BOARD_WIDTH; c++) {
    if (c !== exceptCol) {
      b = setCell(b, row, c, { type: 'block', color: 'I' });
    }
  }
  return b;
}

describe('lockPiece', () => {
  it('writes 4 blocks onto the board', () => {
    const board = createEmptyBoard();
    const piece: ActivePiece = { tetromino: 'T', rotation: 0, position: { row: 0, col: 4 } };
    const locked = lockPiece(board, piece);

    // T rot 0 at (0,4): blocks at (0,4), (0,5), (0,6), (1,5)
    expect(getCell(locked, 0, 4)).toEqual({ type: 'block', color: 'T' });
    expect(getCell(locked, 0, 5)).toEqual({ type: 'block', color: 'T' });
    expect(getCell(locked, 0, 6)).toEqual({ type: 'block', color: 'T' });
    expect(getCell(locked, 1, 5)).toEqual({ type: 'block', color: 'T' });
  });

  it('does not mutate the original board', () => {
    const board = createEmptyBoard();
    const piece: ActivePiece = { tetromino: 'T', rotation: 0, position: { row: 0, col: 4 } };
    lockPiece(board, piece);
    expect(getCell(board, 0, 4)).toEqual({ type: 'empty' });
  });

  it('preserves existing blocks', () => {
    let board = createEmptyBoard();
    board = setCell(board, 0, 0, { type: 'block', color: 'Z' });
    const piece: ActivePiece = { tetromino: 'O', rotation: 0, position: { row: 2, col: 4 } };
    const locked = lockPiece(board, piece);
    expect(getCell(locked, 0, 0)).toEqual({ type: 'block', color: 'Z' });
  });
});

describe('clearLines', () => {
  it('returns unchanged board when no lines are full', () => {
    const board = createEmptyBoard();
    const result = clearLines(board);
    expect(result.linesCleared).toBe(0);
    expect(result.board).toBe(board); // same reference — no copy needed
  });

  it('clears a single full row', () => {
    let board = createEmptyBoard();
    board = fillRow(board, 0);
    const result = clearLines(board);
    expect(result.linesCleared).toBe(1);
    expect(result.clearedRows).toEqual([0]);
    // After clearing, row 0 should be empty (shifted from above)
    expect(isRowEmpty(result.board, 0)).toBe(true);
  });

  it('clears two full rows (double)', () => {
    let board = createEmptyBoard();
    board = fillRow(board, 0);
    board = fillRow(board, 1);
    const result = clearLines(board);
    expect(result.linesCleared).toBe(2);
  });

  it('clears four rows (tetris)', () => {
    let board = createEmptyBoard();
    board = fillRow(board, 0);
    board = fillRow(board, 1);
    board = fillRow(board, 2);
    board = fillRow(board, 3);
    const result = clearLines(board);
    expect(result.linesCleared).toBe(4);
  });

  it('shifts rows above cleared lines down', () => {
    let board = createEmptyBoard();
    board = fillRow(board, 0);
    // Place a single block at row 1
    board = setCell(board, 1, 3, { type: 'block', color: 'Z' });
    const result = clearLines(board);
    // Row 0 was cleared, row 1 (with the Z block) should shift to row 0
    expect(getCell(result.board, 0, 3)).toEqual({ type: 'block', color: 'Z' });
  });

  it('does not clear a row with one gap', () => {
    let board = createEmptyBoard();
    board = fillRowExcept(board, 0, 5);
    const result = clearLines(board);
    expect(result.linesCleared).toBe(0);
  });

  it('clears non-consecutive rows correctly', () => {
    let board = createEmptyBoard();
    board = fillRow(board, 0);
    // Row 1 is not full
    board = setCell(board, 1, 0, { type: 'block', color: 'S' });
    board = fillRow(board, 2);

    const result = clearLines(board);
    expect(result.linesCleared).toBe(2);
    // The surviving row 1 (with S block) should now be at row 0
    expect(getCell(result.board, 0, 0)).toEqual({ type: 'block', color: 'S' });
  });

  it('maintains board dimensions after clearing', () => {
    let board = createEmptyBoard();
    board = fillRow(board, 0);
    board = fillRow(board, 1);
    const result = clearLines(board);
    expect(result.board.length).toBe(BOARD_TOTAL_HEIGHT);
    for (const row of result.board) {
      expect(row.length).toBe(BOARD_WIDTH);
    }
  });
});

describe('lockPiece + clearLines composition', () => {
  it('locking a piece that completes a row clears it', () => {
    let board = createEmptyBoard();
    // Fill row 0 except columns 4,5,6 (where T bottom row will land)
    for (let c = 0; c < BOARD_WIDTH; c++) {
      if (c < 4 || c > 6) {
        board = setCell(board, 0, c, { type: 'block', color: 'I' });
      }
    }
    const piece: ActivePiece = { tetromino: 'T', rotation: 0, position: { row: 0, col: 4 } };
    const locked = lockPiece(board, piece);
    const result = clearLines(locked);
    expect(result.linesCleared).toBe(1);
  });
});

describe('detectTSpin', () => {
  it('returns none for non-T pieces', () => {
    const board = createEmptyBoard();
    const piece: ActivePiece = { tetromino: 'I', rotation: 0, position: { row: 5, col: 3 } };
    expect(detectTSpin(board, piece, true)).toBe('none');
  });

  it('returns none when last move was not rotation', () => {
    const board = createEmptyBoard();
    const piece: ActivePiece = { tetromino: 'T', rotation: 0, position: { row: 0, col: 0 } };
    expect(detectTSpin(board, piece, false)).toBe('none');
  });

  it('detects full T-spin when 3+ corners are filled', () => {
    let board = createEmptyBoard();
    // T in rotation 0 at row 0, col 1 — center is at (0, 2)
    // Diagonals: (1,1), (1,3), (-1,1), (-1,3)
    // Bottom two are out of bounds (row -1) = filled
    // Fill top-left corner
    board = setCell(board, 1, 1, { type: 'block', color: 'I' });
    const piece: ActivePiece = { tetromino: 'T', rotation: 0, position: { row: 0, col: 1 } };
    expect(detectTSpin(board, piece, true)).toBe('full');
  });

  it('returns none when fewer than 3 corners are filled', () => {
    const board = createEmptyBoard();
    // T at row 10, col 5 — center at (10, 6), all diagonals are empty and in-bounds
    const piece: ActivePiece = { tetromino: 'T', rotation: 0, position: { row: 10, col: 5 } };
    expect(detectTSpin(board, piece, true)).toBe('none');
  });
});

describe('isLockOut', () => {
  it('returns true when any block is in hidden rows', () => {
    const piece: ActivePiece = { tetromino: 'T', rotation: 0, position: { row: 20, col: 4 } };
    // T rot 0 has block at row+1 = 21, which is hidden
    expect(isLockOut(piece)).toBe(true);
  });

  it('returns false when all blocks are in visible rows', () => {
    const piece: ActivePiece = { tetromino: 'T', rotation: 0, position: { row: 5, col: 4 } };
    expect(isLockOut(piece)).toBe(false);
  });

  it('returns true for spawn position (pieces spawn in hidden area)', () => {
    const piece: ActivePiece = { tetromino: 'I', rotation: 0, position: { row: 20, col: 3 } };
    expect(isLockOut(piece)).toBe(true);
  });

  it('returns false at row 19 for flat pieces', () => {
    // T rot 0 at row 19: blocks at rows 19 and 20 — row 20 is hidden
    const piece: ActivePiece = { tetromino: 'T', rotation: 0, position: { row: 19, col: 4 } };
    expect(isLockOut(piece)).toBe(true);

    // I rot 0 at row 19: all blocks at row 19 — all visible
    const iPiece: ActivePiece = { tetromino: 'I', rotation: 0, position: { row: 19, col: 3 } };
    expect(isLockOut(iPiece)).toBe(false);
  });
});
