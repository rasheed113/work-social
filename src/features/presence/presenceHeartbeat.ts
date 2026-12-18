export type PresenceHeartbeatResult = { error: unknown | null };

export async function runPresenceHeartbeat(
  invoke: () => PromiseLike<PresenceHeartbeatResult>,
  onError: (error: unknown) => void,
): Promise<boolean> {
  try {
    const { error } = await invoke();
    if (error) {
      onError(error);
      return false;
    }
    return true;
  } catch (error) {
    onError(error);
    return false;
  }
}
