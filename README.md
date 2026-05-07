# Othello

A web-based Othello (Reversi) game with a minimax AI opponent.

```
You play as Black — the AI plays as White.
```

---

## Features

- Three difficulty levels: Easy (depth 2), Medium (depth 4), Hard (depth 6)
- Minimax search with alpha-beta pruning and corner-weighting heuristic
- Clean title screen → difficulty picker → game flow
- Automatic turn-skip when a player has no valid moves
- Last-move highlight and valid-move hints on the board
- Play-again and menu navigation without page reloads

---

## Project structure

```
othello/
├── othello.py          # All game logic and AI — no UI dependencies
├── app.py              # Flask server — thin API layer over othello.py
├── requirements.txt    # Python dependencies (just Flask)
├── templates/
│   └── index.html      # Single-page HTML shell
├── static/
│   ├── css/
│   │   └── style.css   # All styles (light + dark mode)
│   └── js/
│       └── game.js     # Browser JS — calls Flask API, renders board
└── assets/             # Spare for icons / favicon (currently empty)
```

**Separation of concerns:**

| File | Responsibility |
|---|---|
| `othello.py` | Board logic, legal moves, minimax AI — pure Python, no Flask |
| `app.py` | HTTP routes, JSON serialisation, imports `othello.py` |
| `game.js` | DOM rendering, user input, `fetch` calls to `app.py` |
| `style.css` | All visual styling including dark mode |

---

## Quick start

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/othello.git
cd othello
```

### 2. Create and activate a virtual environment

**macOS / Linux**
```bash
python3 -m venv .venv
source .venv/bin/activate
```

**Windows (Command Prompt)**
```cmd
python -m venv .venv
.venv\Scripts\activate.bat
```

**Windows (PowerShell)**
```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Run the server

```bash
python app.py
```

Then open **http://localhost:5000** in your browser.

---

## Running the CLI version

`othello.py` ships with a terminal game loop for quick testing without the web UI:

```bash
python othello.py
```

---

## API reference

All endpoints accept and return JSON.

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/new_game` | `{}` | GameState |
| POST | `/api/move` | `{ board, row, col, color }` | GameState |
| POST | `/api/ai_move` | `{ board, color, depth }` | GameState + `move` |
| POST | `/api/valid_moves` | `{ board, color }` | `{ valid_moves }` |
| POST | `/api/status` | `{ board }` | `{ black_count, white_count, game_over, winner }` |

**GameState** fields:

```json
{
  "board":        [[".", ".", ...], ...],
  "current":      "B",
  "valid_moves":  [[2,3],[3,2]],
  "black_count":  2,
  "white_count":  2,
  "game_over":    false,
  "skipped":      false,
  "winner":       null
}
```

Board cells: `"."` = empty, `"B"` = black, `"W"` = white.

---

## Development tips

- Edit `othello.py` to change AI behaviour (heuristic weights, search depth limits).
- Edit `app.py` to add new endpoints or change session handling.
- Edit `static/js/game.js` to change UI behaviour without touching the backend.
- The board is stateless server-side — each API call receives the full board and returns the new board. This makes it easy to add multiplayer or session storage later.

---

## Requirements

- Python 3.10 or newer
- Flask 3.x (installed via `requirements.txt`)
- Any modern browser (Chrome, Firefox, Safari, Edge)

---

## Contributing

1. Fork the repo and create a feature branch: `git checkout -b feature/my-feature`
2. Make your changes, keeping `othello.py` free of UI/Flask imports
3. Test both the CLI (`python othello.py`) and the web UI (`python app.py`)
4. Open a pull request with a clear description of what changed and why

---

## License

MIT
