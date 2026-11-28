/** Plain-language reasons for a failed browser geolocation request. */
export function locationProblem(code: number): string {
  if (code === 1) return "Location is turned off for this site. Allow it in your browser settings, or type a starting point instead.";
  if (code === 3) return "Finding you took too long. Step near a window and retry, or type a starting point.";
  return "Your device could not work out where it is. Type a starting point instead.";
}
