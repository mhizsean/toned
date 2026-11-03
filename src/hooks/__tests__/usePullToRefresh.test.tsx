import { describe, expect, it, jest } from "@jest/globals";
import React from "react";
import { act, renderHook } from "@testing-library/react-native";
import { ThemeProvider } from "../../context/ThemeContext";
import { usePullToRefresh } from "../usePullToRefresh";

function wrapper({ children }: { children: React.ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>;
}

describe("usePullToRefresh", () => {
  it("runs onRefresh and ends not refreshing", async () => {
    const onRefresh = jest.fn(async () => undefined);

    const { result } = renderHook(() => usePullToRefresh(onRefresh), {
      wrapper,
    });

    await act(async () => {
      await result.current.onRefresh();
    });

    expect(onRefresh).toHaveBeenCalled();
    expect(result.current.refreshing).toBe(false);
    expect(result.current.refreshControl).toBeTruthy();
  });
});
