/**
 * Headers for server-side REST calls with the service key.
 * New opaque keys (sb_secret_…) are not JWTs: sending them as "Authorization: Bearer" fails with
 * "Expected 3 parts in JWT", so they go only in `apikey`. Legacy JWT keys keep the Bearer header.
 */
export function serviceRestHeaders(key: string): Record<string, string> {
  return key.split(".").length === 3 ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
}
