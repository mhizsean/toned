import { apiRequest } from "./client";
import type {
  AddTemplateToPlanRequest,
  AddTemplateToPlanResponse,
  ApiSessionTemplate,
  ApiSessionTemplateCreate,
  ApiSessionTemplateList,
  ApiSessionTemplateUpdate,
} from "./types/templates";

export async function listTemplates(options?: {
  auth?: boolean;
}): Promise<ApiSessionTemplateList> {
  return apiRequest<ApiSessionTemplateList>("/templates", {
    auth: options?.auth ?? true,
  });
}

export async function getTemplate(
  templateId: string,
  options?: { auth?: boolean },
): Promise<ApiSessionTemplate> {
  return apiRequest<ApiSessionTemplate>(
    `/templates/${encodeURIComponent(templateId)}`,
    { auth: options?.auth ?? true },
  );
}

export async function createTemplate(
  body: ApiSessionTemplateCreate,
): Promise<ApiSessionTemplate> {
  return apiRequest<ApiSessionTemplate>("/templates", {
    method: "POST",
    body,
  });
}

export async function saveTemplateCopy(
  templateId: string,
): Promise<ApiSessionTemplate> {
  return apiRequest<ApiSessionTemplate>(
    `/templates/${encodeURIComponent(templateId)}/save`,
    { method: "POST" },
  );
}

export async function updateTemplate(
  templateId: string,
  body: ApiSessionTemplateUpdate,
): Promise<ApiSessionTemplate> {
  return apiRequest<ApiSessionTemplate>(
    `/templates/${encodeURIComponent(templateId)}`,
    { method: "PATCH", body },
  );
}

export async function deleteTemplate(templateId: string): Promise<void> {
  await apiRequest<null>(`/templates/${encodeURIComponent(templateId)}`, {
    method: "DELETE",
  });
}

export async function addTemplateToPlan(
  templateId: string,
  body: AddTemplateToPlanRequest,
): Promise<AddTemplateToPlanResponse> {
  return apiRequest<AddTemplateToPlanResponse>(
    `/templates/${encodeURIComponent(templateId)}/add-to-plan`,
    { method: "POST", body },
  );
}
