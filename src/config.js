export const DEFAULTS = {
  carbonIntensity: 450,
  kwhPerGb: 0.12,
  kwhPerRequest: 0.00005,
  maxResources: 40,
  grades: [
    { note: 'A+', maxGrams: 0.1 },
    { note: 'A', maxGrams: 0.25 },
    { note: 'A-', maxGrams: 0.4 },
    { note: 'B', maxGrams: 0.75 },
    { note: 'C', maxGrams: 1.5 },
    { note: 'D', maxGrams: 3 },
    { note: 'E', maxGrams: 6 },
  ],
};

export function gradeFor(grams) {
  for (const { note, maxGrams } of DEFAULTS.grades) {
    if (grams <= maxGrams) return note;
  }
  return 'F';
}
