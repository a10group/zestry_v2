// Where to go after sign-in. Only /join/<token> is allowed, anything else goes to the hub.
export function safeNext(n: string | string[] | undefined): string {
  const v = Array.isArray(n) ? n[0] : n;
  return v && /^\/join\/[A-Za-z0-9_-]{20,100}$/.test(v) ? v : "/hub";
}
