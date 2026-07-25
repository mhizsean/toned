import {
  describe,
  it,
  expect,
  beforeEach,
} from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSessionTemplateStore } from "../sessionTemplateStore";
import { getSessionTemplateById } from "../../data/sessionTemplates";

describe("sessionTemplateStore", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useSessionTemplateStore.setState({
      overrides: {},
      removedIds: [],
      loaded: false,
    });
  });

  it("marks templates as saved when saving", async () => {
    const base = getSessionTemplateById("glutes-legs-full-warmup")!;
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      title: "My Warmup",
    });

    const saved = useSessionTemplateStore
      .getState()
      .getTemplate("glutes-legs-full-warmup");
    expect(saved?.source).toBe("saved");
    expect(saved?.title).toBe("My Warmup");
  });

  it("reverts a saved system template back to the original on remove", async () => {
    const base = getSessionTemplateById("glutes-legs-full-warmup")!;
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      title: "My Warmup",
      exercises: [{ name: "Push-Up", sets: 3, reps: 10 }],
    });

    await useSessionTemplateStore
      .getState()
      .removeTemplate("glutes-legs-full-warmup");

    const restored = useSessionTemplateStore
      .getState()
      .getTemplate("glutes-legs-full-warmup");
    expect(restored?.source).toBe("system");
    expect(restored?.title).toBe(base.title);
    expect(
      useSessionTemplateStore.getState().removedIds,
    ).not.toContain("glutes-legs-full-warmup");
  });

  it("permanently removes built-in saved templates", async () => {
    await useSessionTemplateStore.getState().removeTemplate("leg-day-prep");

    expect(useSessionTemplateStore.getState().removedIds).toEqual([
      "leg-day-prep",
    ]);
    expect(
      useSessionTemplateStore.getState().getTemplate("leg-day-prep"),
    ).toBeUndefined();
    expect(
      useSessionTemplateStore
        .getState()
        .getTemplates()
        .some((template) => template.id === "leg-day-prep"),
    ).toBe(false);

    useSessionTemplateStore.setState({
      overrides: {},
      removedIds: [],
      loaded: false,
    });
    await useSessionTemplateStore.getState().loadOverrides();

    expect(useSessionTemplateStore.getState().removedIds).toEqual([
      "leg-day-prep",
    ]);
  });

  it("restores a permanently removed template when saving again", async () => {
    const base = getSessionTemplateById("hiit-bike")!;
    await useSessionTemplateStore.getState().removeTemplate("hiit-bike");
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      title: "Brought Back",
    });

    expect(useSessionTemplateStore.getState().removedIds).not.toContain(
      "hiit-bike",
    );
    expect(
      useSessionTemplateStore.getState().getTemplate("hiit-bike")?.title,
    ).toBe("Brought Back");
    expect(
      useSessionTemplateStore.getState().getTemplate("hiit-bike")?.source,
    ).toBe("saved");
  });

  it("resets overrides and removed templates", async () => {
    const base = getSessionTemplateById("glutes-legs-full-warmup")!;
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      title: "My Warmup",
    });
    await useSessionTemplateStore.getState().removeTemplate("leg-day-prep");

    await useSessionTemplateStore.getState().resetAllTemplates();

    expect(useSessionTemplateStore.getState().overrides).toEqual({});
    expect(useSessionTemplateStore.getState().removedIds).toEqual([]);
    expect(
      await AsyncStorage.getItem("toned_session_template_overrides"),
    ).toBeNull();
    expect(
      await AsyncStorage.getItem("toned_session_template_removed"),
    ).toBeNull();
    expect(
      useSessionTemplateStore.getState().getTemplate("glutes-legs-full-warmup")
        ?.source,
    ).toBe("system");
  });
});
