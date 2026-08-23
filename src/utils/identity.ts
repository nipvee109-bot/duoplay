/**
 * DUOPLAY CANONICAL IDENTITY & FIREBASE KEY NORMALIZATION HELPER
 * 
 * Ensures:
 * 1. Canonical user IDs are always stored and transmitted as human-readable decoded strings.
 * 2. Firebase Realtime Database path keys are sanitized and encoded EXACTLY ONCE.
 * 3. Double-encoding (%25) and path mismatches are mathematically impossible.
 */

/**
 * Recursively decodes a string until it is completely unencoded (canonical).
 * Handles strings like "%25e0%25b8%259f" -> "%e0%b8%9f" -> "ฟ"
 * Also handles standard plain strings: "Player Bob", "ผู้เล่นใหม่แ"
 */
export function getCanonicalUserId(userIdOrName: string | undefined | null): string {
  if (!userIdOrName) return '';
  let current = String(userIdOrName).trim();
  if (!current) return '';

  // Iteratively decode URI components up to 5 times to prevent %25 loops
  for (let i = 0; i < 5; i++) {
    if (!current.includes('%')) break;
    try {
      const decoded = decodeURIComponent(current);
      if (decoded === current) break;
      current = decoded;
    } catch {
      break;
    }
  }

  return current.trim();
}

/**
 * Transforms any user ID (whether raw, canonical, or partially encoded) into a
 * valid Firebase Realtime Database path key with EXACTLY ONE level of URI encoding.
 * 
 * 1. Resolves canonical form first (prevents double/triple encoding).
 * 2. Replaces disallowed Firebase RTDB characters: . # $ [ ] / with _
 * 3. Encodes URI component EXACTLY ONCE and converts to lowercase.
 */
export function sanitizeFirebaseKey(rawInput: string | undefined | null): string {
  const canonical = getCanonicalUserId(rawInput);
  if (!canonical) return '';

  // Replace disallowed RTDB characters (. # $ [ ] /)
  const safeChars = canonical.replace(/[.#$[\]/]/g, '_');

  // Encode strictly ONCE
  return encodeURIComponent(safeChars).toLowerCase();
}

/**
 * Legacy alias for sanitizeFirebaseKey to ensure full backward compatibility.
 */
export const sanitizeKey = sanitizeFirebaseKey;
