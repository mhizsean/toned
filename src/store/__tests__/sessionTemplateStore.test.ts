import {
  describe,
  it,
  expect,
  beforeEach,
  jest,
} from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSessionTemplateStore } from "../sessionTemplateStore";
import { getSessionTemplateById } from "../../data/sessionTemplates";
import { useProfileStore } from "../profileStore";
import * as templatesApi from "../../api/templates";

describe("sessionTemplateStore", () => {
  beforeEach(async () => {
    jest.restoreAllMocks();
    await AsyncStorage.clear();
    useProfileStore.setState({ isSignedIn: false, profile: null });
    useSessionTemplateStore.setState({
      overrides: {},
      removedIds: [],
      cloudIds: {},
      loaded: false,
    });
  });

  it("marks templates as saved when saving", async () => {
    const base = getSessionTemplateById("glutes-legs-warmup")!;
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      title: "My Warmup",
    });

    const saved = useSessionTemplateStore
      .getState()
      .getTemplate("glutes-legs-warmup");
    expect(saved?.source).toBe("saved");
    expect(saved?.title).toBe("My Warmup");
  });

  it("reverts a saved system template back to the original on remove", async () => {
    const base = getSessionTemplateById("glutes-legs-warmup")!;
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      title: "My Warmup",
      exercises: [{ name: "Push-Up", sets: 3, reps: 10 }],
    });

    await useSessionTemplateStore
      .getState()
      .removeTemplate("glutes-legs-warmup");

    const restored = useSessionTemplateStore
      .getState()
      .getTemplate("glutes-legs-warmup");
    expect(restored?.source).toBe("system");
    expect(restored?.title).toBe(base.title);
    expect(
      useSessionTemplateStore.getState().removedIds,
    ).not.toContain("glutes-legs-warmup");
  });

  it("permanently removes custom saved templates", async () => {
    const base = getSessionTemplateById("glutes-legs-warmup")!;
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      id: "my-custom-block",
      title: "My Custom Block",
    });

    await useSessionTemplateStore.getState().removeTemplate("my-custom-block");

    expect(useSessionTemplateStore.getState().removedIds).toEqual([
      "my-custom-block",
    ]);
    expect(
      useSessionTemplateStore.getState().getTemplate("my-custom-block"),
    ).toBeUndefined();
    expect(
      useSessionTemplateStore
        .getState()
        .getTemplates()
        .some((template) => template.id === "my-custom-block"),
    ).toBe(false);

    useSessionTemplateStore.setState({
      overrides: {},
      removedIds: [],
      cloudIds: {},
      loaded: false,
    });
    await useSessionTemplateStore.getState().loadOverrides();

    expect(useSessionTemplateStore.getState().removedIds).toEqual([
      "my-custom-block",
    ]);
  });

  it("restores a permanently removed custom template when saving again", async () => {
    const base = getSessionTemplateById("hiit-bike")!;
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      id: "my-hiit",
      title: "My HIIT",
    });
    await useSessionTemplateStore.getState().removeTemplate("my-hiit");
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      id: "my-hiit",
      title: "Brought Back",
    });

    expect(useSessionTemplateStore.getState().removedIds).not.toContain(
      "my-hiit",
    );
    expect(
      useSessionTemplateStore.getState().getTemplate("my-hiit")?.title,
    ).toBe("Brought Back");
    expect(
      useSessionTemplateStore.getState().getTemplate("my-hiit")?.source,
    ).toBe("saved");
  });

  it("resets overrides and removed templates", async () => {
    const base = getSessionTemplateById("glutes-legs-warmup")!;
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      title: "My Warmup",
    });
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      id: "my-custom-block",
      title: "Custom",
    });
    await useSessionTemplateStore.getState().removeTemplate("my-custom-block");

    await useSessionTemplateStore.getState().resetAllTemplates();

    expect(useSessionTemplateStore.getState().overrides).toEqual({});
    expect(useSessionTemplateStore.getState().removedIds).toEqual([]);
    expect(useSessionTemplateStore.getState().cloudIds).toEqual({});
    expect(
      await AsyncStorage.getItem("toned_session_template_overrides"),
    ).toBeNull();
    expect(
      await AsyncStorage.getItem("toned_session_template_removed"),
    ).toBeNull();
    expect(
      useSessionTemplateStore.getState().getTemplate("glutes-legs-warmup")
        ?.source,
    ).toBe("system");
  });

  it("includes custom saved templates in the list", async () => {
    const base = getSessionTemplateById("glutes-legs-warmup")!;
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      id: "my-custom-block",
      title: "My Custom Block",
    });

    expect(
      useSessionTemplateStore
        .getState()
        .getTemplates()
        .some((template) => template.id === "my-custom-block"),
    ).toBe(true);
  });

  it("applies signed-in cloud copies onto the matching system template", async () => {
    useProfileStore.setState({ isSignedIn: true, profile: null });
    jest
      .spyOn(templatesApi, "listTemplates")
      .mockResolvedValue({
        items: [
          {
            id: "saved-user-1-glutes-legs-warmup",
            title: "My Cloud Warmup",
            emoji: "🍑",
            description: "Saved in the cloud",
            focus: "Glutes & Legs",
            category: "pre-workout",
            source: "user",
            duration_min: 12,
            sort_order: 10,
            exercises: [{ name: "Glute Bridge", sets: 3, reps: 10 }],
            user_id: "user-1",
            origin_id: "glutes-legs-warmup",
            created_at: "2026-08-27T00:00:00.000Z",
            updated_at: "2026-08-27T00:00:00.000Z",
          },
        ],
        total: 1,
      });

    await useSessionTemplateStore.getState().pullCloudTemplates();

    const saved = useSessionTemplateStore
      .getState()
      .getTemplate("glutes-legs-warmup");
    expect(saved?.source).toBe("saved");
    expect(saved?.title).toBe("My Cloud Warmup");
    expect(
      useSessionTemplateStore.getState().cloudIds["glutes-legs-warmup"],
    ).toBe("saved-user-1-glutes-legs-warmup");
  });
});
