import { describe, it, expect, jest } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import AuthTextField from "../AuthTextField";
import { ThemeProvider } from "../../../context/ThemeContext";
import { SafeAreaProvider } from "react-native-safe-area-context";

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

function renderField(
  props: Partial<React.ComponentProps<typeof AuthTextField>> = {},
) {
  const onChangeText = props.onChangeText ?? jest.fn();
  return {
    onChangeText,
    ...render(
      <SafeAreaProvider initialMetrics={TEST_SAFE_AREA}>
        <ThemeProvider>
          <AuthTextField
            label="PASSWORD"
            value={props.value ?? ""}
            onChangeText={onChangeText}
            placeholder="At least 8 characters"
            testID="password"
            {...props}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    ),
  };
}

describe("AuthTextField", () => {
  it("renders the label and placeholder", () => {
    renderField();

    expect(screen.getByText("PASSWORD")).toBeTruthy();
    expect(screen.getByPlaceholderText("At least 8 characters")).toBeTruthy();
  });

  it("calls onChangeText when the value changes", () => {
    const { onChangeText } = renderField();

    fireEvent.changeText(screen.getByTestId("password-input"), "secret123");

    expect(onChangeText).toHaveBeenCalledWith("secret123");
  });

  it("toggles password visibility", () => {
    renderField({ secureTextEntry: true });

    const input = screen.getByTestId("password-input");
    expect(input.props.secureTextEntry).toBe(true);

    fireEvent.press(screen.getByLabelText("Show password"));
    expect(screen.getByTestId("password-input").props.secureTextEntry).toBe(
      false,
    );

    fireEvent.press(screen.getByLabelText("Hide password"));
    expect(screen.getByTestId("password-input").props.secureTextEntry).toBe(
      true,
    );
  });

  it("shows an error message", () => {
    renderField({ error: "Passwords do not match" });

    expect(screen.getByText("Passwords do not match")).toBeTruthy();
  });

  it("marks a field as optional", () => {
    renderField({ optional: true, label: "HOW OLD ARE YOU?" });

    expect(screen.getByText("Optional")).toBeTruthy();
  });
});
