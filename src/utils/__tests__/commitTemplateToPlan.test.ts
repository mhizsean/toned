import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { addTemplateToPlan } from "../../api/templates";
import { GLUTES_LEGS_WARMUP } from "../../test-utils/sessionTemplateFixtures";
import { useProfileStore } from "../../store/profileStore";
import { useSessionTemplateStore } from "../../store/sessionTemplateStore";
import { useWorkoutStore } from "../../store/workoutStore";
import { commitTemplateToPlan } from "../commitTemplateToPlan";

jest.mock("../../api/templates", () => {
  const actual = jest.requireActual("../../api/templates") as object;
  return {
    ...actual,
    addTemplateToPlan: jest.fn(),
  };
});

describe("commitTemplateToPlan", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useProfileStore.setState({ isSignedIn: false, profile: null, loaded: true });
    useSessionTemplateStore.setState({ cloudIds: {} });
    useWorkoutStore.setState({ weeklySchedule: {}, libraryExercises: [] });
  });

  it("writes the day locally when signed out", async () => {
    const message = await commitTemplateToPlan({
      template: GLUTES_LEGS_WARMUP,
      day: "Mon",
      mode: "replace",
      dayType: "gym",
    });

    expect(message).toBe("Added to Mon (replace)");
    expect(addTemplateToPlan).not.toHaveBeenCalled();
    expect(
      useWorkoutStore.getState().weeklySchedule.Mon?.exercises.map((ex) => ex.name),
    ).toEqual([
      "Glute Bridge (Bodyweight)",
      "Banded Lateral Walk",
      "Bodyweight Squat",
      "Leg Swings",
      "Hip Flexor Stretch",
    ]);
  });

  it("posts to the server and applies the returned schedule when signed in", async () => {
    useProfileStore.setState({ isSignedIn: true });
    useSessionTemplateStore.setState({
      cloudIds: { "glutes-legs-warmup": "cloud-copy-1" },
    });
    jest.mocked(addTemplateToPlan).mockResolvedValue({
      schedule: {
        schedule: {
          Fri: {
            type: "home",
            focuses: ["Glutes & Legs"],
            exercises: [{ id: null, name: "Bodyweight Squat" }],
          },
        },
        updated_at: "2026-09-08T00:00:00Z",
      },
      message: "Added to Fri (merge)",
    });

    const message = await commitTemplateToPlan({
      template: GLUTES_LEGS_WARMUP,
      day: "Fri",
      mode: "merge",
      dayType: "home",
    });

    expect(addTemplateToPlan).toHaveBeenCalledWith("cloud-copy-1", {
      day: "Fri",
      mode: "merge",
      day_type: "home",
    });
    expect(message).toBe("Added to Fri (merge)");
    expect(useWorkoutStore.getState().weeklySchedule.Fri?.type).toBe("home");
    expect(
      useWorkoutStore.getState().weeklySchedule.Fri?.exercises[0]?.name,
    ).toBe("Bodyweight Squat");
  });
});
