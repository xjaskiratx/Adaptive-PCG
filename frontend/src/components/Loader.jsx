import React from "react";
import "../styles/Loader.css";

// Loader shows a spinner while new puzzles are being fetched.
export default function Loader() {
  return (
    <div className="loader-container">
      <div className="spinner"></div>
      <p>Generating puzzle...</p>
    </div>
  );
}
