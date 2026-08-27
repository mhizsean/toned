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
import {
  SESSION_TEMPLATES,
  SessionTemplate,
  getSessionTemplateById as getBuiltInTemplate,
} from "../data/sessionTemplates";
import { useProfileStore } from "./profileStore";

const OVERRIDES_KEY = "toned_session_template_overrides";
const REMOVED_KEY = "toned_session_template_removed";
const CLOUD_IDS_KEY = "toned_session_template_cloud_ids";

type SessionTemplateStore = {
  overrides: Record<string, SessionTemplate>;
  removedIds: string[];
  cloudIds: Record<string, string>;
  loaded: boolean;
  loadOverrides: () => Promise<void>;
  pullCloudTemplates: () => Promise<void>;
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

function persistLocal(
  overrides: Record<string, SessionTemplate>,
  removedIds: string[],
  cloudIds: Record<string, string>,
) {
  return Promise.all([
    AsyncStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides)),
    AsyncStorage.setItem(REMOVED_KEY, JSON.stringify(removedIds)),
    AsyncStorage.setItem(CLOUD_IDS_KEY, JSON.stringify(cloudIds)),
  ]);
}

async function persistCloudSave(
  template: SessionTemplate,
  cloudIds: Record<string, string>,
): Promise<string | null> {
  const existingCloudId = cloudIds[template.id];
  if (existingCloudId) {
    const updated = await updateTemplate(
      existingCloudId,
      templateToUpdateBody(template),
    );
    return updated.id;
  }

  const builtIn = getBuiltInTemplate(template.id);
  if (builtIn) {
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
    overrides: {},
    removedIds: [],
    cloudIds: {},
    loaded: false,

    loadOverrides: async () => {
      try {
        const [overridesData, removedData, cloudIdsData] = await Promise.all([
          AsyncStorage.getItem(OVERRIDES_KEY),
          AsyncStorage.getItem(REMOVED_KEY),
          AsyncStorage.getItem(CLOUD_IDS_KEY),
        ]);
        const overrides = overridesData
          ? (JSON.parse(overridesData) as Record<string, SessionTemplate>)
          : {};
        const removedIds = removedData
          ? (JSON.parse(removedData) as string[])
          : [];
        const cloudIds = cloudIdsData
          ? (JSON.parse(cloudIdsData) as Record<string, string>)
          : {};
        set({
          overrides: overrides ?? {},
          removedIds: Array.isArray(removedIds) ? removedIds : [],
          cloudIds: cloudIds ?? {},
          loaded: true,
        });
      } catch {
        set({ loaded: true, overrides: {}, removedIds: [], cloudIds: {} });
      }
    },

    pullCloudTemplates: async () => {
      if (!isSignedIn()) return;
      try {
        const { items } = await listTemplates({ auth: true });
        const nextOverrides = { ...get().overrides };
        const nextCloudIds = { ...get().cloudIds };
        for (const item of items) {
          if (item.source !== "user") continue;
          const mapped = templateFromApi(item);
          nextOverrides[mapped.id] = mapped;
          nextCloudIds[mapped.id] = item.id;
        }
        set({ overrides: nextOverrides, cloudIds: nextCloudIds });
        await persistLocal(nextOverrides, get().removedIds, nextCloudIds);
      } catch {
        // Keep local copies if the pull fails.
      }
    },

    saveTemplate: async (template) => {
      const toSave = withSavedSource(template);
      const removedIds = get().removedIds.filter((id) => id !== toSave.id);
      const overrides = { ...get().overrides, [toSave.id]: toSave };
      const cloudIds = get().cloudIds;
      set({ overrides, removedIds });
      await persistLocal(overrides, removedIds, cloudIds);

      if (!isSignedIn()) return;
      void persistCloudSave(toSave, cloudIds)
        .then(async (cloudId) => {
          if (!cloudId) return;
          const latest = get();
          if (latest.cloudIds[toSave.id] === cloudId) return;
          const nextCloudIds = { ...latest.cloudIds, [toSave.id]: cloudId };
          set({ cloudIds: nextCloudIds });
          await persistLocal(latest.overrides, latest.removedIds, nextCloudIds);
        })
        .catch(() => {});
    },

    removeTemplate: async (id) => {
      const builtIn = getBuiltInTemplate(id);
      const { [id]: _removed, ...rest } = get().overrides;
      const { [id]: cloudId, ...restCloudIds } = get().cloudIds;

      if (isSignedIn() && cloudId) {
        void deleteTemplate(cloudId).catch(() => {});
      }

      if (builtIn?.source === "system") {
        set({ overrides: rest, cloudIds: restCloudIds });
        await persistLocal(rest, get().removedIds, restCloudIds);
        return;
      }

      const removedIds = Array.from(new Set([...get().removedIds, id]));
      set({ overrides: rest, removedIds, cloudIds: restCloudIds });
      await persistLocal(rest, removedIds, restCloudIds);
    },

    resetAllTemplates: async () => {
      set({ overrides: {}, removedIds: [], cloudIds: {}, loaded: true });
      await AsyncStorage.multiRemove([
        OVERRIDES_KEY,
        REMOVED_KEY,
        CLOUD_IDS_KEY,
      ]);
    },

    getTemplate: (id) => {
      if (!id) return undefined;
      if (get().removedIds.includes(id)) return undefined;
      return get().overrides[id] ?? getBuiltInTemplate(id);
    },

    getTemplates: () => {
      const { overrides, removedIds } = get();
      const removed = new Set(removedIds);
      const catalogueIds = new Set(
        SESSION_TEMPLATES.map((template) => template.id),
      );
      const fromCatalogue = SESSION_TEMPLATES.filter(
        (template) => !removed.has(template.id),
      ).map((template) => overrides[template.id] ?? template);
      const extras = Object.values(overrides).filter(
        (template) =>
          !catalogueIds.has(template.id) && !removed.has(template.id),
      );
      return [...fromCatalogue, ...extras];
    },
  }),
);
