import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import {
  SESSION_TEMPLATES,
  SessionTemplate,
  getSessionTemplateById as getBuiltInTemplate,
} from "../data/sessionTemplates";

const OVERRIDES_KEY = "toned_session_template_overrides";

type SessionTemplateStore = {
  overrides: Record<string, SessionTemplate>;
  loaded: boolean;
  loadOverrides: () => Promise<void>;
  saveTemplate: (template: SessionTemplate) => Promise<void>;
  getTemplate: (id: string | undefined) => SessionTemplate | undefined;
  getTemplates: () => SessionTemplate[];
};

export const useSessionTemplateStore = create<SessionTemplateStore>(
  (set, get) => ({
    overrides: {},
    loaded: false,

    loadOverrides: async () => {
      try {
        const data = await AsyncStorage.getItem(OVERRIDES_KEY);
        if (!data) {
          set({ loaded: true, overrides: {} });
          return;
        }
        const parsed = JSON.parse(data) as Record<string, SessionTemplate>;
        set({ overrides: parsed ?? {}, loaded: true });
      } catch {
        set({ loaded: true, overrides: {} });
      }
    },

    saveTemplate: async (template) => {
      const overrides = { ...get().overrides, [template.id]: template };
      set({ overrides });
      await AsyncStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides));
    },

    getTemplate: (id) => {
      if (!id) return undefined;
      return get().overrides[id] ?? getBuiltInTemplate(id);
    },

    getTemplates: () => {
      const { overrides } = get();
      return SESSION_TEMPLATES.map(
        (template) => overrides[template.id] ?? template,
      );
    },
  }),
);
