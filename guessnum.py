import json
import random
from pathlib import Path

# Each level: name, highest number, attempts allowed (None = no limit)
LEVELS = {
    "1": ("Easy", 50, 10),
    "2": ("Classic", 100, None),
    "3": ("Hard", 500, 10),
}
DEFAULT_LEVEL = "2"
MAX_HINTS = 2

# Best scores are kept here so they are still there next time you play
SCORES_FILE = Path.home() / ".guessnum_scores.json"


def main():
    print("Number Guessing Game")
    best_scores = load_scores()

    try:
        while True:
            level = show_menu(best_scores)
            name = LEVELS[level][0]
            attempts = play_round(level)

            if attempts is not None and is_best(best_scores, name, attempts):
                print("New best score for", name + "!")
                best_scores[name] = attempts
                save_scores(best_scores)

            if not ask_play_again():
                break
    except (EOFError, KeyboardInterrupt):
        print()

    print("Thanks for playing!")


def show_menu(best_scores):
    """Show the levels and return the one the player picks."""
    print()
    for key, (name, highest, limit) in LEVELS.items():
        allowed = f"{limit} attempts" if limit else "no attempt limit"
        best = f", best score: {best_scores[name]}" if name in best_scores else ""
        print(f"  {key}. {name}: 0 to {highest}, {allowed}{best}")

    while True:
        choice = input(f"Choose a level (Enter for {LEVELS[DEFAULT_LEVEL][0]}): ").strip()
        if choice == "":
            return DEFAULT_LEVEL
        if choice in LEVELS:
            return choice
        print("Please type 1, 2 or 3.")


def play_round(level):
    """Play one round. Return the attempts used, or None if it was not won."""
    name, highest, limit = LEVELS[level]
    secret_number = random.randint(0, highest)
    low, high = 0, highest
    attempts = 0
    hints_used = 0
    guesses = []

    print()
    print("I'm thinking of a number from 0 to", highest)
    print("Type 'hint' for a clue (costs 1 attempt) or 'quit' to give up.")

    while limit is None or attempts < limit:
        if limit is not None:
            print("Attempts left:", limit - attempts)

        number = guess_number(low, high, highest, guesses)

        if number == "quit":
            print("The number was", secret_number)
            return None

        if number == "hint":
            if hints_used == MAX_HINTS:
                print("You have used all your hints.")
            elif limit is not None and limit - attempts == 1:
                print("This is your last attempt, so you can't spend it on a hint.")
            else:
                hints_used += 1
                attempts += 1
                print("Hint:", get_hint(secret_number, hints_used))
            continue

        attempts += 1
        guesses.append(number)

        if get_answer(number, secret_number):
            word = "attempt" if attempts == 1 else "attempts"
            print("🎊You Win! You guessed it in", attempts, word + ".")
            show_guesses(guesses)
            return attempts

        # Every wrong guess narrows down where the number can be
        if number < secret_number:
            low = max(low, number + 1)
        else:
            high = min(high, number - 1)

    print("Out of attempts! The number was", secret_number)
    show_guesses(guesses)
    return None


def guess_number(low, high, highest, guesses):
    """Ask until the player types a new number in range, 'hint' or 'quit'."""
    while True:
        text = input(f"Enter your number ({low} to {high}): ").strip().lower()
        if text in ("hint", "quit"):
            return text

        try:
            number = int(text)
        except ValueError:
            print("That is not a whole number. Try again.")
            continue

        if number < 0 or number > highest:
            print("Pick a number from 0 to", highest)
        elif number in guesses:
            print("You already tried", number)
        else:
            return number


def get_answer(number, secret_number):
    if number < secret_number:
        print("Too low! Try again!!!")
        return False
    elif number > secret_number:
        print("Too high! Try again!!!")
        return False
    else:
        print("You guessed it Right🎊🎊🎊")
        return True


def get_hint(secret_number, hint_count):
    if hint_count == 1:
        kind = "even" if secret_number % 2 == 0 else "odd"
        return f"the number is {kind}."
    if secret_number % 3 == 0:
        return "the number can be divided by 3."
    return "the number can't be divided by 3."


def show_guesses(guesses):
    print("Your guesses:", ", ".join(str(number) for number in guesses))


def ask_play_again():
    while True:
        answer = input("Play again? (y/n): ").strip().lower()
        if answer in ("y", "yes"):
            return True
        if answer in ("n", "no"):
            return False
        print("Please type y or n.")


def is_best(best_scores, name, attempts):
    return name not in best_scores or attempts < best_scores[name]


def load_scores():
    """Read the saved scores. A missing or damaged file means no scores yet."""
    try:
        saved = json.loads(SCORES_FILE.read_text(encoding="utf-8"))
        return {name: int(saved[name]) for name, _, _ in LEVELS.values() if name in saved}
    except (OSError, ValueError, TypeError):
        return {}


def save_scores(best_scores):
    try:
        SCORES_FILE.write_text(json.dumps(best_scores), encoding="utf-8")
    except OSError:
        print("(Your best score could not be saved.)")


if __name__ == "__main__":
    main()
