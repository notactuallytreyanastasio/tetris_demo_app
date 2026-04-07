import { describe, it, expect } from 'vitest';
import { createRandomizer, drawPiece, fillNextQueue } from './randomizer';
import { ALL_TETROMINOES, type TetrominoType } from './types';

// Deterministic "random" for reproducible tests
function makeSeededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

describe('createRandomizer', () => {
  it('creates a bag with exactly 7 pieces', () => {
    const rand = makeSeededRandom(42);
    const state = createRandomizer(rand);
    expect(state.bag).toHaveLength(7);
  });

  it('bag contains all 7 tetrominoes', () => {
    const rand = makeSeededRandom(42);
    const state = createRandomizer(rand);
    const sorted = [...state.bag].sort();
    const expected = [...ALL_TETROMINOES].sort();
    expect(sorted).toEqual(expected);
  });

  it('different seeds produce different orderings', () => {
    const s1 = createRandomizer(makeSeededRandom(1));
    const s2 = createRandomizer(makeSeededRandom(999));
    // Extremely unlikely to be the same order
    const same = s1.bag.every((p, i) => p === s2.bag[i]);
    expect(same).toBe(false);
  });
});

describe('drawPiece', () => {
  it('returns the first piece from the bag', () => {
    const rand = makeSeededRandom(42);
    const state = createRandomizer(rand);
    const firstPiece = state.bag[0]!;
    const { piece } = drawPiece(state, rand);
    expect(piece).toBe(firstPiece);
  });

  it('removes the drawn piece from the bag', () => {
    const rand = makeSeededRandom(42);
    const state = createRandomizer(rand);
    const { state: newState } = drawPiece(state, rand);
    expect(newState.bag).toHaveLength(6);
  });

  it('does not mutate the original state', () => {
    const rand = makeSeededRandom(42);
    const state = createRandomizer(rand);
    const originalBag = [...state.bag];
    drawPiece(state, rand);
    expect(state.bag).toEqual(originalBag);
  });

  it('refills bag when empty', () => {
    const rand = makeSeededRandom(42);
    const emptyState = { bag: [] as TetrominoType[] };
    const { piece, state: newState } = drawPiece(emptyState, rand);
    expect(ALL_TETROMINOES).toContain(piece);
    expect(newState.bag).toHaveLength(6); // drew 1 from fresh 7
  });

  it('drawing 7 pieces yields all tetrominoes exactly once', () => {
    const rand = makeSeededRandom(42);
    let state = createRandomizer(rand);
    const drawn: TetrominoType[] = [];
    for (let i = 0; i < 7; i++) {
      const { piece, state: newState } = drawPiece(state, rand);
      drawn.push(piece);
      state = newState;
    }
    expect([...drawn].sort()).toEqual([...ALL_TETROMINOES].sort());
  });

  it('drawing 14 pieces yields two complete sets', () => {
    const rand = makeSeededRandom(42);
    let state = createRandomizer(rand);
    const drawn: TetrominoType[] = [];
    for (let i = 0; i < 14; i++) {
      const { piece, state: newState } = drawPiece(state, rand);
      drawn.push(piece);
      state = newState;
    }
    const firstBag = [...drawn.slice(0, 7)].sort();
    const secondBag = [...drawn.slice(7, 14)].sort();
    const expected = [...ALL_TETROMINOES].sort();
    expect(firstBag).toEqual(expected);
    expect(secondBag).toEqual(expected);
  });

  it('no piece drought longer than 12 pieces', () => {
    // In 7-bag, max gap between same piece is 12 (end of one bag + start of next)
    const rand = makeSeededRandom(42);
    let state = createRandomizer(rand);
    const drawn: TetrominoType[] = [];
    for (let i = 0; i < 70; i++) {
      const { piece, state: newState } = drawPiece(state, rand);
      drawn.push(piece);
      state = newState;
    }

    for (const piece of ALL_TETROMINOES) {
      let maxGap = 0;
      let lastSeen = -1;
      for (let i = 0; i < drawn.length; i++) {
        if (drawn[i] === piece) {
          if (lastSeen >= 0) {
            maxGap = Math.max(maxGap, i - lastSeen - 1);
          }
          lastSeen = i;
        }
      }
      expect(maxGap).toBeLessThanOrEqual(12);
    }
  });
});

describe('fillNextQueue', () => {
  it('fills empty queue to desired size', () => {
    const rand = makeSeededRandom(42);
    const randState = createRandomizer(rand);
    const { queue } = fillNextQueue([], 5, randState, rand);
    expect(queue).toHaveLength(5);
  });

  it('does not change queue if already at desired size', () => {
    const rand = makeSeededRandom(42);
    const randState = createRandomizer(rand);
    const existing: TetrominoType[] = ['T', 'I', 'O', 'S', 'Z'];
    const { queue } = fillNextQueue(existing, 5, randState, rand);
    expect(queue).toEqual(existing);
  });

  it('appends to existing queue', () => {
    const rand = makeSeededRandom(42);
    const randState = createRandomizer(rand);
    const existing: TetrominoType[] = ['T', 'I'];
    const { queue } = fillNextQueue(existing, 5, randState, rand);
    expect(queue).toHaveLength(5);
    expect(queue[0]).toBe('T');
    expect(queue[1]).toBe('I');
  });
});
