import { describe, expect, it, jest } from "@jest/globals";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import GetStartedTour from "../GetStartedTour";
import { ThemeProvider } from "../../context/ThemeContext";

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name }: { name: string }) =>
      React.createElement(Text, null, name),
  };
});

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderTour(onFinish = jest.fn()) {
  render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
      <ThemeProvider>
        <GetStartedTour onFinish={onFinish} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  return onFinish;
}

describe("GetStartedTour", () => {
  it("walks through the main screens and can open Plan", () => {
    const onFinish = renderTour();

    expect(screen.getByText("HOW TO GET STARTED")).toBeTruthy();
    expect(screen.getByTestId("get-started-tour-title")).toHaveTextContent(
      "Home is today's workout",
    );

    fireEvent.press(screen.getByTestId("get-started-tour-next"));
    expect(screen.getByTestId("get-started-tour-title")).toHaveTextContent(
      "Plan the week",
    );

    fireEvent.press(screen.getByTestId("get-started-tour-open"));
    expect(onFinish).toHaveBeenCalledWith("/plan");
  });

  it("finishes from skip and from the last step", () => {
    const onFinish = renderTour();

    fireEvent.press(screen.getByTestId("get-started-tour-skip"));
    expect(onFinish).toHaveBeenCalledWith();

    fireEvent.press(screen.getByTestId("get-started-tour-next"));
    fireEvent.press(screen.getByTestId("get-started-tour-next"));
    fireEvent.press(screen.getByTestId("get-started-tour-next"));
    fireEvent.press(screen.getByTestId("get-started-tour-next"));
    expect(screen.getByTestId("get-started-tour-title")).toHaveTextContent(
      "You're ready",
    );
    fireEvent.press(screen.getByTestId("get-started-tour-finish"));
    expect(onFinish).toHaveBeenCalledTimes(2);
  });
});
