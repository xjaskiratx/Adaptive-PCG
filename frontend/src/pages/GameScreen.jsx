import React, { useState, useEffect } from "react";
import TopBar from "../components/TopBar";
import StatsBar from "../components/StatsBar";
import PuzzleGrid from "../components/PuzzleGrid";
import ControlPanel from "../components/ControlPanel";
import Loader from "../components/Loader";
import { getPuzzles, getNextPuzzle, resetGameState } from "../utils/api";
import { logEvent } from "../utils/logger";
import "../styles/GameScreen.css";

// GameScreen coordinates puzzle flow, adaptive difficulty, and UI state.
export default function GameScreen() {
  const INITIAL_TIME = 100;
  const BONUS_TIME = 5;
  const MIN_DIFFICULTY_LEVEL = 1;
  const MIN_GRID_SIZE = 3;

  // state
  const [puzzle, setPuzzle] = useState(null);
  const [gridSize, setGridSize] = useState(MIN_GRID_SIZE);
  const [difficulty, setDifficulty] = useState("easy");
  const [difficultyLevel, setDifficultyLevel] = useState(MIN_DIFFICULTY_LEVEL);
  const [moves, setMoves] = useState(0);
  const [adaptiveLevel, setAdaptiveLevel] = useState(0);
  const [score, setScore] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({ accuracy: 0, avgTime: 0 });
  const [timeLeft, setTimeLeft] = useState(INITIAL_TIME);
  const [isGameOver, setIsGameOver] = useState(false);

  // helpers
  // Maps backend difficulty numbers into display labels.
  const levelToLabel = (level) => {
    if (level <= 2) return "easy";
    if (level <= 4) return "medium";
    return "hard";
  };

  // Helper to build a grid that includes the correct answer
  // Builds a grid of unique values that always includes the correct answer.
  const generateGridWithAnswer = (size, answer) => {
    const total = size * size;
    const uniqueValues = new Set();
    const normalizedAnswer = roundAnswer(answer);
    const isIntegerAnswer =
      typeof normalizedAnswer === "number" && Number.isInteger(normalizedAnswer);

    const formatValue = (value) =>
      isIntegerAnswer ? Math.round(value) : roundAnswer(value);

    uniqueValues.add(normalizedAnswer);

    while (uniqueValues.size < total) {
      const direction = Math.random() > 0.5 ? 1 : -1;
      const variation = isIntegerAnswer
        ? Math.floor(Math.random() * 4) + 1 // 1-4 integer steps
        : Math.round((Math.random() * 4 + 0.25) * 100) / 100; // decimal steps
      const candidate = formatValue(normalizedAnswer + direction * variation);
      if (!uniqueValues.has(candidate)) {
        uniqueValues.add(candidate);
      }
    }

    const values = Array.from(uniqueValues);
    for (let i = values.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [values[i], values[j]] = [values[j], values[i]];
    }

    const grid = [];
    for (let r = 0; r < size; r++) {
      grid.push(values.slice(r * size, (r + 1) * size));
    }
    return grid;
  };

  // Rounds numeric answers to two decimals for stable comparisons.
  const roundAnswer = (value) =>
    typeof value === "number" ? Math.round(value * 100) / 100 : value;

  // Load a puzzle from backend or mock fallback
  // Requests a puzzle from the backend and hydrates it with grid data.
  const loadPuzzles = async () => {
    setIsLoading(true);
    try {
      const data = await getPuzzles();
      if (!data) throw new Error("No puzzle returned");

      const backendLevel = data.difficulty ?? difficultyLevel;
      const size = data.gridSize || gridSize || 3;
      const normalizedAnswer = roundAnswer(data.answer);
      const hydratedPuzzle = {
        ...data,
        size,
        gridSize: size,
        answer: normalizedAnswer,
        cells: generateGridWithAnswer(size, normalizedAnswer),
      };

      setDifficultyLevel(backendLevel);
      setDifficulty(levelToLabel(backendLevel));
      setGridSize(size);
      setPuzzle(hydratedPuzzle);
    } catch (err) {
      console.error("❌ Error loading puzzle:", err);
      const fallbackSize = gridSize || 3;
      setPuzzle({
        equation: "3 + 5",
        answer: 8,
        size: fallbackSize,
        gridSize: fallbackSize,
        cells: generateGridWithAnswer(fallbackSize, 8),
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Wrapper that optionally resets backend state before loading puzzles.
  const fetchPuzzle = async ({ resetBackendState = false } = {}) => {
    if (resetBackendState) {
      await resetGameState();
    }
    await loadPuzzles();
  };

  // first load
  useEffect(() => {
    fetchPuzzle({ resetBackendState: true });
  }, []); 

  useEffect(() => {
    if (isGameOver) return;

    const timerId = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerId);
          setIsGameOver(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [isGameOver]);

  // handlers track each tile selection for analytics purposes.
  const handleCellClick = (row, col) => {
    setMoves((m) => m + 1);
    logEvent("cell_click", { row, col, difficulty, adaptiveLevel });
  };

  // Handles puzzle completion (correct or wrong) and fetches the next one.
  const handlePuzzleSolved = async ({
    accuracy = 1,
    avgTime = 8,
    correct = true,
  } = {}) => {
    if (isGameOver) return;

    logEvent("puzzle_solved", { difficulty, adaptiveLevel, score, correct });
    if (correct) {
      setScore((s) => s + 10);
      setAdaptiveLevel((lvl) => lvl + 1);
      setTimeLeft((time) => time + BONUS_TIME);
    }

    try {
      const res = await getNextPuzzle({
        timeTaken: avgTime,
        correct,
        difficulty: difficultyLevel,
      });

      if (res && res.puzzle) {
        const nextLevel = res.nextDifficulty ?? difficultyLevel;
        const nextLabel = levelToLabel(nextLevel);
        const nextGridSize = res.puzzle.gridSize || gridSize || 3;
        const normalizedAnswer = roundAnswer(res.puzzle.answer);
        const hydrated = {
          ...res.puzzle,
          size: nextGridSize,
          gridSize: nextGridSize,
          answer: normalizedAnswer,
          cells: generateGridWithAnswer(nextGridSize, normalizedAnswer),
        };

        setDifficultyLevel(nextLevel);
        setDifficulty(nextLabel);
        setGridSize(nextGridSize);
        setStats({ accuracy, avgTime });
        setPuzzle(hydrated);
        setIsGameOver(false);
      } else {
        console.error("❌ Invalid backend response — puzzle missing.");
      }
    } catch (err) {
      console.error("❌ Error during next puzzle generation:", err);
    }
  };


  // Reinitializes run-specific stats like moves, score, and timer.
  const resetSessionStats = ({ preserveProgress = false } = {}) => {
    setMoves(0);
    setIsGameOver(false);

    if (!preserveProgress) {
      setAdaptiveLevel(0);
      setScore(0);
      setTimeLeft(INITIAL_TIME);
    }
  };

  // Loads a fresh puzzle while optionally preserving progress stats.
  const handleNewPuzzle = async ({ preserveProgress = false } = {}) => {
    resetSessionStats({ preserveProgress });
    logEvent("new_puzzle_requested", { difficulty, gridSize });
    await fetchPuzzle();
  };

  // Fully resets frontend and backend difficulty/grid progression.
  const handleReset = async () => {
    resetSessionStats();
    setDifficulty("easy");
    setDifficultyLevel(MIN_DIFFICULTY_LEVEL);
    setGridSize(MIN_GRID_SIZE);
    logEvent("game_reset", {});
    await fetchPuzzle({ resetBackendState: true });
  };

  // render
  return (
    <div className="game-screen">
      <TopBar
      />

      <StatsBar
        moves={moves}
        difficulty={difficulty}
        adaptiveLevel={adaptiveLevel}
        score={score}
        gridSize={gridSize}
        timeLeft={timeLeft}
        stats={stats}
      />

      {isLoading ? (
        <Loader />
      ) : isGameOver ? (
        <div className="game-over-message">
          <h2>Time&apos;s up!</h2>
          <p>Your final score: {score}</p>
          <button onClick={() => handleNewPuzzle()}>Play Again</button>
        </div>
      ) : puzzle ? (
        <PuzzleGrid
          puzzle={puzzle}
          gridSize={gridSize}
          onCellClick={handleCellClick}
          onPuzzleSolved={handlePuzzleSolved}
          isGameOver={isGameOver}
        />
      ) : (
        <p>Loading puzzle...</p>
      )}

      <ControlPanel
        onNewPuzzle={() => handleNewPuzzle({ preserveProgress: true })}
        onReset={handleReset}
      />
    </div>
  );
}
