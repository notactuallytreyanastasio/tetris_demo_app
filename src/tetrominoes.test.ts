import { describe, it, expect } from 'vitest';
import {
  getBlockPositions,
  getSpawnPosition,
  getSpawnRotation,
  getKickOffsets,
  rotateCW,
  rotateCCW,
} from './tetrominoes';
import { ALL_TETROMINOES, type RotationState, type TetrominoType } from './types';

describe('getBlockPositions', () => {
  it('returns exactly 4 blocks for every piece and rotation', () => {
    for (const piece of ALL_TETROMINOES) {
      for (const rot of [0, 1, 2, 3] as RotationState[]) {
        const blocks = getBlockPositions(piece, rot, { row: 0, col: 0 });
        expect(blocks).toHaveLength(4);
      }
    }
  });

  it('offsets blocks by the origin position', () => {
    const origin = { row: 10, col: 5 };
    const blocks = getBlockPositions('T', 0, origin);
    // T spawn: offsets are (0,0),(0,1),(0,2),(1,1) relative to origin
    expect(blocks).toContainEqual({ row: 10, col: 5 });
    expect(blocks).toContainEqual({ row: 10, col: 6 });
    expect(blocks).toContainEqual({ row: 10, col: 7 });
    expect(blocks).toContainEqual({ row: 11, col: 6 });
  });

  it('I-piece spawn state is horizontal 4-wide', () => {
    const blocks = getBlockPositions('I', 0, { row: 0, col: 0 });
    const cols = blocks.map(b => b.col).sort((a, b) => a - b);
    expect(cols).toEqual([0, 1, 2, 3]);
    // All on same row
    const rows = new Set(blocks.map(b => b.row));
    expect(rows.size).toBe(1);
  });

  it('O-piece is the same in all rotations', () => {
    const origin = { row: 5, col: 5 };
    const r0 = getBlockPositions('O', 0, origin);
    const r1 = getBlockPositions('O', 1, origin);
    const r2 = getBlockPositions('O', 2, origin);
    const r3 = getBlockPositions('O', 3, origin);

    const sort = (ps: readonly { row: number; col: number }[]) =>
      [...ps].sort((a, b) => a.row - b.row || a.col - b.col);

    expect(sort(r0)).toEqual(sort(r1));
    expect(sort(r1)).toEqual(sort(r2));
    expect(sort(r2)).toEqual(sort(r3));
  });

  it('all blocks are unique per piece/rotation (no overlapping blocks)', () => {
    for (const piece of ALL_TETROMINOES) {
      for (const rot of [0, 1, 2, 3] as RotationState[]) {
        const blocks = getBlockPositions(piece, rot, { row: 0, col: 0 });
        const keys = blocks.map(b => `${b.row},${b.col}`);
        expect(new Set(keys).size).toBe(4);
      }
    }
  });
});

describe('getSpawnPosition', () => {
  it('spawns all pieces in the hidden rows (row >= 20)', () => {
    for (const piece of ALL_TETROMINOES) {
      const pos = getSpawnPosition(piece);
      expect(pos.row).toBeGreaterThanOrEqual(20);
    }
  });

  it('spawns pieces roughly centered (col 3-4)', () => {
    for (const piece of ALL_TETROMINOES) {
      const pos = getSpawnPosition(piece);
      expect(pos.col).toBeGreaterThanOrEqual(3);
      expect(pos.col).toBeLessThanOrEqual(5);
    }
  });
});

describe('getSpawnRotation', () => {
  it('always returns 0', () => {
    expect(getSpawnRotation()).toBe(0);
  });
});

describe('rotateCW / rotateCCW', () => {
  it('CW cycles 0 -> 1 -> 2 -> 3 -> 0', () => {
    expect(rotateCW(0)).toBe(1);
    expect(rotateCW(1)).toBe(2);
    expect(rotateCW(2)).toBe(3);
    expect(rotateCW(3)).toBe(0);
  });

  it('CCW cycles 0 -> 3 -> 2 -> 1 -> 0', () => {
    expect(rotateCCW(0)).toBe(3);
    expect(rotateCCW(3)).toBe(2);
    expect(rotateCCW(2)).toBe(1);
    expect(rotateCCW(1)).toBe(0);
  });

  it('CW then CCW is identity', () => {
    for (const r of [0, 1, 2, 3] as RotationState[]) {
      expect(rotateCCW(rotateCW(r))).toBe(r);
    }
  });
});

describe('getKickOffsets', () => {
  it('returns 5 offsets for standard pieces', () => {
    const kicks = getKickOffsets('T', 0, 1);
    expect(kicks).toHaveLength(5);
  });

  it('returns 5 offsets for I-piece', () => {
    const kicks = getKickOffsets('I', 0, 1);
    expect(kicks).toHaveLength(5);
  });

  it('returns 1 offset (no kick) for O-piece', () => {
    const kicks = getKickOffsets('O', 0, 1);
    expect(kicks).toHaveLength(1);
    expect(kicks[0]).toEqual([0, 0]);
  });

  it('first offset is always (0,0) — try no-kick first', () => {
    for (const piece of ['T', 'J', 'L', 'S', 'Z', 'I'] as TetrominoType[]) {
      const kicks = getKickOffsets(piece, 0, 1);
      expect(kicks[0]).toEqual([0, 0]);
    }
  });
});
