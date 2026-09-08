import { describe, expect, it, jest } from "@jest/globals";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AddTemplateToPlanModal from "../AddTemplateToPlanModal";
import { ThemeProvider } from "../../context/ThemeContext";
import { GLUTES_LEGS_WARMUP } from "../../test-utils/sessionTemplateFixtures";

const TEST_SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

describe("AddTemplateToPlanModal", () => {
  it("hides merge/replace until the selected day already has a plan", () => {
    const onConfirm = jest.fn();
    render(
      <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
        <ThemeProvider>
          <AddTemplateToPlanModal
            visible
            template={GLUTES_LEGS_WARMUP}
            weeklySchedule={{
              Mon: {
                type: "gym",
                focuses: ["Upper Body"],
                exercises: [{ name: "Push-Up" }],
              },
            }}
            onCancel={jest.fn()}
            onConfirm={onConfirm}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    );

    fireEvent.press(screen.getByTestId("add-to-plan-day-Tue"));
    expect(screen.queryByTestId("add-to-plan-mode-merge")).toBeNull();

    fireEvent.press(screen.getByTestId("add-to-plan-day-Mon"));
    expect(screen.getByTestId("add-to-plan-mode-merge")).toBeTruthy();
    fireEvent.press(screen.getByTestId("add-to-plan-mode-replace"));
    fireEvent.press(screen.getByTestId("add-to-plan-confirm"));

    expect(onConfirm).toHaveBeenCalledWith({
      day: "Mon",
      mode: "replace",
      dayType: "gym",
    });
  });
});
