// Sprite sheets contain a normal stride and a matching gesture, each one second.
// The gesture replaces an entire stride so feet stay in phase at both seams.
export const trailColumns = 12;
export const trailRows = 10;
export const trailTicks = 300;

export function trailFrame(tick        , id        ) {
  'worklet';
  // Bell glances back, the middle hiker waves, then the last one catches up.
  const start = id === 0 ? 12 : id === 1 ? 47 : 88;
  const phase = (tick + trailTicks - start) % trailTicks;
  return (phase % 60) + (phase < 60 ? 60 : 0);
}
