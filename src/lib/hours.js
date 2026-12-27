/** Hours from one clock time to the next, across midnight if needed. */
export function hoursBetween(start, end) {
  const minutes = (value) => {
    const [h, m] = value.split(':').map(Number);
    return h * 60 + m;
  };
  const from = minutes(start);
  let to = minutes(end);
  if (to <= from) to += 24 * 60; // past midnight
  return ((to - from) / 60).toFixed(1);
}
