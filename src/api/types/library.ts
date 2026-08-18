export type LibraryItem = {
  id: string | null;
  name: string;
};

export type LibraryResponse = {
  items: LibraryItem[];
  updated_at: string | null;
};

export type LibraryReplaceRequest = {
  items: LibraryItem[];
};

export type LibraryItemRequest = {
  id?: string | null;
  name: string;
};

export type RemoveLibraryItemParams = {
  id?: string | null;
  name?: string;
};
