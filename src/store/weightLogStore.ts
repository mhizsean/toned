import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { UserProfile } from "../types/profile";
import { toLocalDayKey } from "../utils/homeWeek";
import {
  maybeSeedWeighIn,
  parseWeighIns,
  upsertWeighInList,
  WEIGHT_LOG_KEY,
  WeighIn,
} from "../utils/weightLog";

type WeightLogStore = {
  entries: WeighIn[];
  loaded: boolean;
  loadWeightLog: () => Promise<void>;
  seedFromProfile: (profile: UserProfile | null) => Promise<void>;
  upsertWeighIn: (date: string, weightKg: number) => Promise<void>;
  resetWeightLog: () => Promise<void>;
};

async function persist(entries: WeighIn[]) {
  await AsyncStorage.setItem(WEIGHT_LOG_KEY, JSON.stringify(entries));
}

export const useWeightLogStore = create<WeightLogStore>((set, get) => ({
  entries: [],
  loaded: false,

  loadWeightLog: async () => {
    try {
      const raw = await AsyncStorage.getItem(WEIGHT_LOG_KEY);
      const entries = raw ? parseWeighIns(JSON.parse(raw)) : [];
      set({ entries, loaded: true });
    } catch {
      set({ entries: [], loaded: true });
    }
  },

  seedFromProfile: async (profile) => {
    const { entries, loaded } = get();
    if (!loaded || !profile) return;
    const seed = maybeSeedWeighIn(
      entries,
      profile.weight,
      profile.weightUnit,
      toLocalDayKey(new Date()),
    );
    if (!seed) return;
    const next = [seed];
    set({ entries: next });
    try {
      await persist(next);
    } catch {
      // keep in-memory seed
    }
  },

  upsertWeighIn: async (date, weightKg) => {
    const next = upsertWeighInList(get().entries, date, weightKg);
    set({ entries: next });
    try {
      await persist(next);
    } catch (e) {
      console.error("Failed to persist weigh-ins", e);
    }
  },

  resetWeightLog: async () => {
    set({ entries: [], loaded: true });
    try {
      await AsyncStorage.removeItem(WEIGHT_LOG_KEY);
    } catch (e) {
      console.error("Failed to reset weigh-ins", e);
      throw e;
    }
  },
}));
