import type {
  GameState,
  GameConfig,
  InputAction,
  ActivePiece,
  TetrominoType,
  Board,
} from './types';
import { DEFAULT_CONFIG, EMPTY_CELL } from './types';
import { createEmptyBoard } from './board';
import { getSpawnPosition, getSpawnRotation } from './tetrominoes';
import {
  moveLeft,
  moveRight,
  softDrop,
  hardDrop,
  isOnSurface,
  tryRotateCW,
  tryRotateCCW,
  isPieceValid,
} from './collision';
import { lockPiece, clearLines, detectTSpin, isLockOut } from './line-clear';
import {
  calculateScore,
  softDropScore,
  hardDropScore,
  calculateLevel,
} from './scoring';
import {
  createRandomizer,
  drawPiece,
  fillNextQueue,
  type RandomizerState,
} from './randomizer';

/**
 * Internal engine state wraps GameState with randomizer internals
 * that don't need to be exposed to the renderer.
 */
export type EngineState = {
  readonly game: GameState;
  readonly randomizer: RandomizerState;
  readonly config: GameConfig;
  readonly lastMoveWasRotation: boolean;
  readonly random: () => number;
};

export function createInitialState(
  config: GameConfig = DEFAULT_CONFIG,
  random: () => number = Math.random,
): EngineState {
  const randomizer = createRandomizer(random);
  const { queue, randState } = fillNextQueue([], config.nextQueueSize + 1, randomizer, random);

  // First piece from queue
  const firstPiece = queue[0]!;
  const nextQueue = queue.slice(1);

  const activePiece: ActivePiece = {
    tetromino: firstPiece,
    rotation: getSpawnRotation(),
    position: getSpawnPosition(firstPiece),
  };

  const game: GameState = {
    board: createEmptyBoard(),
    activePiece,
    holdPiece: null,
    holdUsed: false,
    nextQueue,
    phase: 'playing',
    score: 0,
    level: config.startLevel,
    linesCleared: 0,
    combo: 0,
    lastClearWasBackToBack: false,
    gravityTimer: 0,
    lockDelayTimer: 0,
    lockDelayResets: 0,
  };

  return {
    game,
    randomizer: randState,
    config,
    lastMoveWasRotation: false,
    random,
  };
}

function spawnNextPiece(state: EngineState): EngineState {
  const { game, randomizer, config, random } = state;
  const nextQueue = [...game.nextQueue];
  const nextPiece = nextQueue.shift()!;

  // Refill queue
  const { queue: filledQueue, randState } = fillNextQueue(
    nextQueue,
    config.nextQueueSize,
    randomizer,
    random,
  );

  const activePiece: ActivePiece = {
    tetromino: nextPiece,
    rotation: getSpawnRotation(),
    position: getSpawnPosition(nextPiece),
  };

  // Check if spawn position is valid (block out)
  if (!isPieceValid(game.board, activePiece)) {
    return {
      ...state,
      game: {
        ...game,
        activePiece: null,
        nextQueue: filledQueue,
        phase: 'game_over',
      },
      randomizer: randState,
    };
  }

  return {
    ...state,
    game: {
      ...game,
      activePiece,
      nextQueue: filledQueue,
      lockDelayTimer: 0,
      lockDelayResets: 0,
      gravityTimer: 0,
    },
    randomizer: randState,
    lastMoveWasRotation: false,
  };
}

function performLock(state: EngineState): EngineState {
  const { game, config } = state;
  const piece = game.activePiece;
  if (!piece) return state;

  // Check lock out
  if (isLockOut(piece)) {
    return {
      ...state,
      game: { ...game, activePiece: null, phase: 'game_over' },
    };
  }

  // T-spin detection before lock
  const tSpin = detectTSpin(game.board, piece, state.lastMoveWasRotation);

  // Lock piece
  const boardAfterLock = lockPiece(game.board, piece);

  // Clear lines
  const { board: boardAfterClear, linesCleared } = clearLines(boardAfterLock);

  // Score
  const scoreResult = calculateScore(
    linesCleared,
    game.level,
    tSpin,
    game.combo,
    game.lastClearWasBackToBack,
  );

  const totalLines = game.linesCleared + linesCleared;
  const newLevel = calculateLevel(totalLines, config.startLevel);

  const newGame: GameState = {
    ...game,
    board: boardAfterClear,
    activePiece: null,
    score: game.score + scoreResult.points,
    level: newLevel,
    linesCleared: totalLines,
    combo: scoreResult.newCombo,
    lastClearWasBackToBack: scoreResult.newBackToBack,
    holdUsed: false,
    lockDelayTimer: 0,
    lockDelayResets: 0,
  };

  // Spawn next
  return spawnNextPiece({ ...state, game: newGame });
}

