
import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

const puzzles = [
  {
    id: 1,
    title: "The Forgotten Sequence",
    category: "Pattern Recognition",
    difficulty: "Easy",
    icon: "🔢",

    description:
      "An enchanted sequence is written on an ancient Hogwarts wall. Find the missing number.",

    question: "2, 6, 12, 20, 30, ?",

    hint:
      "Look at the difference between consecutive numbers. Does that difference stay the same?",

    answers: ["42"],

    explanation:
      "The differences are 4, 6, 8, 10 and 12. Each difference increases by 2. Therefore, 30 + 12 = 42.",
  },

  {
    id: 2,
    title: "The Three Enchanted Chests",
    category: "Logical Deduction",
    difficulty: "Medium",
    icon: "🗝️",

    description:
      "A golden key is hidden in exactly one of three chests. Each chest carries a statement.",

    question:
      "Chest A: The key is NOT in Chest A.\nChest B: The key is in Chest A.\nChest C: The key is NOT in Chest C.\n\nExactly ONE statement is true. Which chest contains the key?",

    hint:
      "Assume the key is in each chest, one at a time. Count how many statements become true.",

    answers: ["c", "chest c", "chest c contains the key"],

    explanation:
      "If the key is in Chest C, the first statement is true, the second is false, and the third is false. Exactly one statement is true. Therefore, Chest C contains the key.",
  },

  {
    id: 3,
    title: "The Invisibility Cloak",
    category: "Critical Thinking",
    difficulty: "Hard",
    icon: "🧥",

    description:
      "An invisibility cloak belongs to exactly one of three students: Alice, Ben or Clara.",

    question:
      "Alice says: Ben has the cloak.\nBen says: I do NOT have the cloak.\nClara says: Alice does NOT have the cloak.\n\nExactly ONE student is telling the truth. Who has the cloak?",

    hint:
      "Test each possible owner. Count the true statements in each case.",

    answers: ["alice", "alice has the cloak"],

    explanation:
      "If Alice has the cloak, Alice's statement is false, Ben's statement is true, and Clara's statement is false. Exactly one statement is true. If Ben or Clara has it, two statements become true. Therefore, Alice has the cloak.",
  },
];

