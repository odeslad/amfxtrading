// The one `subscribe` frame of the socket (specs 041 and 100): every tick pair any component
// asked for plus the swing flag. The backend replaces the whole subscription with each frame,
// so the wishes of every page travel together.
export function subscriptionFrame(tickKeys: Iterable<string>, swing: boolean): string {
  const ticks = [...tickKeys].map(key => {
    const at = key.lastIndexOf('|');
    return { broker: key.slice(0, at), symbol: key.slice(at + 1) };
  });
  return JSON.stringify(swing ? { type: 'subscribe', ticks, swing: true } : { type: 'subscribe', ticks });
}
