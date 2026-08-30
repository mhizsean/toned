import {
  describe,
  it,
  expect,
  beforeEach,
  jest,
} from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams } from "expo-router";
import SessionsScreen from "../sessions";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useSessionTemplateStore } from "../../store/sessionTemplateStore";
import { useProfileStore } from "../../store/profileStore";
import { lightColors } from "../../constants/theme";
import {
  TEST_SESSION_TEMPLATES,
  getTestTemplate,
} from "../../test-utils/sessionTemplateFixtures";
import { sortSessionTemplates } from "../../data/sessionTemplates";

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name }: { name: string }) =>
      React.createElement(Text, null, name),
  };
});

jest.mock("expo-router", () => ({
  useLocalSearchParams: jest.fn(),
  router: {
    push: jest.fn(),
  },
}));

const mockUseLocalSearchParams = useLocalSearchParams as jest.MockedFunction<
  typeof useLocalSearchParams
>;
const { router } = jest.requireMock("expo-router") as {
  router: { push: jest.Mock };
};

function renderSessions() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <SessionsScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("SessionsScreen", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    mockUseLocalSearchParams.mockReturnValue({});
    useProfileStore.setState({ isSignedIn: false, profile: null });
    useSessionTemplateStore.setState({
      catalogue: TEST_SESSION_TEMPLATES,
      overrides: {},
      cloudIds: {},
      loaded: true,
    });
  });

  it("lists all templates by default", () => {
    renderSessions();

    expect(screen.getByText("SESSIONS")).toBeTruthy();
    expect(screen.getByText("Core & Posture Activation")).toBeTruthy();
    expect(screen.getByText("20-min Steady State Treadmill")).toBeTruthy();
    expect(screen.getByText("Lower Body Cooldown")).toBeTruthy();
    expect(screen.getByText("20-min Stairmaster")).toBeTruthy();
    expect(screen.queryByText("Glute Strength")).toBeNull();
    expect(screen.queryByText("20-min Easy Elliptical")).toBeNull();
    expect(
      screen.queryByTestId("session-saved-mark-glutes-legs-warmup"),
    ).toBeNull();
    expect(
      screen.getByTestId("session-icon-core-activation").props.style,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: expect.any(String) }),
      ]),
    );
  });

  it("lands on the pre-workout filter from quick start params", () => {
    mockUseLocalSearchParams.mockReturnValue({ tab: "pre-workout" });
    renderSessions();

    expect(screen.getByText("Glutes & Legs – Full Warmup")).toBeTruthy();
    expect(screen.getByText("Upper Body – Full Warmup")).toBeTruthy();
    expect(screen.getByText("Core & Posture Activation")).toBeTruthy();
    expect(screen.queryByText("20-min Steady State Treadmill")).toBeNull();
    expect(screen.queryByText("Lower Body Cooldown")).toBeNull();
  });

  it("filters to saved templates and hides redundant saved marks", () => {
    const base = getTestTemplate("hiit-bike")!;
    useSessionTemplateStore.setState({
      overrides: {
        "hiit-bike": { ...base, source: "saved" },
      },
    });
    renderSessions();
    fireEvent.press(screen.getByTestId("sessions-filter-saved"));

    expect(screen.getByText("10-min HIIT Bike")).toBeTruthy();
    expect(screen.queryByText("Core & Posture Activation")).toBeNull();
    expect(screen.queryByTestId("session-saved-mark-hiit-bike")).toBeNull();
  });

  it("shows the saved empty card and browses all templates", () => {
    renderSessions();
    fireEvent.press(screen.getByTestId("sessions-filter-saved"));

    expect(screen.getByTestId("sessions-saved-empty")).toBeTruthy();
    expect(screen.getByText("NO TEMPLATES FOUND")).toBeTruthy();
    expect(
      screen.getByText(
        "You haven't saved any templates yet. Save one from a workout you like, or browse system templates to get started.",
      ),
    ).toBeTruthy();

    fireEvent.press(screen.getByTestId("sessions-browse-all"));

    expect(screen.getByText("Core & Posture Activation")).toBeTruthy();
    expect(screen.queryByTestId("sessions-saved-empty")).toBeNull();
  });

  it("uses light surface colors on the saved empty card", async () => {
    await AsyncStorage.setItem("toned_theme", "light");
    renderSessions();
    fireEvent.press(screen.getByTestId("sessions-filter-saved"));

    await waitFor(() => {
      expect(screen.getByTestId("sessions-saved-empty")).toHaveStyle({
        backgroundColor: lightColors.surface,
      });
    });
    expect(screen.getByText("NO TEMPLATES FOUND")).toHaveStyle({
      color: lightColors.text,
    });
    expect(
      screen.getByText(
        "You haven't saved any templates yet. Save one from a workout you like, or browse system templates to get started.",
      ),
    ).toHaveStyle({
      color: lightColors.subtext,
    });
  });

  it("opens a template detail from the list", () => {
    renderSessions();
    fireEvent.press(
      screen.getByTestId("session-template-glutes-legs-warmup"),
    );

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/session-template",
      params: { id: "glutes-legs-warmup", fromTab: "all" },
    });
  });

  it("cycles sort modes from the sort button", () => {
    renderSessions();

    const firstId = (sort: Parameters<typeof sortSessionTemplates>[1]) =>
      `session-template-${sortSessionTemplates(TEST_SESSION_TEMPLATES, sort)[0]?.id}`;

    fireEvent.press(screen.getByTestId("sessions-sort"));
    expect(screen.getAllByTestId(/session-template-/)[0]).toHaveProp(
      "testID",
      firstId("duration-asc"),
    );

    fireEvent.press(screen.getByTestId("sessions-sort"));
    expect(screen.getAllByTestId(/session-template-/)[0]).toHaveProp(
      "testID",
      firstId("duration-desc"),
    );

    fireEvent.press(screen.getByTestId("sessions-sort"));
    expect(screen.getAllByTestId(/session-template-/)[0]).toHaveProp(
      "testID",
      firstId("title-asc"),
    );

    fireEvent.press(screen.getByTestId("sessions-sort"));
    expect(screen.getAllByTestId(/session-template-/)[0]).toHaveProp(
      "testID",
      firstId("title-desc"),
    );

    fireEvent.press(screen.getByTestId("sessions-sort"));
    expect(screen.getAllByTestId(/session-template-/)[0]).toHaveProp(
      "testID",
      firstId("default"),
    );
  });
});
