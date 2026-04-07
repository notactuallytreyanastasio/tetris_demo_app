import type { TetrominoType, RotationState, Position } from './types';

// Each tetromino shape is defined as 4 block offsets from the piece origin
// for each of the 4 rotation states.
// Coordinates are (row, col) where +row = up, +col = right.
type ShapeTable = Record<RotationState, readonly [Position, Position, Position, Position]>;

const SHAPES: Record<TetrominoType, ShapeTable> = {
  I: {
    0: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 0, col: 3 }],
    1: [{ row: 2, col: 0 }, { row: 1, col: 0 }, { row: 0, col: 0 }, { row: -1, col: 0 }],
    2: [{ row: 0, col: 3 }, { row: 0, col: 2 }, { row: 0, col: 1 }, { row: 0, col: 0 }],
    3: [{ row: -1, col: 0 }, { row: 0, col: 0 }, { row: 1, col: 0 }, { row: 2, col: 0 }],
  },
  O: {
    0: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 1, col: 0 }, { row: 1, col: 1 }],
    1: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 1, col: 0 }, { row: 1, col: 1 }],
    2: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 1, col: 0 }, { row: 1, col: 1 }],
    3: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 1, col: 0 }, { row: 1, col: 1 }],
  },
  T: {
    0: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 1, col: 1 }],
    1: [{ row: 0, col: 0 }, { row: 1, col: 0 }, { row: 2, col: 0 }, { row: 1, col: 1 }],
    2: [{ row: 1, col: 0 }, { row: 1, col: 1 }, { row: 1, col: 2 }, { row: 0, col: 1 }],
    3: [{ row: 0, col: 1 }, { row: 1, col: 1 }, { row: 2, col: 1 }, { row: 1, col: 0 }],
  },
  S: {
    0: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 1, col: 1 }, { row: 1, col: 2 }],
    1: [{ row: 0, col: 1 }, { row: 1, col: 1 }, { row: 1, col: 0 }, { row: 2, col: 0 }],
    2: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 1, col: 1 }, { row: 1, col: 2 }],
    3: [{ row: 0, col: 1 }, { row: 1, col: 1 }, { row: 1, col: 0 }, { row: 2, col: 0 }],
  },
  Z: {
    0: [{ row: 1, col: 0 }, { row: 1, col: 1 }, { row: 0, col: 1 }, { row: 0, col: 2 }],
    1: [{ row: 0, col: 0 }, { row: 1, col: 0 }, { row: 1, col: 1 }, { row: 2, col: 1 }],
    2: [{ row: 1, col: 0 }, { row: 1, col: 1 }, { row: 0, col: 1 }, { row: 0, col: 2 }],
    3: [{ row: 0, col: 0 }, { row: 1, col: 0 }, { row: 1, col: 1 }, { row: 2, col: 1 }],
  },
  J: {
    0: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 1, col: 0 }],
    1: [{ row: 0, col: 0 }, { row: 1, col: 0 }, { row: 2, col: 0 }, { row: 0, col: 1 }],
    2: [{ row: 1, col: 0 }, { row: 1, col: 1 }, { row: 1, col: 2 }, { row: 0, col: 2 }],
    3: [{ row: 0, col: 0 }, { row: 1, col: 0 }, { row: 2, col: 0 }, { row: 2, col: -1 }],
  },
  L: {
    0: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 1, col: 2 }],
    1: [{ row: 0, col: 0 }, { row: 1, col: 0 }, { row: 2, col: 0 }, { row: 2, col: 1 }],
    2: [{ row: 1, col: 0 }, { row: 1, col: 1 }, { row: 1, col: 2 }, { row: 0, col: 0 }],
    3: [{ row: 0, col: 0 }, { row: 0, col: -1 }, { row: 1, col: 0 }, { row: 2, col: 0 }],
  },
};

export function getBlockPositions(
  tetromino: TetrominoType,
  rotation: RotationState,
  origin: Position,
): readonly Position[] {
  return SHAPES[tetromino][rotation].map(offset => ({
    row: origin.row + offset.row,
    col: origin.col + offset.col,
  }));
}

// === Spawn positions (piece origin on the board) ===
// Pieces spawn in rows 20-21 (hidden area), centered horizontally
const SPAWN_POSITIONS: Record<TetrominoType, Position> = {
  I: { row: 20, col: 3 },
  O: { row: 20, col: 4 },
  T: { row: 20, col: 3 },
  S: { row: 20, col: 3 },
  Z: { row: 20, col: 3 },
  J: { row: 20, col: 3 },
  L: { row: 20, col: 3 },
};

export function getSpawnPosition(tetromino: TetrominoType): Position {
  return SPAWN_POSITIONS[tetromino];
}

export function getSpawnRotation(): RotationState {
  return 0;
}

// === SRS Wall Kick Data ===
// Each entry is [dCol, dRow] — offset applied to the piece origin.
// Positive dRow = up, positive dCol = right.
type KickOffset = readonly [number, number];
type KickTable = Record<string, readonly KickOffset[]>;

// Standard kick table (J, L, S, Z, T)
const JLSZT_KICKS: KickTable = {
  '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

// I-piece kick table
const I_KICKS: KickTable = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

export function getKickOffsets(
  tetromino: TetrominoType,
  fromRotation: RotationState,
  toRotation: RotationState,
): readonly KickOffset[] {
  const key = `${fromRotation}>${toRotation}`;
  if (tetromino === 'O') return [[0, 0]]; // O never kicks
  const table = tetromino === 'I' ? I_KICKS : JLSZT_KICKS;
  return table[key] ?? [[0, 0]];
}

export function rotateCW(rotation: RotationState): RotationState {
  return ((rotation + 1) % 4) as RotationState;
}

export function rotateCCW(rotation: RotationState): RotationState {
  return ((rotation + 3) % 4) as RotationState;
}
