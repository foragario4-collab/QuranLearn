export function feedback(
  option: number,
  correct: number,
  selected: number | null,
) {
  if (selected === null) return "neutral";
  if (option === correct) return "right";
  return option === selected ? "wrong" : "neutral";
}
