import { beforeEach, describe, it, expect, jest } from "@jest/globals";
import React from "react";
import { Alert } from "react-native";
import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import SupportScreen from "../support";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useProfileStore } from "../../store/profileStore";
import { EMPTY_PROFILE } from "../../types/profile";
import type { submitSupport } from "../../api/support";

const mockSubmitSupport = jest.fn<typeof submitSupport>();

jest.mock("../../api/support", () => ({
  submitSupport: (...args: Parameters<typeof submitSupport>) =>
    mockSubmitSupport(...args),
}));

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name }: { name: string }) =>
      React.createElement(Text, null, name),
  };
});

jest.mock("expo-router", () => {
  const React = require("react");
  return {
    useFocusEffect: (callback: () => void) => {
      React.useEffect(() => callback(), [callback]);
    },
    router: {
      back: jest.fn(),
      replace: jest.fn(),
      canGoBack: jest.fn(() => true),
    },
  };
});

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderSupport() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <SupportScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe("SupportScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSubmitSupport.mockResolvedValue({ id: "msg-1" });
    jest.spyOn(Alert, "alert");
    useProfileStore.setState({
      profile: null,
      loaded: true,
      isSignedIn: false,
    });
  });

  it("renders the support header", () => {
    renderSupport();

    expect(screen.getByText("SUPPORT")).toBeTruthy();
    expect(screen.getByText("QUESTIONS, BUGS, FEEDBACK")).toBeTruthy();
  });

  it("prefills username from the profile and locks it without showing email", () => {
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      profile: {
        ...EMPTY_PROFILE,
        username: "seanseun",
        email: "sean@example.com",
      },
    });

    renderSupport();

    const username = screen.getByTestId("support-username");
    expect(username.props.value).toBe("seanseun");
    expect(username.props.editable).toBe(false);
    expect(screen.queryByTestId("support-email")).toBeNull();
    expect(screen.queryByTestId("support-sign-in-hint")).toBeNull();
  });

  it("leaves username editable and asks to sign in when there is no account email", () => {
    renderSupport();

    const username = screen.getByTestId("support-username");
    expect(username.props.value).toBe("");
    expect(username.props.editable).toBe(true);
    expect(screen.getByTestId("support-sign-in-hint")).toBeTruthy();
    expect(screen.queryByTestId("support-email")).toBeNull();
  });

  it("lets the user type a message", () => {
    renderSupport();

    fireEvent.changeText(
      screen.getByTestId("support-message"),
      "The rest timer froze after the third set.",
    );
    expect(screen.getByTestId("support-message").props.value).toBe(
      "The rest timer froze after the third set.",
    );
    expect(screen.getByTestId("support-message-count")).toHaveTextContent(
      "min 8 char",
    );
  });

  it("lets the user pick a support category", () => {
    renderSupport();

    expect(screen.getByText("Select a category")).toBeTruthy();
    fireEvent.press(screen.getByTestId("support-category"));
    fireEvent.press(screen.getByTestId("support-category-feedback"));
    expect(screen.getByText("Feedback")).toBeTruthy();
  });

  it("submits with the account email in the background", async () => {
    useProfileStore.setState({
      isSignedIn: true,
      loaded: true,
      profile: {
        ...EMPTY_PROFILE,
        username: "seanseun",
        email: "sean@example.com",
      },
    });

    renderSupport();

    fireEvent.press(screen.getByTestId("support-category"));
    fireEvent.press(screen.getByTestId("support-category-feedback"));
    fireEvent.changeText(
      screen.getByTestId("support-message"),
      "Love the rest timer, keep it.",
    );
    fireEvent.press(screen.getByTestId("support-submit"));

    await waitFor(() => {
      expect(mockSubmitSupport).toHaveBeenCalledWith({
        username: "seanseun",
        email: "sean@example.com",
        category: "feedback",
        message: "Love the rest timer, keep it.",
      });
    });
    await waitFor(() => {
      expect(screen.getByText("Select a category")).toBeTruthy();
      expect(screen.getByTestId("support-message").props.value).toBe("");
    });
    expect(Alert.alert).toHaveBeenCalledWith(
      "Sent",
      "Thanks — we got your message.",
      expect.any(Array),
    );
    const buttons = (Alert.alert as jest.MockedFunction<typeof Alert.alert>).mock
      .calls[0][2];
    buttons?.[0]?.onPress?.();
    expect(router.replace).toHaveBeenCalledWith("/settings");
  });

  it("goes back when the back button is pressed", () => {
    renderSupport();

    fireEvent.press(screen.getByLabelText("Go back"));

    expect(router.replace).toHaveBeenCalledWith("/settings");
  });
});