export function processInput(state: EngineState, action: InputAction): EngineState {
  const { game, config } = state;

  if (action === 'pause' && game.phase === 'playing') {
    return { ...state, game: { ...game, phase: 'paused' } };
  }

  if (action === 'resume' && game.phase === 'paused') {
    return { ...state, game: { ...game, phase: 'playing' } };
  }

  if (game.phase !== 'playing' || !game.activePiece) return state;

  const piece = game.activePiece;

  switch (action) {
    case 'move_left': {
      const moved = moveLeft(game.board, piece);
      if (!moved) return state;
      const resetLock = isOnSurface(game.board, piece) && game.lockDelayResets < config.maxLockResets;
      return {
        ...state,
        game: {
          ...game,
          activePiece: moved,
          lockDelayTimer: resetLock ? 0 : game.lockDelayTimer,
          lockDelayResets: resetLock ? game.lockDelayResets + 1 : game.lockDelayResets,
        },
        lastMoveWasRotation: false,
      };
    }

    case 'move_right': {
      const moved = moveRight(game.board, piece);
      if (!moved) return state;
      const resetLock = isOnSurface(game.board, piece) && game.lockDelayResets < config.maxLockResets;
      return {
        ...state,
        game: {
          ...game,
          activePiece: moved,
          lockDelayTimer: resetLock ? 0 : game.lockDelayTimer,
          lockDelayResets: resetLock ? game.lockDelayResets + 1 : game.lockDelayResets,
        },
        lastMoveWasRotation: false,
      };
    }

    case 'soft_drop': {
      const moved = softDrop(game.board, piece);
      if (!moved) return state;
      return {
        ...state,
        game: {
          ...game,
          activePiece: moved,
          score: game.score + softDropScore(1),
          gravityTimer: 0, // reset gravity after manual drop
        },
        lastMoveWasRotation: false,
      };
    }

    case 'hard_drop': {
      const { piece: dropped, distance } = hardDrop(game.board, piece);
      const stateWithDrop = {
        ...state,
        game: {
          ...game,
          activePiece: dropped,
          score: game.score + hardDropScore(distance),
        },
        lastMoveWasRotation: false,
      };
      return performLock(stateWithDrop);
    }

    case 'rotate_cw': {
      const result = tryRotateCW(game.board, piece);
      if (!result) return state;
      const resetLock = isOnSurface(game.board, piece) && game.lockDelayResets < config.maxLockResets;
      return {
        ...state,
        game: {
          ...game,
          activePiece: result.piece,
          lockDelayTimer: resetLock ? 0 : game.lockDelayTimer,
          lockDelayResets: resetLock ? game.lockDelayResets + 1 : game.lockDelayResets,
        },
        lastMoveWasRotation: true,
      };
    }

    case 'rotate_ccw': {
      const result = tryRotateCCW(game.board, piece);
      if (!result) return state;
      const resetLock = isOnSurface(game.board, piece) && game.lockDelayResets < config.maxLockResets;
      return {
        ...state,
        game: {
          ...game,
          activePiece: result.piece,
          lockDelayTimer: resetLock ? 0 : game.lockDelayTimer,
          lockDelayResets: resetLock ? game.lockDelayResets + 1 : game.lockDelayResets,
        },
        lastMoveWasRotation: true,
      };
    }

    case 'hold': {
      if (game.holdUsed) return state;

      const currentType = piece.tetromino;

      if (game.holdPiece === null) {
        // Hold is empty: stash current, spawn next
        const newGame: GameState = {
          ...game,
          holdPiece: currentType,
          holdUsed: true,
          activePiece: null,
        };
        return spawnNextPiece({ ...state, game: newGame });
      } else {
        // Swap with hold
        const fromHold = game.holdPiece;
        const newActive: ActivePiece = {
          tetromino: fromHold,
          rotation: getSpawnRotation(),
          position: getSpawnPosition(fromHold),
        };

        if (!isPieceValid(game.board, newActive)) {
          return {
            ...state,
            game: { ...game, activePiece: null, phase: 'game_over' },
          };
        }

        return {
          ...state,
          game: {
            ...game,
            activePiece: newActive,
            holdPiece: currentType,
            holdUsed: true,
            lockDelayTimer: 0,
            lockDelayResets: 0,
            gravityTimer: 0,
          },
          lastMoveWasRotation: false,
        };
      }
    }

    default:
      return state;
  }
}

/**
 * Advance the game by deltaMs milliseconds.
 * Handles gravity and lock delay timers.
 */
export function tick(state: EngineState, deltaMs: number): EngineState {
  const { game, config } = state;

  if (game.phase !== 'playing' || !game.activePiece) return state;

  const piece = game.activePiece;
  const onSurface = isOnSurface(game.board, piece);

  if (onSurface) {
    // Lock delay
    const newTimer = game.lockDelayTimer + deltaMs;
    if (newTimer >= config.lockDelayMs) {
      return performLock(state);
    }
    return {
      ...state,
      game: { ...game, lockDelayTimer: newTimer },
    };
  }

  // Gravity
  const gravityInterval = config.gravityMs(game.level);
  const newGravityTimer = game.gravityTimer + deltaMs;

  if (newGravityTimer >= gravityInterval) {
    // Drop one row
    const moved = softDrop(game.board, piece);
    if (!moved) {
      // Shouldn't happen since we checked !onSurface, but be safe
      return state;
    }
    return {
      ...state,
      game: {
        ...game,
        activePiece: moved,
        gravityTimer: newGravityTimer - gravityInterval,
      },
      lastMoveWasRotation: false,
    };
  }

  return {
    ...state,
    game: { ...game, gravityTimer: newGravityTimer },
  };
}
