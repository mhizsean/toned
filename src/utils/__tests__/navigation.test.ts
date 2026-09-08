import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { router } from "expo-router";
import { goBack, leaveTemplateScreen, sessionsHref } from "../navigation";

jest.mock("expo-router", () => ({
  router: {
    canGoBack: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
  },
}));

describe("goBack", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("pops the stack when there is history", () => {
    (router.canGoBack as jest.Mock).mockReturnValue(true);
    goBack("/settings");
    expect(router.back).toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("replaces to the fallback when there is no history", () => {
    (router.canGoBack as jest.Mock).mockReturnValue(false);
    goBack("/sessions");
    expect(router.back).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith("/sessions");
  });
});

describe("sessionsHref", () => {
  it("keeps the sessions filter when one is provided", () => {
    expect(sessionsHref("cardio")).toEqual({
      pathname: "/sessions",
      params: { tab: "cardio" },
    });
  });

  it("returns the sessions path without a filter", () => {
    expect(sessionsHref()).toBe("/sessions");
  });
});

describe("leaveTemplateScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns to sessions when opened from a sessions tab", () => {
    leaveTemplateScreen("cardio");
    expect(router.replace).toHaveBeenCalledWith({
      pathname: "/sessions",
      params: { tab: "cardio" },
    });
    expect(router.back).not.toHaveBeenCalled();
  });

  it("returns home when there is no sessions tab to restore", () => {
    leaveTemplateScreen();
    expect(router.replace).toHaveBeenCalledWith("/");
    expect(router.back).not.toHaveBeenCalled();
  });
});
