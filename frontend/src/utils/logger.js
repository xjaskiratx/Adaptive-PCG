import { sendLog } from "./api"; // backend log sender

// Local in-memory event log
const logs = [];

// Logs an event in memory and asynchronously ships it to the backend.
export const logEvent = (type, details = {}) => {
  const entry = {
    timestamp: new Date().toISOString(),
    type,
    ...details,
  };

  // Store locally
  logs.push(entry);
  console.log(
    `[Event] type=${entry.type} difficulty=${entry.difficulty ?? "n/a"} grid=${entry.gridSize ?? "n/a"}`
  );

  // Attempt backend send (non-blocking)
  sendLog(entry).catch((err) => {
    console.warn("Could not send log to backend:", err?.message);
  });

  return entry;
};

// Provides read access to the accumulated local logs array.
export const getLogs = () => logs;
