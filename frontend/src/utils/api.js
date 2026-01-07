// src/utils/api.js
// Handles all communication with the Flask backend.

const BASE_URL = "http://127.0.0.1:5001"; // Flask server (default dev port)

// Fetch the next puzzle snapshot from the backend.
export async function getPuzzles() {
  try {
    const res = await fetch(`${BASE_URL}/get_puzzle`);
    if (!res.ok) throw new Error(`Failed to fetch puzzle (${res.status})`);
    const data = await res.json();
    console.log(
      `[Puzzle] equation="${data.equation}" answer=${data.answer} difficulty=${data.difficulty} grid=${data.gridSize}`
    );
    return data; // backend already returns a single puzzle object
  } catch (err) {
    console.error("Error fetching puzzle:", err);
    return null;
  }
}


// Submit performance data and get the subsequent adaptive puzzle.
export async function getNextPuzzle({ timeTaken, correct, difficulty }) {
  try {
    const res = await fetch(`${BASE_URL}/next_puzzle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ timeTaken, correct, difficulty }),
    });
    if (!res.ok) throw new Error(`Failed to fetch next puzzle (${res.status})`);
    const data = await res.json();
    const next = data.nextDifficulty;
    const delta =
      next > difficulty ? "increase" : next < difficulty ? "decrease" : "no change";
    const grid = data.gridSize || data.puzzle?.gridSize;
    console.log(
      `[Next Puzzle] time=${timeTaken}s correct=${correct} level ${difficulty} -> ${next} (${delta}) grid=${grid} equation="${data.puzzle.equation}" answer=${data.puzzle.answer}`
    );
    return data;
  } catch (err) {
    console.error("Error getting next puzzle:", err);
    return null;
  }
}

// Tell the backend to reset its adaptive difficulty/grid state.
export async function resetGameState() {
  try {
    const res = await fetch(`${BASE_URL}/reset_state`, {
      method: "POST",
    });
    if (!res.ok) throw new Error(`Failed to reset state (${res.status})`);
    const data = await res.json();
    console.log(
      `[Reset] difficulty=${data.difficulty} grid=${data.gridSize} equation="${data.equation}"`
    );
    return data;
  } catch (err) {
    console.error("Error resetting backend state:", err);
    return null;
  }
}

// Send gameplay telemetry events to the backend log endpoint.
export async function sendLog(entry) {
  try {
    await fetch(`${BASE_URL}/log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    });
  } catch (err) {
    console.warn("Log send failed (offline mode).");
  }
}
