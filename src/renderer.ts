import {
  createInitialState,
  processInput,
  tick,
  type EngineState,
} from './engine';
import {
  BOARD_WIDTH,
  BOARD_VISIBLE_HEIGHT,
  DEFAULT_CONFIG,
  type InputAction,
  type TetrominoType,
  type Cell,
} from './types';
import { getCell } from './board';
import { getBlockPositions } from './tetrominoes';
import { hardDrop } from './collision';

// === Colors ===
const COLORS: Record<TetrominoType, string> = {
  I: '#00f0f0',
  O: '#f0f000',
  T: '#a000f0',
  S: '#00f000',
  Z: '#f00000',
  J: '#0000f0',
  L: '#f0a000',
};

const GHOST_ALPHA = 0.25;
const GRID_COLOR = '#1e2a4a';
const BG_COLOR = '#0a0e1a';

// === Canvas setup ===
const boardCanvas = document.getElementById('board-canvas') as HTMLCanvasElement;
const holdCanvas = document.getElementById('hold-canvas') as HTMLCanvasElement;
const nextCanvas = document.getElementById('next-canvas') as HTMLCanvasElement;
const boardCtx = boardCanvas.getContext('2d')!;
const holdCtx = holdCanvas.getContext('2d')!;
const nextCtx = nextCanvas.getContext('2d')!;

const CELL_SIZE = boardCanvas.width / BOARD_WIDTH; // 30px

// === State ===
let state: EngineState = createInitialState();
let lastTime = performance.now();

// === Input ===
const keyMap: Record<string, InputAction> = {
  ArrowLeft: 'move_left',
  ArrowRight: 'move_right',
  ArrowDown: 'soft_drop',
  ' ': 'hard_drop',
  ArrowUp: 'rotate_cw',
  z: 'rotate_ccw',
  Z: 'rotate_ccw',
  c: 'hold',
  C: 'hold',
  p: 'pause',
  P: 'pause',
};

// DAS (Delayed Auto Shift)
const DAS_DELAY = 170;
const DAS_REPEAT = 50;
let heldKey: string | null = null;
let dasTimer = 0;
let dasAction: InputAction | null = null;

document.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') {
    state = createInitialState();
    document.getElementById('game-over-overlay')!.classList.remove('visible');
    return;
  }

  // Resume on any key if paused (except P which toggles)
  if (e.key === 'p' || e.key === 'P') {
    if (state.game.phase === 'paused') {
      state = processInput(state, 'resume');
    } else {
      state = processInput(state, 'pause');
    }
    return;
  }

  const action = keyMap[e.key];
  if (!action) return;
  e.preventDefault();

  state = processInput(state, action);

  // Start DAS for movement keys
  if (action === 'move_left' || action === 'move_right') {
    heldKey = e.key;
    dasAction = action;
    dasTimer = 0;
  }
});

document.addEventListener('keyup', (e) => {
  if (e.key === heldKey) {
    heldKey = null;
    dasAction = null;
    dasTimer = 0;
  }
});

// === Rendering ===
function drawBlock(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, alpha: number = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, size - 2, size - 2);

  // Highlight
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x + 1, y + 1, size - 2, 3);
  ctx.fillRect(x + 1, y + 1, 3, size - 2);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(x + 1, y + size - 4, size - 2, 3);
  ctx.fillRect(x + size - 4, y + 1, 3, size - 2);

  ctx.globalAlpha = 1;
}

