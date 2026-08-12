import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import DeleteAccountModal, {
  DELETE_ACCOUNT_CONFIRM_WORD,
} from "../DeleteAccountModal";
import { ThemeProvider } from "../../context/ThemeContext";

jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name }: { name: string }) =>
      React.createElement(Text, null, name),
  };
});

function renderModal(
  props: Partial<React.ComponentProps<typeof DeleteAccountModal>> = {},
) {
  const onCancel = props.onCancel ?? jest.fn();
  const onConfirm = props.onConfirm ?? jest.fn();
  return {
    onCancel,
    onConfirm,
    ...render(
      <ThemeProvider>
        <DeleteAccountModal
          visible
          onCancel={onCancel}
          onConfirm={onConfirm}
          {...props}
        />
      </ThemeProvider>,
    ),
  };
}

describe("DeleteAccountModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("keeps delete disabled until DELETE is typed", () => {
    const { onConfirm } = renderModal();

    expect(
      screen.getByTestId("delete-account-confirm").props.accessibilityState,
    ).toEqual(expect.objectContaining({ disabled: true }));

    fireEvent.changeText(
      screen.getByTestId("delete-account-confirm-input"),
      "delete",
    );

    const confirm = screen.getByTestId("delete-account-confirm");
    expect(confirm.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: false }),
    );

    fireEvent.press(confirm);
    expect(onConfirm).toHaveBeenCalled();
  });

  it("lists what will be removed", () => {
    renderModal();

    expect(screen.getByText("Your workout history")).toBeTruthy();
    expect(screen.getByText("Your training plans")).toBeTruthy();
    expect(screen.getByText("Your exercise library")).toBeTruthy();
    expect(screen.getByText("All account data")).toBeTruthy();
    expect(
      screen.getByText(`Type ${DELETE_ACCOUNT_CONFIRM_WORD} to confirm`),
    ).toBeTruthy();
  });

  it("cancels without confirming", () => {
    const { onCancel, onConfirm } = renderModal();

    fireEvent.press(screen.getByTestId("delete-account-cancel"));

    expect(onCancel).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
