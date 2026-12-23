export const maxPhotoBytes = 15 * 1024 * 1024;
export const maxDishNameLength = 100;
export const maxRecipeLength = 20000;
export const maxNotesLength = 5000;

export function recipeLink(value: string) {
  const link = value.trim();
  if (!/^https?:\/\//i.test(link) || /\s/.test(link) || link.length > 2048) return null;
  try {
    const url = new URL(link);
    return url.hostname && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
