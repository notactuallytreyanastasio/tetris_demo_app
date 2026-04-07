import {
  BOARD_WIDTH,
  BOARD_TOTAL_HEIGHT,
  EMPTY_CELL,
  type Cell,
  type Board,
  type BoardRow,
} from './types';

export function createEmptyRow(): BoardRow {
  return Array.from({ length: BOARD_WIDTH }, () => EMPTY_CELL) as unknown as BoardRow;
}

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_TOTAL_HEIGHT }, () => createEmptyRow()) as unknown as Board;
}

export function getCell(board: Board, row: number, col: number): Cell | undefined {
  if (!isInBounds(row, col)) return undefined;
  return board[row]![col]!;
}

export function setCell(board: Board, row: number, col: number, cell: Cell): Board {
  const newBoard = board.map((r, ri) => {
    if (ri !== row) return r;
    return r.map((c, ci) => (ci === col ? cell : c)) as unknown as BoardRow;
  }) as unknown as Board;
  return newBoard;
}

export function isInBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_TOTAL_HEIGHT && col >= 0 && col < BOARD_WIDTH;
}

export function isRowFull(board: Board, row: number): boolean {
  return board[row]!.every(cell => cell.type === 'block');
}

export function isRowEmpty(board: Board, row: number): boolean {
  return board[row]!.every(cell => cell.type === 'empty');
}
