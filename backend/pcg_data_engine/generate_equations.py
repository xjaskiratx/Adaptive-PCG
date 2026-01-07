import random, json, os

# Generates a single arithmetic expression tuned to the provided difficulty.
def generate_equation(level):
    if level == 1:  # Easy: single-digit addition/subtraction
        a, b = random.randint(1, 9), random.randint(1, 9)
        op = random.choice(["+", "-"])
    elif level == 2:  # Two-digit numbers
        a, b = random.randint(10, 99), random.randint(1, 9)
        op = random.choice(["+", "-"])
    elif level == 3:  # Multiplication/division small
        a, b = random.randint(2, 9), random.randint(2, 9)
        op = random.choice(["*", "/"])
    elif level == 4:  # Mixed operations
        a, b, c = random.randint(1, 9), random.randint(1, 9), random.randint(1, 9)
        op1, op2 = random.choice(["+", "-"]), random.choice(["*", "/"])
        expr = f"{a} {op1} {b} {op2} {c}"
        return {"equation": expr, "answer": round(eval(expr), 2), "difficulty_level": level}
    else:  # Level 5: longer expressions
        nums = [str(random.randint(1, 9)) for _ in range(4)]
        ops = [random.choice(["+", "-", "*", "/"]) for _ in range(3)]
        expr = " ".join(sum(zip(nums, ops + [""]), ()))
        return {"equation": expr, "answer": round(eval(expr), 2), "difficulty_level": level}

    expr = f"{a} {op} {b}"
    return {"equation": expr, "answer": round(eval(expr), 2), "difficulty_level": level}

# Precomputes a JSON dataset of sample puzzles for every difficulty.
def build_dataset():
    dataset = [generate_equation(level) for level in range(1, 6) for _ in range(100)]
    os.makedirs("datasets", exist_ok=True)
    with open("datasets/puzzles_by_difficulty.json", "w") as f:
        json.dump(dataset, f, indent=2)
    print("✅ Generated datasets/puzzles_by_difficulty.json")

if __name__ == "__main__":
    build_dataset()
