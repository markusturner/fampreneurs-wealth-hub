// Unknown or failed reads are not proof that a member needs setup.
export function onboardingCompletion(data: { id: string } | null, error: unknown): boolean | null {
  return error ? null : Boolean(data)
}

export function canCheckMemberSetup(input: { loading: boolean; roleLoading: boolean; roleError?: unknown; hasUser: boolean; hasProfile: boolean; staff: boolean; skip: boolean; markus: boolean }) {
  return !input.loading && !input.roleLoading && !input.roleError && input.hasUser && input.hasProfile && !input.staff && !input.skip && !input.markus
}