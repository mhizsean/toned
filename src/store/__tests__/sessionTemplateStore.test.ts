import {
  describe,
  it,
  expect,
  beforeEach,
  jest,
} from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSessionTemplateStore } from "../sessionTemplateStore";
import {
  TEST_SESSION_TEMPLATES,
  getTestTemplate,
} from "../../test-utils/sessionTemplateFixtures";
import { useProfileStore } from "../profileStore";
import * as templatesApi from "../../api/templates";
import type { ApiSessionTemplate } from "../../api/types/templates";

function apiTemplate(
  overrides: Partial<ApiSessionTemplate> &
    Pick<ApiSessionTemplate, "id" | "title" | "source">,
): ApiSessionTemplate {
  return {
    emoji: "🍑",
    description: "From the database",
    focus: "Glutes & Legs",
    category: "pre-workout",
    duration_min: 12,
    sort_order: 10,
    exercises: [{ name: "Glute Bridge", sets: 3, reps: 10 }],
    user_id: overrides.source === "user" ? "user-1" : null,
    origin_id: overrides.source === "user" ? "glutes-legs-warmup" : null,
    created_at: "2026-08-27T00:00:00.000Z",
    updated_at: "2026-08-27T00:00:00.000Z",
    ...overrides,
  };
}

function mockCloudWriteApis() {
  jest.spyOn(templatesApi, "saveTemplateCopy").mockResolvedValue(
    apiTemplate({
      id: "cloud-copy-1",
      title: "My Warmup",
      source: "user",
      origin_id: "glutes-legs-warmup",
    }),
  );
  jest.spyOn(templatesApi, "updateTemplate").mockImplementation(
    async (id, body) =>
      apiTemplate({
        id,
        title: body.title ?? "Updated",
        source: "user",
        origin_id: "glutes-legs-warmup",
      }),
  );
  jest.spyOn(templatesApi, "createTemplate").mockResolvedValue(
    apiTemplate({
      id: "cloud-custom-1",
      title: "My Custom Block",
      source: "user",
      origin_id: null,
    }),
  );
  jest.spyOn(templatesApi, "deleteTemplate").mockResolvedValue(undefined);
}

describe("sessionTemplateStore", () => {
  beforeEach(async () => {
    jest.restoreAllMocks();
    await AsyncStorage.clear();
    useProfileStore.setState({ isSignedIn: false, profile: null });
    useSessionTemplateStore.setState({
      catalogue: TEST_SESSION_TEMPLATES,
      overrides: {},
      cloudIds: {},
      loaded: false,
    });
  });

  it("does not save templates locally when signed out", async () => {
    const base = getTestTemplate("glutes-legs-warmup")!;
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      title: "My Warmup",
    });

    expect(
      useSessionTemplateStore.getState().getTemplate("glutes-legs-warmup")
        ?.source,
    ).toBe("system");
    expect(useSessionTemplateStore.getState().overrides).toEqual({});
  });

  it("marks templates as saved when a signed-in user saves", async () => {
    useProfileStore.setState({ isSignedIn: true, profile: null });
    mockCloudWriteApis();
    const base = getTestTemplate("glutes-legs-warmup")!;
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      title: "My Warmup",
    });

    const saved = useSessionTemplateStore
      .getState()
      .getTemplate("glutes-legs-warmup");
    expect(saved?.source).toBe("saved");
    expect(saved?.title).toBe("My Warmup");
    expect(templatesApi.saveTemplateCopy).toHaveBeenCalledWith(
      "glutes-legs-warmup",
    );
  });

  it("reverts a saved system template back to the original on remove", async () => {
    useProfileStore.setState({ isSignedIn: true, profile: null });
    mockCloudWriteApis();
    const base = getTestTemplate("glutes-legs-warmup")!;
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
  });

  it("permanently removes custom saved templates", async () => {
    useProfileStore.setState({ isSignedIn: true, profile: null });
    mockCloudWriteApis();
    const base = getTestTemplate("glutes-legs-warmup")!;
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      id: "my-custom-block",
      title: "My Custom Block",
    });

    await useSessionTemplateStore.getState().removeTemplate("my-custom-block");

    expect(
      useSessionTemplateStore.getState().getTemplate("my-custom-block"),
    ).toBeUndefined();
    expect(
      useSessionTemplateStore
        .getState()
        .getTemplates()
        .some((template) => template.id === "my-custom-block"),
    ).toBe(false);
  });

  it("restores a custom template when saving again", async () => {
    useProfileStore.setState({ isSignedIn: true, profile: null });
    mockCloudWriteApis();
    const base = getTestTemplate("hiit-bike")!;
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

    expect(
      useSessionTemplateStore.getState().getTemplate("my-hiit")?.title,
    ).toBe("Brought Back");
    expect(
      useSessionTemplateStore.getState().getTemplate("my-hiit")?.source,
    ).toBe("saved");
  });

  it("resets in-memory template state", async () => {
    useProfileStore.setState({ isSignedIn: true, profile: null });
    mockCloudWriteApis();
    const base = getTestTemplate("glutes-legs-warmup")!;
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      title: "My Warmup",
    });
    await useSessionTemplateStore.getState().saveTemplate({
      ...base,
      id: "my-custom-block",
      title: "Custom",
    });

    await useSessionTemplateStore.getState().resetAllTemplates();

    expect(useSessionTemplateStore.getState().overrides).toEqual({});
    expect(useSessionTemplateStore.getState().cloudIds).toEqual({});
    expect(useSessionTemplateStore.getState().catalogue).toEqual([]);
    expect(
      await AsyncStorage.getItem("toned_session_template_overrides"),
    ).toBeNull();
    expect(
      useSessionTemplateStore.getState().getTemplate("glutes-legs-warmup"),
    ).toBeUndefined();
  });

  it("includes custom saved templates in the list", async () => {
    useProfileStore.setState({ isSignedIn: true, profile: null });
    mockCloudWriteApis();
    const base = getTestTemplate("glutes-legs-warmup")!;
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

  it("loads the catalogue from the API for guests", async () => {
    jest.spyOn(templatesApi, "listTemplates").mockResolvedValue({
      items: [
        apiTemplate({
          id: "glutes-legs-warmup",
          title: "DB Warmup",
          source: "system",
        }),
      ],
      total: 1,
    });

    await useSessionTemplateStore.getState().loadTemplates();

    expect(templatesApi.listTemplates).toHaveBeenCalledWith({ auth: false });
    expect(useSessionTemplateStore.getState().catalogue).toHaveLength(1);
    expect(
      useSessionTemplateStore.getState().getTemplate("glutes-legs-warmup")
        ?.title,
    ).toBe("DB Warmup");
    expect(
      useSessionTemplateStore.getState().getTemplate("glutes-legs-warmup")
        ?.source,
    ).toBe("system");
  });

  it("applies signed-in cloud copies onto the matching system template", async () => {
    useProfileStore.setState({ isSignedIn: true, profile: null });
    jest.spyOn(templatesApi, "listTemplates").mockResolvedValue({
      items: [
        apiTemplate({
          id: "glutes-legs-warmup",
          title: "Glutes & Legs – Full Warmup",
          source: "system",
        }),
        apiTemplate({
          id: "saved-user-1-glutes-legs-warmup",
          title: "My Cloud Warmup",
          source: "user",
          origin_id: "glutes-legs-warmup",
        }),
      ],
      total: 2,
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
    expect(templatesApi.listTemplates).toHaveBeenCalledWith({ auth: true });
  });
});
