import React, { useState, useEffect } from "react";
import "../styles/StatsBar.css";
import { FaSun, FaMoon } from "react-icons/fa";

// StatsBar shows key gameplay metrics and theme controls.
export default function StatsBar({
  moves,
  difficulty,
  adaptiveLevel,
  score,
  timeLeft = 0,
}) {
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [selectedColor, setSelectedColor] = useState("blue");

  const colors = ["blue", "violet", "teal", "amber"];

  // Toggles between dark and light UI themes.
  const toggleTheme = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    document.body.setAttribute("data-theme", newMode ? "dark" : "light");
  };
  
  // Applies a chosen accent color to the document.
  const handleColorChange = (color) => {
    setSelectedColor(color);
    document.body.setAttribute("data-color", color);
  };

  // Force default color to blue on mount for consistent start state.
  useEffect(() => {
    document.body.setAttribute("data-color", "blue");
    setSelectedColor("blue");
  }, []);

  // Converts a seconds value into mm:ss format for display.
  const formatTime = (seconds) => {
    const safeSeconds = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(safeSeconds / 60)
      .toString()
      .padStart(2, "0");
    const secs = (safeSeconds % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  };

  return (
    <div className="stats-bar">
      <div className="stat-item">
        <span className="label">TIME LEFT:</span>
        <span className="value accent">{formatTime(timeLeft)}</span>
      </div>

      <div className="stat-item">
        <span className="label">MOVES:</span>
        <span className="value accent">{moves}</span>
      </div>

      <div className="stat-item">
        <span className="label">DIFFICULTY:</span>
        <span className="value accent">{difficulty}</span>
      </div>

      <div className="stat-item">
        <span className="label">ADAPTIVE LEVEL:</span>
        <span className="value accent">{adaptiveLevel}</span>
      </div>

      <div className="stat-item">
        <span className="label">SCORE:</span>
        <span className="value accent">{score}</span>
      </div>

      <div className="theme-controls">
        {colors.map((color) => (
          <div
            key={color}
            className={`color-circle ${color} ${
              selectedColor === color ? "selected" : ""
            }`}
            onClick={() => handleColorChange(color)}
          ></div>
        ))}
        <span className="separator">|</span>
        <button className="mode-toggle" onClick={toggleTheme}>
          {isDarkMode ? <FaSun /> : <FaMoon />}
        </button>
      </div>
    </div>
  );
}
