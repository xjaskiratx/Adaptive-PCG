from flask import Flask, jsonify, request
from flask_cors import CORS

try:
    from pcg_data_engine.generate_equations import generate_equation
except ModuleNotFoundError:
    # Allow running the script directly without installing the package.
    from generate_equations import generate_equation

app = Flask(__name__)
CORS(app)

# Keep difficulty/grid state for this session
current_difficulty = 1
current_grid_size = 3
success_streak = 0
failure_streak = 0
MIN_DIFFICULTY = 1
MAX_DIFFICULTY = 5
MIN_GRID_SIZE = 3
MAX_GRID_SIZE = 6

# Computes the next equation difficulty level using streak rules.
def get_next_difficulty(time_taken, correct, current):
    global success_streak, failure_streak

    if correct and time_taken <= 5:
        success_streak += 1
        failure_streak = 0
    elif (not correct) or time_taken >= 10:
        failure_streak += 1
        success_streak = 0
    else:
        success_streak = 0
        failure_streak = 0

    if success_streak >= 5:
        success_streak = 0
        return current + 1

    if failure_streak >= 5:
        failure_streak = 0
        return current - 1

    return current


# Returns the current puzzle snapshot for the frontend to render.
@app.route("/get_puzzle", methods=["GET"])
def get_puzzle():
    global current_difficulty, current_grid_size
    puzzle = generate_equation(current_difficulty)
    return jsonify({
        "equation": puzzle["equation"],
        "answer": puzzle["answer"],
        "difficulty": current_difficulty,
        "gridSize": current_grid_size
    })


# Accepts performance stats and responds with the next adaptive puzzle.
@app.route("/next_puzzle", methods=["POST"])
def next_puzzle():
    global current_difficulty
    data = request.get_json()

    time_taken = data.get("timeTaken", 0)
    correct = data.get("correct", False)

    # update difficulty relative to current state
    global current_grid_size
    proposed = get_next_difficulty(time_taken, correct, current_difficulty)

    if proposed > MAX_DIFFICULTY:
        if current_grid_size < MAX_GRID_SIZE:
            current_grid_size += 1
            current_difficulty = MIN_DIFFICULTY
        else:
            current_difficulty = MAX_DIFFICULTY
    elif proposed < MIN_DIFFICULTY:
        if current_grid_size > MIN_GRID_SIZE:
            current_grid_size -= 1
            current_difficulty = MAX_DIFFICULTY
        else:
            current_difficulty = MIN_DIFFICULTY
    else:
        current_difficulty = proposed

    # generate a new puzzle
    puzzle = generate_equation(current_difficulty)

    return jsonify({
        "nextDifficulty": current_difficulty,
        "gridSize": current_grid_size,
        "puzzle": {
            "equation": puzzle["equation"],
            "answer": puzzle["answer"],
            "gridSize": current_grid_size
        }
    })


# Resets adaptive progression to base difficulty and grid size.
@app.route("/reset_state", methods=["POST"])
def reset_state():
    global current_difficulty, current_grid_size, success_streak, failure_streak
    current_difficulty = MIN_DIFFICULTY
    current_grid_size = MIN_GRID_SIZE
    success_streak = 0
    failure_streak = 0
    puzzle = generate_equation(current_difficulty)
    return jsonify({
        "difficulty": current_difficulty,
        "gridSize": current_grid_size,
        "equation": puzzle["equation"],
        "answer": puzzle["answer"]
    }), 200


# Receives gameplay telemetry and prints it via Flask's logger.
@app.route("/log", methods=["POST"])
def ingest_log():
    entry = request.get_json() or {}
    app.logger.info("Gameplay event: %s", entry)
    return jsonify({"status": "ok"}), 201


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=True, use_reloader=False)
