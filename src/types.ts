// === Board Constants ===
export const BOARD_WIDTH = 10 as const;
export const BOARD_VISIBLE_HEIGHT = 20 as const;
export const BOARD_HIDDEN_HEIGHT = 2 as const;
export const BOARD_TOTAL_HEIGHT = (BOARD_VISIBLE_HEIGHT + BOARD_HIDDEN_HEIGHT) as 22;

// === Tetromino Types ===
export type TetrominoType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';
export const ALL_TETROMINOES: readonly TetrominoType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'] as const;

// === Rotation States ===
export type RotationState = 0 | 1 | 2 | 3; // 0=spawn, 1=R(CW), 2=180, 3=L(CCW)

// === Position ===
export type Position = {
  readonly row: number;
  readonly col: number;
};

// === Cell State ===
export type CellColor = TetrominoType; // color is derived from piece type
export type Cell = { readonly type: 'empty' } | { readonly type: 'block'; readonly color: CellColor };

export const EMPTY_CELL: Cell = { type: 'empty' } as const;

// === Active Piece ===
export type ActivePiece = {
  readonly tetromino: TetrominoType;
  readonly rotation: RotationState;
  readonly position: Position; // position of the piece's origin on the board
};

// === Board ===
// Row 0 = bottom, Row 21 = top hidden row
// Each row is exactly BOARD_WIDTH cells
export type BoardRow = readonly Cell[] & { readonly length: typeof BOARD_WIDTH };
export type Board = readonly BoardRow[] & { readonly length: typeof BOARD_TOTAL_HEIGHT };

// === Game State Machine ===
export type GamePhase = 'idle' | 'playing' | 'paused' | 'game_over';

// === Input Actions ===
export type InputAction =
  | 'move_left'
  | 'move_right'
  | 'soft_drop'
  | 'hard_drop'
  | 'rotate_cw'
  | 'rotate_ccw'
  | 'hold'
  | 'pause'
  | 'resume';

// === Scoring ===
export type LineClearType = 'single' | 'double' | 'triple' | 'tetris';
export type TSpinType = 'none' | 'mini' | 'full';

export type ClearResult = {
  readonly linesCleared: number;
  readonly clearType: LineClearType | null;
  readonly tSpin: TSpinType;
  readonly isBackToBack: boolean;
  readonly combo: number;
};

// === Game State ===
export type GameState = {
  readonly board: Board;
  readonly activePiece: ActivePiece | null;
  readonly holdPiece: TetrominoType | null;
  readonly holdUsed: boolean; // reset to false after each lock
  readonly nextQueue: readonly TetrominoType[];
  readonly phase: GamePhase;
  readonly score: number;
  readonly level: number;
  readonly linesCleared: number;
  readonly combo: number;
  readonly lastClearWasBackToBack: boolean;
  readonly gravityTimer: number; // ms accumulated since last gravity drop
  readonly lockDelayTimer: number; // ms accumulated since piece landed
  readonly lockDelayResets: number; // how many times lock delay has been reset
};

// === Configuration ===
export type GameConfig = {
  readonly startLevel: number;
  readonly nextQueueSize: number;
  readonly lockDelayMs: number;
  readonly maxLockResets: number;
  readonly gravityMs: (level: number) => number;
};

export const DEFAULT_CONFIG: GameConfig = {
  startLevel: 1,
  nextQueueSize: 5,
  lockDelayMs: 500,
  maxLockResets: 15,
  gravityMs: (level: number): number => {
    // Approximation of NES Tetris gravity curve
    const msPerDrop = Math.max(
      50,
      Math.floor(1000 * Math.pow(0.8 - ((level - 1) * 0.007), level - 1))
    );
    return msPerDrop;
  },
} as const;
