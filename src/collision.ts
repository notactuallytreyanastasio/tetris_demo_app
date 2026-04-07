import type { Board, ActivePiece, Position, RotationState, TetrominoType } from './types';
import { getCell, isInBounds } from './board';
import { getBlockPositions, getKickOffsets, rotateCW, rotateCCW } from './tetrominoes';

export function isPositionValid(board: Board, tetromino: TetrominoType, rotation: RotationState, origin: Position): boolean {
  const blocks = getBlockPositions(tetromino, rotation, origin);
  return blocks.every(({ row, col }) => {
    if (!isInBounds(row, col)) return false;
    const cell = getCell(board, row, col);
    return cell !== undefined && cell.type === 'empty';
  });
}

export function isPieceValid(board: Board, piece: ActivePiece): boolean {
  return isPositionValid(board, piece.tetromino, piece.rotation, piece.position);
}

export function tryMove(board: Board, piece: ActivePiece, dRow: number, dCol: number): ActivePiece | null {
  const newPosition: Position = {
    row: piece.position.row + dRow,
    col: piece.position.col + dCol,
  };
  const newPiece: ActivePiece = { ...piece, position: newPosition };
  return isPieceValid(board, newPiece) ? newPiece : null;
}

export function moveLeft(board: Board, piece: ActivePiece): ActivePiece | null {
  return tryMove(board, piece, 0, -1);
}

export function moveRight(board: Board, piece: ActivePiece): ActivePiece | null {
  return tryMove(board, piece, 0, 1);
}

export function softDrop(board: Board, piece: ActivePiece): ActivePiece | null {
  return tryMove(board, piece, -1, 0);
}

export function hardDrop(board: Board, piece: ActivePiece): { piece: ActivePiece; distance: number } {
  let current = piece;
  let distance = 0;
  while (true) {
    const next = tryMove(board, current, -1, 0);
    if (next === null) break;
    current = next;
    distance++;
  }
  return { piece: current, distance };
}

export function isOnSurface(board: Board, piece: ActivePiece): boolean {
  return tryMove(board, piece, -1, 0) === null;
}

export type RotateResult = {
  readonly piece: ActivePiece;
  readonly wasKick: boolean; // true if a non-zero kick offset was used
};

export function tryRotateCW(board: Board, piece: ActivePiece): RotateResult | null {
  const toRotation = rotateCW(piece.rotation);
  return tryRotateWithKicks(board, piece, toRotation);
}

export function tryRotateCCW(board: Board, piece: ActivePiece): RotateResult | null {
  const toRotation = rotateCCW(piece.rotation);
  return tryRotateWithKicks(board, piece, toRotation);
}

function tryRotateWithKicks(board: Board, piece: ActivePiece, toRotation: RotationState): RotateResult | null {
  const kicks = getKickOffsets(piece.tetromino, piece.rotation, toRotation);
  for (let i = 0; i < kicks.length; i++) {
    const kick = kicks[i]!;
    const [dCol, dRow] = kick;
    const newOrigin: Position = {
      row: piece.position.row + dRow,
      col: piece.position.col + dCol,
    };
    if (isPositionValid(board, piece.tetromino, toRotation, newOrigin)) {
      return {
        piece: { tetromino: piece.tetromino, rotation: toRotation, position: newOrigin },
        wasKick: i > 0,
      };
    }
  }
  return null;
}
