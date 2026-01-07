import React, { useState, useEffect } from "react";
import "../styles/PuzzleGrid.css";

// PuzzleGrid renders the numeric grid and handles answer selection feedback.
export default function PuzzleGrid({
  puzzle = {},
  gridSize,
  onCellClick,
  onPuzzleSolved,
  isGameOver = false,
}) {
  const { size = gridSize, cells = [], equation = "", answer = null } = puzzle;

  const [selectedCell, setSelectedCell] = useState(null);
  const [feedback, setFeedback] = useState(null); // "correct" | "wrong"
  const [revealCorrect, setRevealCorrect] = useState(false);
  const [startTime, setStartTime] = useState(Date.now());
  const [isLocked, setIsLocked] = useState(false);

  // Normalizes comparison between numeric and string answers.
  const matchesAnswerValue = (value) =>
    typeof answer === "number"
      ? Number(value) === Number(answer)
      : value === answer;

  // Reset local state whenever a new puzzle arrives.
  useEffect(() => {
    setSelectedCell(null);
    setFeedback(null);
    setRevealCorrect(false);
    setIsLocked(false);
    setStartTime(Date.now());
  }, [puzzle]);

  // Responds to cell clicks, locks UI, and reports solve results.
  const handleSelect = (row, col) => {
    if (isGameOver || isLocked || !cells[row] || cells[row][col] === undefined) {
      return;
    }

    const value = cells[row][col];
    const key = `${row}-${col}`;
    setSelectedCell(key);
    setIsLocked(true);

    if (onCellClick) onCellClick(row, col);

    const endTime = Date.now();
    const avgTime = startTime ? (endTime - startTime) / 1000 : 0;

    if (matchesAnswerValue(value)) {
      setFeedback("correct");
      setTimeout(() => {
        onPuzzleSolved?.({ accuracy: 1, avgTime, correct: true });
        setIsLocked(false);
        setFeedback(null);
        setSelectedCell(null);
      }, 500);
    } else {
      setFeedback("wrong");
      setRevealCorrect(true);
      setTimeout(() => {
        onPuzzleSolved?.({ accuracy: 0, avgTime, correct: false });
        setRevealCorrect(false);
        setFeedback(null);
        setSelectedCell(null);
        setIsLocked(false);
      }, 800);
    }
  };

  // Chooses helper text based on current selection status.
  const getResultMessage = () => {
    if (isGameOver) return "⏱️ Time's up! Start a new game.";
    if (feedback === "correct") return "Correct! Loading next puzzle...";
    if (feedback === "wrong") return "Not quite. Loading the next puzzle...";
    return "Pick the correct answer";
  };

  if (!cells || cells.length === 0) {
    return <p>Loading puzzle...</p>;
  }

  return (
    <div className="puzzle-grid">
      <h3 className="target-equation">
        SOLVE: <span className="accent">{equation}</span>
      </h3>

      <div
        className={`grid-container ${isGameOver ? "disabled" : ""}`}
        style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}
      >
        {cells.map((row, rowIndex) => (
          <div key={rowIndex} className="grid-row">
            {row.map((num, colIndex) => {
              const key = `${rowIndex}-${colIndex}`;
              const isSelected = selectedCell === key;
              const matchesAnswer = matchesAnswerValue(num);
              const highlightCorrect =
                (feedback === "correct" && isSelected) ||
                (feedback === "wrong" && revealCorrect && matchesAnswer);
              const highlightWrong =
                feedback === "wrong" && isSelected && !matchesAnswer;

              let cellClass = "grid-cell";
              if (isSelected) cellClass += " selected";
              if (highlightCorrect) cellClass += " correct";
              if (highlightWrong) cellClass += " wrong";
              if (isGameOver) cellClass += " disabled";

              return (
                <div
                  key={colIndex}
                  className={cellClass}
                  onClick={() => handleSelect(rowIndex, colIndex)}
                >
                  {num}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <p className={`result ${feedback === "correct" ? "correct" : ""}`}>
        {getResultMessage()}
      </p>
    </div>
  );
}
