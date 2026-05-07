"""
app.py — Flask web server for Othello

Imports all game logic from othello.py and exposes a JSON API
that the browser UI consumes.

Routes
------
GET  /                  → serve index.html
POST /api/new_game      → { mode, depth } → fresh game state
POST /api/move          → { board, row, col, color } → new board state
POST /api/ai_move       → { board, color, depth } → AI's chosen move + new board
POST /api/valid_moves   → { board, color } → list of legal moves
POST /api/status        → { board } → scores, game_over flag, winner
"""

from flask import Flask, jsonify, request, render_template
import othello as g   # all game logic lives here

app = Flask(__name__)


# ── Serialisation helpers ────────────────────────────────────────────────────

def board_to_list(board: list) -> list[list[str]]:
    """Board is already a list-of-lists — pass through for JSON."""
    return board


def list_to_board(data: list) -> list[list[str]]:
    return data


# ── Routes ───────────────────────────────────────────────────────────────────

@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/new_game", methods=["POST"])
def new_game():
    """Return a fresh board plus the opening valid moves for Black."""
    board = g.make_board()
    moves = g.valid_moves(board, g.BLACK)
    return jsonify({
        "board":        board_to_list(board),
        "current":      g.BLACK,
        "valid_moves":  moves,
        "black_count":  2,
        "white_count":  2,
        "game_over":    False,
    })


@app.route("/api/move", methods=["POST"])
def move():
    """Apply a player move and return the updated game state."""
    data  = request.get_json()
    board = list_to_board(data["board"])
    row   = int(data["row"])
    col   = int(data["col"])
    color = data["color"]

    new_board = g.make_move(board, row, col, color)
    if new_board is None:
        return jsonify({"error": "Illegal move"}), 400

    b, w      = g.count(new_board)
    game_over = g.is_game_over(new_board)
    next_turn = g.opponent(color)

    # If next player has no moves, skip their turn
    skipped = False
    if not g.valid_moves(new_board, next_turn) and not game_over:
        next_turn = color
        skipped   = True

    valid = g.valid_moves(new_board, next_turn) if not game_over else []

    return jsonify({
        "board":        board_to_list(new_board),
        "current":      next_turn,
        "valid_moves":  valid,
        "black_count":  b,
        "white_count":  w,
        "game_over":    game_over,
        "skipped":      skipped,
        "winner":       _winner(new_board) if game_over else None,
    })


@app.route("/api/ai_move", methods=["POST"])
def ai_move():
    """Run minimax and return the AI's move + resulting board state."""
    data  = request.get_json()
    board = list_to_board(data["board"])
    color = data.get("color", g.WHITE)
    depth = int(data.get("depth", 4))

    move = g.best_ai_move(board, color, depth=depth)
    if move is None:
        return jsonify({"error": "No moves available"}), 400

    new_board = g.make_move(board, move[0], move[1], color)
    b, w      = g.count(new_board)
    game_over = g.is_game_over(new_board)
    next_turn = g.opponent(color)

    skipped = False
    if not g.valid_moves(new_board, next_turn) and not game_over:
        next_turn = color
        skipped   = True

    valid = g.valid_moves(new_board, next_turn) if not game_over else []

    return jsonify({
        "move":         list(move),
        "board":        board_to_list(new_board),
        "current":      next_turn,
        "valid_moves":  valid,
        "black_count":  b,
        "white_count":  w,
        "game_over":    game_over,
        "skipped":      skipped,
        "winner":       _winner(new_board) if game_over else None,
    })


@app.route("/api/valid_moves", methods=["POST"])
def valid_moves_route():
    data  = request.get_json()
    board = list_to_board(data["board"])
    color = data["color"]
    moves = g.valid_moves(board, color)
    return jsonify({"valid_moves": moves})


@app.route("/api/status", methods=["POST"])
def status():
    data      = request.get_json()
    board     = list_to_board(data["board"])
    b, w      = g.count(board)
    game_over = g.is_game_over(board)
    return jsonify({
        "black_count": b,
        "white_count": w,
        "game_over":   game_over,
        "winner":      _winner(board) if game_over else None,
    })


# ── Internal helpers ─────────────────────────────────────────────────────────

def _winner(board) -> str:
    b, w = g.count(board)
    if b > w:   return "Black"
    if w > b:   return "White"
    return "Draw"


# ── Entry point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    app.run(debug=True, port=5000)
