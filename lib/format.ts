export const km = (metres: number) => (metres < 950 ? `${Math.round(metres / 10) * 10} m` : `${(metres / 1000).toFixed(1)} km`);
export const mins = (seconds: number) => `${Math.max(1, Math.round(seconds / 60))} min`;
