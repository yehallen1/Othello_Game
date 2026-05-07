/**
 * game.js — Othello frontend
 *
 * All game state lives server-side (othello.py via app.py).
 * This file owns only rendering and user interaction.
 *
 * API contract (see app.py for full docs):
 *   POST /api/new_game      → GameState
 *   POST /api/move          → GameState
 *   POST /api/ai_move       → GameState + move[]
 *   POST /api/valid_moves   → { valid_moves }
 *   POST /api/status        → { black_count, white_count, game_over, winner }
 *
 * GameState shape:
 *   { board, current, valid_moves, black_count, white_count,
 *     game_over, skipped, winner }
 */

const UI = (() => {

  // ── State ──────────────────────────────────────────────────────────────────
  let state       = null;   // latest GameState from server
  let aiDepth     = 2;
  let aiThinking  = false;
  let lastMove    = null;   // [r, c] of most recent move for highlight

  const BLACK = "B";
  const WHITE = "W";

  // ── Screen management ──────────────────────────────────────────────────────
  function setScreen(name) {
    document.querySelectorAll(".screen").forEach(el => {
      el.classList.toggle("active", el.id === `screen-${name}`);
    });
  }

  function showTitle()      { setScreen("title"); }
  function showDifficulty() { setScreen("diff");  }

  function selectDiff(btn) {
    document.querySelectorAll(".diff-btn").forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    aiDepth = parseInt(btn.dataset.depth, 10);
  }

  async function startGame() {
    lastMove   = null;
    aiThinking = false;

    // Depth badge label
    const depthLabels = { 2: "Easy", 4: "Medium", 6: "Hard" };
    document.getElementById("diff-badge").textContent = depthLabels[aiDepth] ?? `Depth ${aiDepth}`;

    const data = await api("/api/new_game", {});
    state      = data;
    setScreen("game");
    hideBanner();
    setStatus("Your turn (Black)");
    renderBoard(state.board, state.valid_moves);
    updateScores(state.black_count, state.white_count);
  }

  // ── API helper ─────────────────────────────────────────────────────────────
  async function api(path, body) {
    const res  = await fetch(path, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error ?? `HTTP ${res.status}`);
    }
    return res.json();
  }

  // ── Board rendering ────────────────────────────────────────────────────────
  function renderBoard(board, validMoves = []) {
    const el      = document.getElementById("board");
    el.innerHTML  = "";
    const moveSet = new Set(validMoves.map(([r, c]) => r * 8 + c));

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = document.createElement("div");
        cell.className = "cell";

        // Last-move highlight
        if (lastMove && lastMove[0] === r && lastMove[1] === c) {
          cell.classList.add("last-move");
        }

        // Valid-move hint
        if (moveSet.has(r * 8 + c)) {
          cell.classList.add("valid");
          const dot = document.createElement("div");
          dot.className = "hint-dot";
          cell.appendChild(dot);
          cell.addEventListener("click", () => onPlayerMove(r, c));
        }

        // Piece
        if (board[r][c] !== ".") {
          const piece = document.createElement("div");
          piece.className = `board-piece ${board[r][c] === BLACK ? "black" : "white"}`;
          if (lastMove && lastMove[0] === r && lastMove[1] === c) {
            piece.classList.add("just-placed");
            setTimeout(() => piece.classList.remove("just-placed"), 200);
          }
          cell.appendChild(piece);
        }

        el.appendChild(cell);
      }
    }
  }

  function updateScores(b, w) {
    document.getElementById("score-b").textContent = b;
    document.getElementById("score-w").textContent = w;
  }

  function setStatus(msg) {
    document.getElementById("status-bar").textContent = msg;
  }

  function showBanner(msg) {
    const banner = document.getElementById("game-over-banner");
    document.getElementById("game-over-msg").textContent = msg;
    banner.classList.add("visible");
  }

  function hideBanner() {
    document.getElementById("game-over-banner").classList.remove("visible");
  }

  // ── Player move ────────────────────────────────────────────────────────────
  async function onPlayerMove(r, c) {
    if (aiThinking || !state || state.current !== BLACK) return;

    try {
      const data = await api("/api/move", {
        board: state.board,
        row:   r,
        col:   c,
        color: BLACK,
      });
      lastMove = [r, c];
      state    = data;
      updateScores(state.black_count, state.white_count);

      if (state.game_over) {
        renderBoard(state.board, []);
        endGame(state);
        return;
      }

      if (state.skipped) {
        setStatus("AI has no moves — your turn again!");
        renderBoard(state.board, state.valid_moves);
        return;
      }

      // AI's turn
      renderBoard(state.board, []);
      setTimeout(doAiMove, 280);

    } catch (e) {
      setStatus(`Error: ${e.message}`);
    }
  }

  // ── AI move ────────────────────────────────────────────────────────────────
  async function doAiMove() {
    if (!state || state.game_over) return;
    aiThinking = true;
    setStatus("AI is thinking…");

    try {
      const data = await api("/api/ai_move", {
        board: state.board,
        color: WHITE,
        depth: aiDepth,
      });

      lastMove   = data.move;
      state      = data;
      aiThinking = false;

      updateScores(state.black_count, state.white_count);

      if (state.game_over) {
        renderBoard(state.board, []);
        endGame(state);
        return;
      }

      if (state.skipped) {
        setStatus("You have no valid moves — AI plays again.");
        renderBoard(state.board, []);
        setTimeout(doAiMove, 700);
        return;
      }

      setStatus("Your turn (Black)");
      renderBoard(state.board, state.valid_moves);

    } catch (e) {
      aiThinking = false;
      setStatus(`Error: ${e.message}`);
    }
  }

  // ── Game over ──────────────────────────────────────────────────────────────
  function endGame(s) {
    setStatus("");
    const { black_count: b, white_count: w, winner } = s;
    let msg;
    if (winner === "Draw") msg = `Draw — ${b}–${w}`;
    else if (winner === "Black") msg = `You win! ${b}–${w} 🎉`;
    else msg = `AI wins — ${w}–${b}`;
    showBanner(msg);
  }

  // ── Public API ─────────────────────────────────────────────────────────────
  return { showTitle, showDifficulty, selectDiff, startGame };

})();
