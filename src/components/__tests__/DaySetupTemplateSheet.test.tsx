import { describe, expect, it, jest, afterEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react-native";
import DaySetupTemplateSheet from "../DaySetupTemplateSheet";
import { ThemeProvider } from "../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useSessionTemplateStore } from "../../store/sessionTemplateStore";

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name }: { name: string }) =>
      React.createElement(Text, null, `icon:${name}`),
  };
});

function renderSheet(
  props: Partial<React.ComponentProps<typeof DaySetupTemplateSheet>> = {},
) {
  const onClose = props.onClose ?? jest.fn();
  const onSelectTemplate = props.onSelectTemplate ?? jest.fn();
  return {
    onClose,
    onSelectTemplate,
    ...render(
      <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
        <ThemeProvider>
          <DaySetupTemplateSheet
            visible
            dayFocuses={["Upper Body"]}
            onClose={onClose}
            onSelectTemplate={onSelectTemplate}
            {...props}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    ),
  };
}

describe("DaySetupTemplateSheet", () => {
  afterEach(() => {
    cleanup();
    useSessionTemplateStore.setState({
      overrides: {},
      removedIds: [],
      loaded: true,
    });
  });
  it("groups matching templates and reports a selection", () => {
    useSessionTemplateStore.setState({
      overrides: {},
      removedIds: [],
      loaded: true,
    });
    const { onSelectTemplate, onClose } = renderSheet();

    expect(screen.getByText("FROM TEMPLATE")).toBeTruthy();
    expect(screen.getByText("MATCHES YOUR FOCUS")).toBeTruthy();
    fireEvent.press(
      screen.getByTestId("day-setup-template-upper-body-mobility"),
    );

    expect(onSelectTemplate).toHaveBeenCalledWith(
      expect.objectContaining({ id: "upper-body-mobility" }),
    );
    expect(onClose).toHaveBeenCalled();
  });

  it("shows an empty state when every template has been removed", () => {
    useSessionTemplateStore.setState({
      overrides: {},
      removedIds: [
        "glutes-legs-full-warmup",
        "full-body-activation",
        "leg-day-prep",
        "upper-body-mobility",
        "steady-state-treadmill",
        "hiit-bike",
        "lower-body-cooldown",
        "full-body-recovery",
      ],
      loaded: true,
    });

    renderSheet();

    expect(screen.getByTestId("day-setup-template-empty")).toBeTruthy();
  });
});
