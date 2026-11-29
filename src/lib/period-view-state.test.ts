import { describe, expect, test } from "bun:test";

import { periodErrorBlocksRoute, periodViewState } from "./period-view-state";

describe("period view recovery", () => {
  test("a failed initial request is not an empty workspace", () => {
    expect(periodViewState({ hasSelected: false, isLoading: false, hasError: true })).toBe("error");
  });
  test("a successful request with no period is empty", () => {
    expect(periodViewState({ hasSelected: false, isLoading: false, hasError: false })).toBe("empty");
  });
  test("an initial pending request stays loading", () => {
    expect(periodViewState({ hasSelected: false, isLoading: true, hasError: false })).toBe("loading");
  });
  test("a failed background refresh preserves the last loaded period", () => {
    expect(periodViewState({ hasSelected: true, isLoading: false, hasError: true })).toBe("ready");
  });
  test("period errors preserve upload and settings recovery paths", () => {
    expect(periodErrorBlocksRoute("/import")).toBe(false);
    expect(periodErrorBlocksRoute("/team")).toBe(false);
    expect(periodErrorBlocksRoute("/integrations")).toBe(false);
    expect(periodErrorBlocksRoute("/security")).toBe(false);
  });
  test("invoice and fee map screens show period-request recovery", () => {
    expect(periodErrorBlocksRoute("/invoice-check")).toBe(true);
    expect(periodErrorBlocksRoute("/charges")).toBe(true);
  });
});