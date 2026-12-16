// Where to send someone after signing in. Only paths on this site are allowed,
// so a crafted link can't bounce people to another website.
export function safeNext(
  value: string | null | undefined,
  fallback = "/account",
) {
  return value && value.startsWith("/") && !value.startsWith("//")
    ? value
    : fallback;
}
