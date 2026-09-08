import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import {
  createTemplate,
  deleteTemplate,
  listTemplates,
  saveTemplateCopy,
  updateTemplate,
} from "../api/templates";
import {
  templateFromApi,
  templateToCreateBody,
  templateToUpdateBody,
} from "../api/types/templates";
import type { ApiSessionTemplate, ApiSessionTemplateCreate } from "../api/types/templates";
import { SessionTemplate } from "../data/sessionTemplates";
import { useProfileStore } from "./profileStore";

const LEGACY_OVERRIDES_KEY = "toned_session_template_overrides";
const LEGACY_REMOVED_KEY = "toned_session_template_removed";
const LEGACY_CLOUD_IDS_KEY = "toned_session_template_cloud_ids";

type SessionTemplateStore = {
  catalogue: SessionTemplate[];
  overrides: Record<string, SessionTemplate>;
  cloudIds: Record<string, string>;
  loaded: boolean;
  loadTemplates: () => Promise<void>;
  loadOverrides: () => Promise<void>;
  pullCloudTemplates: () => Promise<void>;
  getLocalSyncTemplates: () => ApiSessionTemplateCreate[];
  applySyncedTemplates: (templates: ApiSessionTemplate[]) => void;
  applySyncedTemplatesKeepLocal: (templates: ApiSessionTemplate[]) => void;
  saveTemplate: (template: SessionTemplate) => Promise<void>;
  removeTemplate: (id: string) => Promise<void>;
  resetAllTemplates: () => Promise<void>;
  getTemplate: (id: string | undefined) => SessionTemplate | undefined;
  getTemplates: () => SessionTemplate[];
};

function withSavedSource(template: SessionTemplate): SessionTemplate {
  return { ...template, source: "saved" };
}

function isSignedIn(): boolean {
  return useProfileStore.getState().isSignedIn;
}

function isSystemTemplate(id: string, catalogue: SessionTemplate[]): boolean {
  return catalogue.some((template) => template.id === id);
}

async function persistCloudSave(
  template: SessionTemplate,
  cloudIds: Record<string, string>,
  catalogue: SessionTemplate[],
): Promise<string | null> {
  const existingCloudId = cloudIds[template.id];
  if (existingCloudId) {
    const updated = await updateTemplate(
      existingCloudId,
      templateToUpdateBody(template),
    );
    return updated.id;
  }

  if (isSystemTemplate(template.id, catalogue)) {
    const copy = await saveTemplateCopy(template.id);
    const updated = await updateTemplate(
      copy.id,
      templateToUpdateBody(template),
    );
    return updated.id;
  }

  const created = await createTemplate(templateToCreateBody(template));
  return created.id;
}

export const useSessionTemplateStore = create<SessionTemplateStore>(
  (set, get) => ({
    catalogue: [],
    overrides: {},
    cloudIds: {},
    loaded: false,

    loadTemplates: async () => {
      await AsyncStorage.multiRemove([
        LEGACY_OVERRIDES_KEY,
        LEGACY_REMOVED_KEY,
        LEGACY_CLOUD_IDS_KEY,
      ]).catch(() => {});

      try {
        const { items } = await listTemplates({ auth: isSignedIn() });
        const system = items
          .filter((item) => item.source === "system")
          .map(templateFromApi);
        const overrides: Record<string, SessionTemplate> = {};
        const cloudIds: Record<string, string> = {};
        for (const item of items) {
          if (item.source !== "user") continue;
          const mapped = templateFromApi(item);
          overrides[mapped.id] = mapped;
          cloudIds[mapped.id] = item.id;
        }
        set({
          catalogue: system,
          overrides,
          cloudIds,
          loaded: true,
        });
      } catch {
        set({ loaded: true });
      }
    },

    loadOverrides: async () => {
      await get().loadTemplates();
    },

    pullCloudTemplates: async () => {
      await get().loadTemplates();
    },

    getLocalSyncTemplates: () => {
      const { overrides, cloudIds, catalogue } = get();
      return Object.values(overrides).map((template) => {
        const body = templateToCreateBody(template);
        const cloudId = cloudIds[template.id];
        return {
          ...body,
          ...(cloudId ? { id: cloudId } : {}),
          origin_id: isSystemTemplate(template.id, catalogue)
            ? template.id
            : undefined,
        };
      });
    },

    applySyncedTemplates: (templates) => {
      const overrides: Record<string, SessionTemplate> = {};
      const cloudIds: Record<string, string> = {};
      for (const item of templates) {
        const mapped = templateFromApi(item);
        overrides[mapped.id] = mapped;
        cloudIds[mapped.id] = item.id;
      }
      set({ overrides, cloudIds });
    },

    applySyncedTemplatesKeepLocal: (templates) => {
      const overrides = { ...get().overrides };
      const cloudIds = { ...get().cloudIds };
      for (const item of templates) {
        const mapped = templateFromApi(item);
        if (overrides[mapped.id]) continue;
        overrides[mapped.id] = mapped;
        cloudIds[mapped.id] = item.id;
      }
      set({ overrides, cloudIds });
    },

    saveTemplate: async (template) => {
      if (!isSignedIn()) return;
      const toSave = withSavedSource(template);
      const overrides = { ...get().overrides, [toSave.id]: toSave };
      set({ overrides });

      try {
        const cloudId = await persistCloudSave(
          toSave,
          get().cloudIds,
          get().catalogue,
        );
        if (cloudId && get().cloudIds[toSave.id] !== cloudId) {
          set({ cloudIds: { ...get().cloudIds, [toSave.id]: cloudId } });
        }
      } catch {
        // Keep the in-memory copy for this session if the network call fails.
      }
    },

    removeTemplate: async (id) => {
      if (!isSignedIn()) return;
      const { [id]: _removed, ...rest } = get().overrides;
      const { [id]: cloudId, ...restCloudIds } = get().cloudIds;

      if (cloudId) {
        try {
          await deleteTemplate(cloudId);
        } catch {
          // Continue with the local unsave.
        }
      }

      set({ overrides: rest, cloudIds: restCloudIds });
    },

    resetAllTemplates: async () => {
      set({
        catalogue: [],
        overrides: {},
        cloudIds: {},
        loaded: true,
      });
      await AsyncStorage.multiRemove([
        LEGACY_OVERRIDES_KEY,
        LEGACY_REMOVED_KEY,
        LEGACY_CLOUD_IDS_KEY,
      ]).catch(() => {});
    },

    getTemplate: (id) => {
      if (!id) return undefined;
      return (
        get().overrides[id] ??
        get().catalogue.find((template) => template.id === id)
      );
    },

    getTemplates: () => {
      const { catalogue, overrides } = get();
      const catalogueIds = new Set(catalogue.map((template) => template.id));
      const fromCatalogue = catalogue.map(
        (template) => overrides[template.id] ?? template,
      );
      const extras = Object.values(overrides).filter(
        (template) => !catalogueIds.has(template.id),
      );
      return [...fromCatalogue, ...extras];
    },
  }),
);
