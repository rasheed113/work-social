export function getNextExpandedTeamId(currentTeamId: number | null, selectedTeamId: number): number | null {
  return currentTeamId === selectedTeamId ? null : selectedTeamId;
}
