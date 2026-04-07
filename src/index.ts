// Public API
export type {
  TetrominoType,
  RotationState,
  Position,
  Cell,
  CellColor,
  ActivePiece,
  Board,
  BoardRow,
  GamePhase,
  InputAction,
  LineClearType,
  TSpinType,
  ClearResult,
  GameState,
  GameConfig,
} from './types';

export {
  BOARD_WIDTH,
  BOARD_VISIBLE_HEIGHT,
  BOARD_TOTAL_HEIGHT,
  BOARD_HIDDEN_HEIGHT,
  ALL_TETROMINOES,
  EMPTY_CELL,
  DEFAULT_CONFIG,
} from './types';

export { createEmptyBoard, getCell, isRowFull, isRowEmpty } from './board';
export { getBlockPositions, getSpawnPosition } from './tetrominoes';
export { isPieceValid, isOnSurface, hardDrop } from './collision';
export { lockPiece, clearLines, isLockOut } from './line-clear';
export { calculateScore, calculateLevel, softDropScore, hardDropScore } from './scoring';

export type { EngineState } from './engine';
export { createInitialState, processInput, tick } from './engine';
