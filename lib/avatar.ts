/** Resolve a stored avatar path (R2 key or external URL) to a displayable URL. */
export function getAvatarUrl(
  avatarPath: string | null | undefined,
  fallback: string | null = null,
): string | null {
  if (!avatarPath) return fallback;
  if (avatarPath.startsWith("http")) return avatarPath;
  return `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? ""}/${avatarPath}`;
}
