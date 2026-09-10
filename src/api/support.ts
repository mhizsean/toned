import { apiRequest } from "./client";
import type { SupportCategoryId } from "../data/support";

export type SupportSubmitRequest = {
  username: string;
  email: string;
  category: SupportCategoryId;
  message: string;
};

export type SupportSubmitResponse = {
  id: string;
};

export function submitSupport(body: SupportSubmitRequest) {
  return apiRequest<SupportSubmitResponse>("/support", {
    method: "POST",
    body,
  });
}
