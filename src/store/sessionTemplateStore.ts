import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import {
  SESSION_TEMPLATES,
  SessionTemplate,
  getSessionTemplateById as getBuiltInTemplate,
} from "../data/sessionTemplates";

const OVERRIDES_KEY = "toned_session_template_overrides";
const REMOVED_KEY = "toned_session_template_removed";

type SessionTemplateStore = {
  overrides: Record<string, SessionTemplate>;
  removedIds: string[];
  loaded: boolean;
  loadOverrides: () => Promise<void>;
  saveTemplate: (template: SessionTemplate) => Promise<void>;
  removeTemplate: (id: string) => Promise<void>;
  resetAllTemplates: () => Promise<void>;
  getTemplate: (id: string | undefined) => SessionTemplate | undefined;
  getTemplates: () => SessionTemplate[];
};

function withSavedSource(template: SessionTemplate): SessionTemplate {
  return { ...template, source: "saved" };
}

export const useSessionTemplateStore = create<SessionTemplateStore>(
  (set, get) => ({
    overrides: {},
    removedIds: [],
    loaded: false,

    loadOverrides: async () => {
      try {
        const [overridesData, removedData] = await Promise.all([
          AsyncStorage.getItem(OVERRIDES_KEY),
          AsyncStorage.getItem(REMOVED_KEY),
        ]);
        const overrides = overridesData
          ? (JSON.parse(overridesData) as Record<string, SessionTemplate>)
          : {};
        const removedIds = removedData
          ? (JSON.parse(removedData) as string[])
          : [];
        set({
          overrides: overrides ?? {},
          removedIds: Array.isArray(removedIds) ? removedIds : [],
          loaded: true,
        });
      } catch {
        set({ loaded: true, overrides: {}, removedIds: [] });
      }
    },

    saveTemplate: async (template) => {
      const toSave = withSavedSource(template);
      const removedIds = get().removedIds.filter((id) => id !== toSave.id);
      const overrides = { ...get().overrides, [toSave.id]: toSave };
      set({ overrides, removedIds });
      await Promise.all([
        AsyncStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides)),
        AsyncStorage.setItem(REMOVED_KEY, JSON.stringify(removedIds)),
      ]);
    },

    removeTemplate: async (id) => {
      const builtIn = getBuiltInTemplate(id);
      const { [id]: _removed, ...rest } = get().overrides;

      // System originals stay available — unsave just clears the user copy.
      if (builtIn?.source === "system") {
        set({ overrides: rest });
        await AsyncStorage.setItem(OVERRIDES_KEY, JSON.stringify(rest));
        return;
      }

      const removedIds = Array.from(new Set([...get().removedIds, id]));
      set({ overrides: rest, removedIds });
      await Promise.all([
        AsyncStorage.setItem(OVERRIDES_KEY, JSON.stringify(rest)),
        AsyncStorage.setItem(REMOVED_KEY, JSON.stringify(removedIds)),
      ]);
    },

    resetAllTemplates: async () => {
      set({ overrides: {}, removedIds: [], loaded: true });
      await AsyncStorage.multiRemove([OVERRIDES_KEY, REMOVED_KEY]);
    },

    getTemplate: (id) => {
      if (!id) return undefined;
      if (get().removedIds.includes(id)) return undefined;
      return get().overrides[id] ?? getBuiltInTemplate(id);
    },

    getTemplates: () => {
      const { overrides, removedIds } = get();
      const removed = new Set(removedIds);
      return SESSION_TEMPLATES.filter(
        (template) => !removed.has(template.id),
      ).map((template) => overrides[template.id] ?? template);
    },
  }),
);
