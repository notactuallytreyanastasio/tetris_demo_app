# Tetris Game Specification

## Core Concepts

### Playfield
- 10 columns wide, 20 visible rows tall (+ 2 hidden rows above for spawning)
- Origin (0,0) at bottom-left
- Each cell is either empty or occupied by a locked block with a color

### Tetrominoes
Seven pieces, each composed of 4 blocks arranged on a grid:

| Piece | Shape | Spawn Orientation |
|-------|-------|-------------------|
| **I** | 4 in a line | Horizontal, row 21 |
| **O** | 2x2 square | Rows 21-22 |
| **T** | T-shape | Flat side down |
| **S** | S-skew | Standard |
| **Z** | Z-skew | Standard |
| **J** | J-shape | Standard |
| **L** | L-shape | Standard |

All pieces spawn centered horizontally (column 3 or 4 depending on piece width).

### Rotation System (SRS - Super Rotation System)
- 4 rotation states: **0** (spawn), **R** (clockwise once), **2** (180), **L** (counterclockwise once)
- On rotation attempt, if the naive rotation collides, try up to **5 wall kick offsets** (piece-dependent lookup table)
- I-piece has its own kick table; all others share one
- If all 5 kicks fail, the rotation is denied

### Movement & Collision
- A piece position is valid if and only if all 4 of its blocks are: within bounds (columns 0-9, rows 0-21) AND on empty cells
- **Move left/right**: translate 1 column; denied if resulting position is invalid
- **Soft drop**: translate 1 row down; denied if invalid (piece is "on surface")
- **Hard drop**: instantly translate down until invalid, then lock immediately
- **Gravity**: every N frames (speed-dependent), piece moves down 1 row

### Locking
- When a piece cannot move down further, a **lock delay** timer starts (typically 500ms)
- If the player moves/rotates the piece successfully, the lock delay resets (up to a maximum number of resets, typically 15)
- When lock delay expires: piece blocks are written into the playfield, piece is consumed
- If any locked block is entirely above row 19 (visible area), **game over**

### Line Clearing
- After locking, check all rows from bottom to top
- Any completely filled row is removed; rows above shift down
- Lines cleared simultaneously: 1 = Single, 2 = Double, 3 = Triple, 4 = Tetris

### Scoring
| Action | Points |
|--------|--------|
| Single | 100 x level |
| Double | 300 x level |
| Triple | 500 x level |
| Tetris | 800 x level |
| Soft drop | 1 per row |
| Hard drop | 2 per row |
| T-Spin Single | 800 x level |
| T-Spin Double | 1200 x level |
| T-Spin Triple | 1600 x level |
| Back-to-Back bonus | 1.5x multiplier on Tetris or T-Spin |
| Combo | 50 x combo_count x level |

### T-Spin Detection
A T-Spin occurs when:
1. The last move was a rotation of the T-piece
2. At least 3 of the 4 diagonal cells adjacent to the T's center are occupied/out-of-bounds

### Leveling
- Start at level 1 (configurable)
- Every 10 lines cleared advances 1 level
- Gravity speed increases per level (maps to frames-per-drop or ms-per-drop)

### Randomizer (7-Bag)
- Place all 7 tetrominoes in a bag, shuffle, deal one at a time
- When bag is empty, refill and reshuffle
- Guarantees no piece drought longer than 12 pieces

### Next Queue & Hold
- **Next queue**: shows next 5 pieces (configurable)
- **Hold**: player may swap current piece with hold slot once per piece placement
- If hold is empty, current piece goes to hold and next piece spawns
- Held piece resets to spawn rotation

### Game States
```
IDLE -> PLAYING -> PAUSED -> PLAYING
                -> GAME_OVER
```

### Input Actions (atomic commands into the engine)
```
MoveLeft | MoveRight | SoftDrop | HardDrop |
RotateCW | RotateCCW | Hold | Pause | Resume
```

### Tick Model
The engine advances via discrete **ticks**. Each tick:
1. Process input queue (buffered inputs since last tick)
2. Apply gravity if gravity timer elapsed
3. Update lock delay if piece is on surface
4. If lock delay expired: lock piece -> clear lines -> spawn next -> check game over

## Boundaries & Invariants

These are the properties we'll enforce through types and tests:

1. **Board dimensions are fixed constants**, not runtime values
2. **Piece type is a union of exactly 7 variants** — no "unknown" piece
3. **Rotation state is a union of exactly 4 variants**
4. **Board cells are `Empty | Block(color)`** — no nulls
5. **The randomizer always produces valid pieces** — bag is never in an inconsistent state
6. **Score and level are monotonically non-decreasing** during a game
7. **A piece position is always valid while active** — collision checks gate every mutation
8. **Game state transitions are explicit and finite** — no impossible transitions
