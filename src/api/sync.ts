import { apiRequest } from "./client";
import type {
  SyncMergeRequest,
  SyncMergeResponse,
  SyncPullResponse,
  SyncPushRequest,
  SyncPushResponse,
} from "./types/sync";

export async function pushSync(
  body: SyncPushRequest = {},
): Promise<SyncPushResponse> {
  return apiRequest<SyncPushResponse>("/sync/push", {
    method: "POST",
    body,
  });
}

export async function pullSync(since?: string): Promise<SyncPullResponse> {
  const search = new URLSearchParams();
  if (since) search.set("since", since);
  const qs = search.toString();
  return apiRequest<SyncPullResponse>(`/sync/pull${qs ? `?${qs}` : ""}`);
}

export async function fullSync(
  body: SyncPushRequest = {},
): Promise<SyncPullResponse> {
  return apiRequest<SyncPullResponse>("/sync/full", {
    method: "POST",
    body,
  });
}

export async function mergeSync(
  body: SyncMergeRequest,
): Promise<SyncMergeResponse> {
  return apiRequest<SyncMergeResponse>("/sync/merge", {
    method: "POST",
    body: {
      local: body.local,
      strategy: body.strategy ?? "prefer_local",
    },
  });
}
