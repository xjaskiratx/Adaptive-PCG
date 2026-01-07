import React from "react";
import "../styles/ControlPanel.css";

// ControlPanel exposes quick actions for new puzzles and full resets.
export default function ControlPanel({ onNewPuzzle, onReset }) {
  return (
    <div className="control-panel">
      <button className="glass-btn" onClick={onNewPuzzle}>
        New Puzzle
      </button>
      <button className="glass-btn" onClick={onReset}>
        Reset
      </button>
    </div>
  );
}
