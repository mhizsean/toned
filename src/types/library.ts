export type LibraryItem = {
  /** Catalogue / custom exercise id when known; null for name-only local rows. */
  id: string | null;
  name: string;
};

export function libraryItemNames(items: LibraryItem[]): string[] {
  return items.map((item) => item.name);
}

export function libraryItemsFromNames(names: string[]): LibraryItem[] {
  return names.map((name) => ({ id: null, name }));
}
