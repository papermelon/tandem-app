type AuthUserLike = {
  user_metadata?: { name?: unknown } | null;
  email?: string | null;
};

export function getUserDisplayName(
  user: AuthUserLike,
  options: { preserveEmptyEmailLocalPart?: boolean } = {}
) {
  const metadataName = typeof user.user_metadata?.name === "string" ? user.user_metadata.name.trim() : "";
  const emailLocalPart = user.email?.split("@")[0];

  if (metadataName) return metadataName;
  if (options.preserveEmptyEmailLocalPart) return emailLocalPart ?? "Caregiver";
  return emailLocalPart || "Caregiver";
}

export function getInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "C"
  );
}
