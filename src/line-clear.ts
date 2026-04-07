import type { Board, ActivePiece, Cell, TSpinType } from './types';
import { BOARD_WIDTH, BOARD_TOTAL_HEIGHT } from './types';
import { setCell, isRowFull, createEmptyRow, getCell } from './board';
import { getBlockPositions } from './tetrominoes';

/**
 * Lock the active piece onto the board by writing its blocks as filled cells.
 * Returns the new board. Does not clear lines.
 */
export function lockPiece(board: Board, piece: ActivePiece): Board {
  const blocks = getBlockPositions(piece.tetromino, piece.rotation, piece.position);
  let newBoard = board;
  for (const { row, col } of blocks) {
    const cell: Cell = { type: 'block', color: piece.tetromino };
    newBoard = setCell(newBoard, row, col, cell);
  }
  return newBoard;
}

export type LineClearResult = {
  readonly board: Board;
  readonly linesCleared: number;
  readonly clearedRows: readonly number[];
};

/**
 * Find and remove all full rows, shifting rows above down.
 * Returns the new board and how many lines were cleared.
 */
export function clearLines(board: Board): LineClearResult {
  const clearedRows: number[] = [];

  for (let r = 0; r < BOARD_TOTAL_HEIGHT; r++) {
    if (isRowFull(board, r)) {
      clearedRows.push(r);
    }
  }

  if (clearedRows.length === 0) {
    return { board, linesCleared: 0, clearedRows: [] };
  }

  // Build new board: collect non-cleared rows bottom-to-top, pad top with empty rows
  const survivingRows: Board[number][] = [];
  for (let r = 0; r < BOARD_TOTAL_HEIGHT; r++) {
    if (!clearedRows.includes(r)) {
      survivingRows.push(board[r]!);
    }
  }

  // Pad the top with empty rows to maintain board height
  while (survivingRows.length < BOARD_TOTAL_HEIGHT) {
    survivingRows.push(createEmptyRow());
  }

  return {
    board: survivingRows as unknown as Board,
    linesCleared: clearedRows.length,
    clearedRows,
  };
}

/**
 * Detect T-spin after a T-piece rotation lands.
 * Must be called BEFORE lockPiece (checks diagonal corners of T center on the board).
 *
 * A T-spin requires:
 * 1. Piece is T
 * 2. Last successful move was a rotation
 * 3. At least 3 of 4 diagonal corners of T center are filled or out-of-bounds
 *
 * Mini T-spin: exactly 1 of the 2 "front" corners (based on rotation facing) is empty
 */
export function detectTSpin(board: Board, piece: ActivePiece, wasRotation: boolean): TSpinType {
  if (piece.tetromino !== 'T') return 'none';
  if (!wasRotation) return 'none';

  // T center position depends on rotation state
  // In our shape table, T center is at offset (row, col) depending on rotation:
  // rot 0: center at origin + (0,1), top at (1,1)
  // rot 1: center at origin + (1,0), right at (1,1)
  // rot 2: center at origin + (1,1), bottom at (0,1)
  // rot 3: center at origin + (1,1), left at (1,0)
  const centerOffsets: Record<number, { row: number; col: number }> = {
    0: { row: 0, col: 1 },
    1: { row: 1, col: 0 },
    2: { row: 1, col: 1 },
    3: { row: 1, col: 1 },
  };

  const centerOffset = centerOffsets[piece.rotation]!;
  const centerRow = piece.position.row + centerOffset.row;
  const centerCol = piece.position.col + centerOffset.col;

  // Check all 4 diagonal corners
  const diagonals: [number, number][] = [
    [centerRow + 1, centerCol - 1], // top-left
    [centerRow + 1, centerCol + 1], // top-right
    [centerRow - 1, centerCol - 1], // bottom-left
    [centerRow - 1, centerCol + 1], // bottom-right
  ];

  let filledCorners = 0;
  for (const [r, c] of diagonals) {
    const cell = getCell(board, r, c);
    // Out of bounds or block counts as filled
    if (cell === undefined || cell.type === 'block') {
      filledCorners++;
    }
  }

  if (filledCorners >= 3) {
    return 'full';
  }

  return 'none';
}

/**
 * Check if locking a piece results in game over.
 * Game over if any locked block is in the hidden rows (row >= 20).
 */
export function isLockOut(piece: ActivePiece): boolean {
  const blocks = getBlockPositions(piece.tetromino, piece.rotation, piece.position);
  return blocks.some(({ row }) => row >= 20);
}
