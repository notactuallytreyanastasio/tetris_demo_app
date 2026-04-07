import { describe, it, expect } from 'vitest';
import {
  createEmptyBoard,
  getCell,
  setCell,
  isInBounds,
  isRowFull,
  isRowEmpty,
} from './board';
import {
  BOARD_WIDTH,
  BOARD_TOTAL_HEIGHT,
  EMPTY_CELL,
  type Cell,
} from './types';

describe('createEmptyBoard', () => {
  it('creates a board with correct dimensions', () => {
    const board = createEmptyBoard();
    expect(board.length).toBe(BOARD_TOTAL_HEIGHT);
    for (const row of board) {
      expect(row.length).toBe(BOARD_WIDTH);
    }
  });

  it('fills all cells as empty', () => {
    const board = createEmptyBoard();
    for (let r = 0; r < BOARD_TOTAL_HEIGHT; r++) {
      for (let c = 0; c < BOARD_WIDTH; c++) {
        expect(getCell(board, r, c)).toEqual(EMPTY_CELL);
      }
    }
  });
});

describe('getCell', () => {
  it('returns the cell at the given position', () => {
    const board = createEmptyBoard();
    expect(getCell(board, 0, 0)).toEqual(EMPTY_CELL);
  });

  it('returns undefined for out-of-bounds positions', () => {
    const board = createEmptyBoard();
    expect(getCell(board, -1, 0)).toBeUndefined();
    expect(getCell(board, 0, -1)).toBeUndefined();
    expect(getCell(board, BOARD_TOTAL_HEIGHT, 0)).toBeUndefined();
    expect(getCell(board, 0, BOARD_WIDTH)).toBeUndefined();
  });
});

describe('setCell', () => {
  it('returns a new board with the cell changed', () => {
    const board = createEmptyBoard();
    const block: Cell = { type: 'block', color: 'T' };
    const newBoard = setCell(board, 5, 3, block);

    expect(getCell(newBoard, 5, 3)).toEqual(block);
    // Original unchanged
    expect(getCell(board, 5, 3)).toEqual(EMPTY_CELL);
  });

  it('does not mutate other cells', () => {
    const board = createEmptyBoard();
    const block: Cell = { type: 'block', color: 'I' };
    const newBoard = setCell(board, 0, 0, block);

    expect(getCell(newBoard, 0, 1)).toEqual(EMPTY_CELL);
    expect(getCell(newBoard, 1, 0)).toEqual(EMPTY_CELL);
  });
});

describe('isInBounds', () => {
  it('returns true for valid positions', () => {
    expect(isInBounds(0, 0)).toBe(true);
    expect(isInBounds(BOARD_TOTAL_HEIGHT - 1, BOARD_WIDTH - 1)).toBe(true);
    expect(isInBounds(10, 5)).toBe(true);
  });

  it('returns false for out-of-bounds positions', () => {
    expect(isInBounds(-1, 0)).toBe(false);
    expect(isInBounds(0, -1)).toBe(false);
    expect(isInBounds(BOARD_TOTAL_HEIGHT, 0)).toBe(false);
    expect(isInBounds(0, BOARD_WIDTH)).toBe(false);
  });
});

describe('isRowFull', () => {
  it('returns false for an empty row', () => {
    const board = createEmptyBoard();
    expect(isRowFull(board, 0)).toBe(false);
  });

  it('returns true when every cell in the row is a block', () => {
    let board = createEmptyBoard();
    for (let c = 0; c < BOARD_WIDTH; c++) {
      board = setCell(board, 0, c, { type: 'block', color: 'I' });
    }
    expect(isRowFull(board, 0)).toBe(true);
  });

  it('returns false when one cell is empty', () => {
    let board = createEmptyBoard();
    for (let c = 0; c < BOARD_WIDTH - 1; c++) {
      board = setCell(board, 0, c, { type: 'block', color: 'I' });
    }
    expect(isRowFull(board, 0)).toBe(false);
  });
});

describe('isRowEmpty', () => {
  it('returns true for a fresh board row', () => {
    const board = createEmptyBoard();
    expect(isRowEmpty(board, 0)).toBe(true);
  });

  it('returns false when any cell is a block', () => {
    let board = createEmptyBoard();
    board = setCell(board, 3, 5, { type: 'block', color: 'Z' });
    expect(isRowEmpty(board, 3)).toBe(false);
  });
});