function drawBoard() {
  const { board, activePiece } = state.game;

  // Background
  boardCtx.fillStyle = BG_COLOR;
  boardCtx.fillRect(0, 0, boardCanvas.width, boardCanvas.height);

  // Grid
  boardCtx.strokeStyle = GRID_COLOR;
  boardCtx.lineWidth = 0.5;
  for (let r = 0; r <= BOARD_VISIBLE_HEIGHT; r++) {
    const y = (BOARD_VISIBLE_HEIGHT - r) * CELL_SIZE;
    boardCtx.beginPath();
    boardCtx.moveTo(0, y);
    boardCtx.lineTo(boardCanvas.width, y);
    boardCtx.stroke();
  }
  for (let c = 0; c <= BOARD_WIDTH; c++) {
    const x = c * CELL_SIZE;
    boardCtx.beginPath();
    boardCtx.moveTo(x, 0);
    boardCtx.lineTo(x, boardCanvas.height);
    boardCtx.stroke();
  }

  // Locked blocks (only visible rows 0-19)
  for (let r = 0; r < BOARD_VISIBLE_HEIGHT; r++) {
    for (let c = 0; c < BOARD_WIDTH; c++) {
      const cell = getCell(board, r, c);
      if (cell && cell.type === 'block') {
        const x = c * CELL_SIZE;
        const y = (BOARD_VISIBLE_HEIGHT - 1 - r) * CELL_SIZE;
        drawBlock(boardCtx, x, y, CELL_SIZE, COLORS[cell.color]);
      }
    }
  }

  // Ghost piece
  if (activePiece) {
    const { piece: ghost } = hardDrop(board, activePiece);
    const ghostBlocks = getBlockPositions(ghost.tetromino, ghost.rotation, ghost.position);
    for (const { row, col } of ghostBlocks) {
      if (row < BOARD_VISIBLE_HEIGHT) {
        const x = col * CELL_SIZE;
        const y = (BOARD_VISIBLE_HEIGHT - 1 - row) * CELL_SIZE;
        drawBlock(boardCtx, x, y, CELL_SIZE, COLORS[ghost.tetromino], GHOST_ALPHA);
      }
    }

    // Active piece
    const blocks = getBlockPositions(activePiece.tetromino, activePiece.rotation, activePiece.position);
    for (const { row, col } of blocks) {
      if (row < BOARD_VISIBLE_HEIGHT) {
        const x = col * CELL_SIZE;
        const y = (BOARD_VISIBLE_HEIGHT - 1 - row) * CELL_SIZE;
        drawBlock(boardCtx, x, y, CELL_SIZE, COLORS[activePiece.tetromino]);
      }
    }
  }
}

function drawMiniPiece(ctx: CanvasRenderingContext2D, tetromino: TetrominoType, offsetX: number, offsetY: number, size: number) {
  const blocks = getBlockPositions(tetromino, 0, { row: 0, col: 0 });
  const minCol = Math.min(...blocks.map(b => b.col));
  const maxCol = Math.max(...blocks.map(b => b.col));
  const minRow = Math.min(...blocks.map(b => b.row));
  const maxRow = Math.max(...blocks.map(b => b.row));
  const width = maxCol - minCol + 1;
  const height = maxRow - minRow + 1;
  const startX = offsetX + (4 - width) * size / 2;
  const startY = offsetY + (2 - height) * size / 2;

  for (const { row, col } of blocks) {
    const x = startX + (col - minCol) * size;
    const y = startY + (maxRow - row) * size;
    drawBlock(ctx, x, y, size, COLORS[tetromino]);
  }
}

function drawHold() {
  holdCtx.fillStyle = BG_COLOR;
  holdCtx.fillRect(0, 0, holdCanvas.width, holdCanvas.height);
  if (state.game.holdPiece) {
    drawMiniPiece(holdCtx, state.game.holdPiece, 0, 10, 20);
  }
}

function drawNext() {
  nextCtx.fillStyle = BG_COLOR;
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  for (let i = 0; i < state.game.nextQueue.length; i++) {
    drawMiniPiece(nextCtx, state.game.nextQueue[i]!, 0, i * 62 + 5, 20);
  }
}

function drawUI() {
  document.getElementById('score')!.textContent = state.game.score.toLocaleString();
  document.getElementById('level')!.textContent = String(state.game.level);
  document.getElementById('lines')!.textContent = String(state.game.linesCleared);

  if (state.game.phase === 'game_over') {
    document.getElementById('game-over-overlay')!.classList.add('visible');
  }
}

// === Game Loop ===
function gameLoop(now: number) {
  const delta = now - lastTime;
  lastTime = now;

  if (state.game.phase === 'playing') {
    // DAS
    if (heldKey && dasAction) {
      dasTimer += delta;
      if (dasTimer >= DAS_DELAY) {
        const repeats = Math.floor((dasTimer - DAS_DELAY) / DAS_REPEAT);
        const prevRepeats = Math.floor((dasTimer - delta - DAS_DELAY) / DAS_REPEAT);
        for (let i = prevRepeats; i < repeats; i++) {
          state = processInput(state, dasAction);
        }
      }
    }

    state = tick(state, delta);
  }

  drawBoard();
  drawHold();
  drawNext();
  drawUI();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
