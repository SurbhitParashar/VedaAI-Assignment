import type { GeneratedQuestion } from "@vedaai/shared";

export function DifficultyBadge({
  difficulty,
}: {
  difficulty: GeneratedQuestion["difficulty"];
}) {
  const label =
    difficulty === "medium"
      ? "Moderate"
      : difficulty[0].toUpperCase() + difficulty.slice(1);
  return <span className={`badge ${difficulty}`}>{label}</span>;
}