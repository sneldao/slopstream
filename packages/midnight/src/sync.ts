/** Sync predicates for the ledger-9 wallet facade state shape. */
const isProgressStrictlyComplete = (progress: unknown): boolean => {
  if (!progress || typeof progress !== "object") return false;
  const candidate = progress as { isStrictlyComplete?: unknown };
  if (typeof candidate.isStrictlyComplete !== "function") return false;
  return (candidate.isStrictlyComplete as () => boolean)();
};

export const isFacadeStateSynced = (state: {
  shielded?: { progress?: unknown };
  dust?: { progress?: unknown };
  unshielded?: { progress?: unknown };
  protocol?: { _tag?: string };
}): boolean =>
  isProgressStrictlyComplete(state.shielded?.progress) &&
  isProgressStrictlyComplete(state.dust?.progress) &&
  isProgressStrictlyComplete(state.unshielded?.progress) &&
  state.protocol?._tag === "Settled";
