import { ALL_TETROMINOES, type TetrominoType } from './types';

/**
 * 7-bag randomizer state. Contains the current bag (remaining pieces)
 * and uses a provided random function for testability.
 */
export type RandomizerState = {
  readonly bag: readonly TetrominoType[];
};

/**
 * Fisher-Yates shuffle. Takes a random function for determinism in tests.
 */
function shuffle(arr: readonly TetrominoType[], random: () => number): TetrominoType[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/**
 * Create a fresh randomizer with a full shuffled bag.
 */
export function createRandomizer(random: () => number = Math.random): RandomizerState {
  return { bag: shuffle(ALL_TETROMINOES, random) };
}

/**
 * Draw the next piece from the bag. If the bag is empty, refill and shuffle.
 * Returns the piece and the new randomizer state.
 */
export function drawPiece(
  state: RandomizerState,
  random: () => number = Math.random,
): { piece: TetrominoType; state: RandomizerState } {
  if (state.bag.length === 0) {
    const newBag = shuffle(ALL_TETROMINOES, random);
    return {
      piece: newBag[0]!,
      state: { bag: newBag.slice(1) },
    };
  }
  return {
    piece: state.bag[0]!,
    state: { bag: state.bag.slice(1) },
  };
}

/**
 * Peek at the next N pieces without consuming them.
 * May need to generate additional bags to fill the preview.
 */
export function peekPieces(
  state: RandomizerState,
  count: number,
  random: () => number = Math.random,
): { pieces: readonly TetrominoType[]; state: RandomizerState } {
  const pieces: TetrominoType[] = [];
  let currentBag = [...state.bag];
  const futureBags: TetrominoType[][] = [];

  while (pieces.length < count) {
    if (currentBag.length === 0) {
      currentBag = shuffle(ALL_TETROMINOES, random);
      futureBags.push([...currentBag]);
    }
    pieces.push(currentBag.shift()!);
  }

  // Reconstruct the full state: unconsumed from current bag
  const newBag = [...state.bag, ...futureBags.flat()];

  return {
    pieces,
    state: { bag: newBag },
  };
}

/**
 * Fill the next queue to the desired size.
 * Draws pieces from the randomizer as needed.
 */
export function fillNextQueue(
  currentQueue: readonly TetrominoType[],
  desiredSize: number,
  randState: RandomizerState,
  random: () => number = Math.random,
): { queue: readonly TetrominoType[]; randState: RandomizerState } {
  let queue = [...currentQueue];
  let rs = randState;

  while (queue.length < desiredSize) {
    const { piece, state: newState } = drawPiece(rs, random);
    queue.push(piece);
    rs = newState;
  }

  return { queue, randState: rs };
}
