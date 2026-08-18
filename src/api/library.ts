import { apiRequest } from "./client";
import type {
  LibraryItemRequest,
  LibraryReplaceRequest,
  LibraryResponse,
  RemoveLibraryItemParams,
} from "./types/library";

export async function getLibrary(): Promise<LibraryResponse> {
  return apiRequest<LibraryResponse>("/library");
}

export async function replaceLibrary(
  body: LibraryReplaceRequest,
): Promise<LibraryResponse> {
  return apiRequest<LibraryResponse>("/library", {
    method: "PUT",
    body,
  });
}

export async function addLibraryItem(
  body: LibraryItemRequest,
): Promise<LibraryResponse> {
  return apiRequest<LibraryResponse>("/library/items", {
    method: "POST",
    body,
  });
}

export async function removeLibraryItem(
  params: RemoveLibraryItemParams,
): Promise<LibraryResponse> {
  const search = new URLSearchParams();
  if (params.id) search.set("id", params.id);
  if (params.name) search.set("name", params.name);
  const qs = search.toString();
  return apiRequest<LibraryResponse>(
    `/library/items${qs ? `?${qs}` : ""}`,
    { method: "DELETE" },
  );
}
