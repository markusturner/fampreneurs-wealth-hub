// Plan of a Markus-only member: 'plus', 'pro', 'legacy', or null for everyone else.
export async function markusPlanTier(db: any, userId: string): Promise<string | null> {
  const { data, error } = await db.rpc("markus_plan_tier", { p_user: userId });
  if (error) { console.error("markus_plan_tier failed", error.message); return null; }
  return typeof data === "string" ? data : null;
}
export const MARKUS_PRO_ONLY_MESSAGE = "This is part of Markus AI Pro. Reply to info@fampreneurs.com to upgrade.";