function PuzzleRoom({ studentEmail }) {
  const storageKey = `hogwartsPuzzles_${studentEmail}`;

  const [solved, setSolved] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) || [];
    } catch {
      return [];
    }
  });

  const [currentIndex, setCurrentIndex] = useState(() => {
    const saved = (() => {
      try {
        return JSON.parse(localStorage.getItem(storageKey)) || [];
      } catch {
        return [];
      }
    })();

    const firstUnsolved = puzzles.findIndex(
      (puzzle) => !saved.includes(puzzle.id)
    );

    return firstUnsolved === -1 ? puzzles.length : firstUnsolved;
  });

  const [answer, setAnswer] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(solved));
  }, [solved, storageKey]);

  const currentPuzzle = puzzles[currentIndex];

  const submitAnswer = () => {
    if (!answer.trim()) {
      setFeedback("Enter your answer first!");
      return;
    }

    const normalizedAnswer = answer
      .trim()
      .toLowerCase()
      .replace(/[.!?]/g, "")
      .replace(/\s+/g, " ");

    if (currentPuzzle.answers.includes(normalizedAnswer)) {
      setSolved((previous) =>
        previous.includes(currentPuzzle.id)
          ? previous
          : [...previous, currentPuzzle.id]
      );

      setFeedback("Correct! The enchanted chamber opens! ✨");
    } else {
      setFeedback("Not quite! Examine the clues and try again.");
    }
  };

  const nextPuzzle = () => {
    setCurrentIndex((previous) => previous + 1);
    setAnswer("");
    setShowHint(false);
    setFeedback("");
  };

  const resetPuzzles = () => {
    setSolved([]);
    setCurrentIndex(0);
    setAnswer("");
    setShowHint(false);
    setFeedback("");
  };

  const progress = Math.round(
    (solved.length / puzzles.length) * 100
  );

  return (
    <div className="space-y-7">

      <div>
        <h1 className="text-3xl font-bold text-yellow-300">
          The Enchanted Puzzle Chamber 🗝️
        </h1>

        <p className="mt-2 text-purple-200">
          Challenge your mind. Solve the mysteries. Unlock the chamber.
        </p>
      </div>

      {/* Puzzle progress */}

      <div className="rounded-xl border border-yellow-600 bg-purple-950 p-6">

        <div className="flex justify-between gap-3">

          <div>
            <h2 className="text-xl font-bold text-yellow-300">
              Your Progress
            </h2>

            <p className="mt-1 text-sm text-purple-200">
              {solved.length} of {puzzles.length} challenges solved
            </p>
          </div>

          <span className="text-3xl font-bold text-yellow-300">
            {progress}%
          </span>

        </div>

        <div className="mt-4 h-3 overflow-hidden rounded-full bg-purple-900">

          <div
            className="h-full rounded-full bg-yellow-400 transition-all"
            style={{ width: `${progress}%` }}
          />

        </div>

      </div>

      {/* Puzzle navigation */}

      <div className="flex flex-wrap gap-3">

        {puzzles.map((puzzle, index) => (
          <div
            key={puzzle.id}
            className={`rounded-lg border px-4 py-3 ${
              solved.includes(puzzle.id)
                ? "border-green-500 bg-green-950/30"
                : index === currentIndex
                ? "border-yellow-400 bg-purple-800"
                : "border-purple-700 bg-purple-950"
            }`}
          >

            <p className="font-bold text-white">
              Level {index + 1}
            </p>

            <p className="mt-1 text-xs text-purple-200">
              {solved.includes(puzzle.id)
                ? "✓ Solved"
                : index === currentIndex
                ? "Current"
                : "Locked"}
            </p>

          </div>
        ))}

      </div>

      {/* All puzzles completed */}

      {currentIndex >= puzzles.length ? (

        <div className="rounded-xl border border-yellow-500 bg-purple-950 p-8 text-center">

          <div className="text-6xl">🏆</div>

          <h2 className="mt-5 text-3xl font-bold text-yellow-300">
            Chamber Conquered!
          </h2>

          <p className="mt-3 text-purple-200">
            You solved all three challenges. Your reasoning skills have impressed the professors!
          </p>

          <Button
            onClick={resetPuzzles}
            className="mt-6 bg-yellow-500 text-purple-950 hover:bg-yellow-400"
          >
            Play Again
          </Button>

        </div>

      ) : (

        <div className="rounded-xl border border-yellow-600 bg-purple-950 p-6 space-y-6">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div>
              <p className="text-sm text-purple-300">
                LEVEL {currentIndex + 1}
              </p>

              <h2 className="mt-2 text-2xl font-bold text-yellow-300">
                {currentPuzzle.icon} {currentPuzzle.title}
              </h2>
            </div>

            <div className="text-right">
              <p className="text-sm text-purple-200">
                {currentPuzzle.category}
              </p>

              <p className="mt-1 text-xs text-yellow-300">
                {currentPuzzle.difficulty}
              </p>
            </div>

          </div>

          <p className="text-purple-200">
            {currentPuzzle.description}
          </p>

          <div className="whitespace-pre-line rounded-xl border border-purple-700 bg-purple-900 p-5 text-white leading-7">
            {currentPuzzle.question}
          </div>

          {/* Hint */}

          <div>

            <Button
              variant="outline"
              onClick={() => setShowHint(!showHint)}
              className="border-yellow-500 text-yellow-300"
            >
              {showHint ? "Hide Hint" : "Reveal Hint 💡"}
            </Button>

            {showHint && (
              <p className="mt-3 rounded-lg bg-purple-900 p-4 text-sm text-yellow-200">
                Hint: {currentPuzzle.hint}
              </p>
            )}

          </div>

          {/* Answer */}

          {!solved.includes(currentPuzzle.id) ? (

            <div className="space-y-4">

              <Input
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") submitAnswer();
                }}
                placeholder="Enter your answer..."
                className="border-purple-600 bg-purple-900 text-white"
              />

              <Button
                onClick={submitAnswer}
                className="w-full bg-yellow-500 font-bold text-purple-950 hover:bg-yellow-400"
              >
                Submit Answer
              </Button>

              {feedback && (
                <p className={`text-sm font-medium ${
                  feedback.startsWith("Correct")
                    ? "text-green-400"
                    : "text-red-400"
                }`}>
                  {feedback}
                </p>
              )}

            </div>

          ) : (

            <div className="space-y-4">

              <p className="font-bold text-green-400">
                ✓ Challenge completed!
              </p>

              <div className="rounded-lg bg-green-950/30 p-4 text-sm leading-6 text-green-200">
                <strong>Explanation:</strong> {currentPuzzle.explanation}
              </div>

              <Button
                onClick={nextPuzzle}
                className="w-full bg-yellow-500 font-bold text-purple-950 hover:bg-yellow-400"
              >
                {currentIndex === puzzles.length - 1
                  ? "Complete the Chamber"
                  : "Next Challenge →"}
              </Button>

            </div>

          )}

        </div>

      )}

    </div>
  );
}

export default PuzzleRoom;
