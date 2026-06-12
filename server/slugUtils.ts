/**
 * Utility to extract a numeric book ID from a URL slug or plain ID.
 *
 * Supported formats:
 *   "42"                    → 42   (plain numeric ID)
 *   "book-title-42"         → 42   (slug ending with -<id>)
 *
 * Returns null when the input doesn't match any known pattern.
 */
export function extractBookIdFromSlug(slugOrId: string): number | null {
  // Pure numeric ID
  if (/^\d+$/.test(slugOrId)) {
    return parseInt(slugOrId, 10);
  }

  // Slug pattern: some-text-<id>
  const match = slugOrId.match(/-(\d+)$/);
  if (match) {
    return parseInt(match[1], 10);
  }

  return null;
}

/**
 * Generate a URL-friendly slug from a book title and ID.
 *
 * Examples:
 *   ("The Great Gatsby", 42)  → "the-great-gatsby-42"
 *   ("Harry Potter & the Philosopher's Stone", 7) → "harry-potter-the-philosophers-stone-7"
 */
export function generateBookSlug(title: string, id: number): string {
  const slug = title
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // strip diacritics
    .replace(/['']/g, "")                              // remove apostrophes
    .replace(/[^a-z0-9]+/g, "-")                       // non-alphanumeric → hyphen
    .replace(/^-+|-+$/g, "")                           // trim leading/trailing hyphens
    .replace(/-{2,}/g, "-");                            // collapse multiple hyphens
  return `${slug}-${id}`;
}
