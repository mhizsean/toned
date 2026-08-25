/** Capitalize the first letter of each word without rewriting acronyms like RDL. */
export function formatExerciseDisplayName(name: string): string {
  return name.replace(/\b([a-z])/g, (letter) => letter.toUpperCase());
}
