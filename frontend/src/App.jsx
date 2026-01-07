import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import GameScreen from "./pages/GameScreen";
import "./App.css";

// App component wires up the router and redirects everything to the game route.
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/game" element={<GameScreen />} />
        <Route path="*" element={<Navigate to="/game" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
