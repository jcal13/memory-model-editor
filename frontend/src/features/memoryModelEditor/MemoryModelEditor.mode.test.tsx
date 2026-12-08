import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import MemoryModelEditor from "./MemoryModelEditor";

jest.mock("../canvas/Canvas", () => ({
  __esModule: true,
  default: ({ sandbox, elements }: any) => <div data-testid="canvas" data-test-mode={sandbox} data-count={elements.length}>Canvas</div>,
}));

jest.mock("../palette/Palette", () => ({
  __esModule: true,
  default: () => <div data-testid="palette">Palette</div>,
}));



jest.mock("../informationTabs/InformationTabs", () => ({
  __esModule: true,
  default: () => <div data-testid="information-tabs">Information</div>,
}));

jest.mock("./components/PanelToggleButtons", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("./hooks/useResponsivePanels", () => ({
  useResponsivePanels: () => undefined,
}));

jest.mock("./hooks/useCanvasSubmission", () => ({
  useCanvasSubmission: () => ({
    handleCanvasSubmit: jest.fn(),
    handleCanvasSubmitAtLine: jest.fn(),
  }),
}));

jest.mock("./hooks/useLocalStorage", () => ({
  useCanvasLocalStorage: () => undefined,
  useUILocalStorage: () => undefined,
}));

jest.mock("./hooks/useUndoHistory", () => ({
  useUndoHistory: () => ({
    canUndo: false,
    canRedo: false,
    undo: jest.fn(),
    redo: jest.fn(),
    recordState: jest.fn(),
    clearHistory: jest.fn(),
  }),
}));

class ResizeObserverMock {
  observe() {}
  disconnect() {}
  unobserve() {}
}


jest.mock("../tutorial/Tutorial", () => ({ __esModule: true, default: () => null }));
beforeAll(() => { global.ResizeObserver = ResizeObserverMock as any; });
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); window.history.replaceState(null, "", "/"); });
afterEach(() => { window.history.replaceState(null, "", "/"); });

const mode = (name: string) => screen.getByRole("button", { name: `${name} Mode` });
test.each([true, false])("switches explicitly from practice=%s only after confirmation", practice => {
  render(<MemoryModelEditor sandbox={practice} />);
  const current = practice ? "Practice" : "Test";
  const target = practice ? "Test" : "Practice";
  expect(mode(current)).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(mode(current));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  fireEvent.click(mode(target));
  expect(screen.getByRole("dialog")).toHaveAccessibleName(`Switch to ${target} Mode?`);
  expect(mode(current)).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(mode(current)).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(mode(target));
  fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
  expect(mode(target)).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByTestId("canvas")).toHaveAttribute("data-test-mode", String(practice));
});

test.each(["tutorial=1", "experiment=1"])("locks the effective Practice mode for %s", query => {
  window.history.replaceState(null, "", `/?${query}`);
  render(<MemoryModelEditor sandbox={false} />);
  expect(mode("Practice")).toHaveAttribute("aria-pressed", "true");
  expect(mode("Practice")).toBeDisabled();
  expect(mode("Test")).toBeDisabled();
});

test("numbered practice links still select Test mode", () => {
  window.history.replaceState(null, "", "/?practice=1");
  render(<MemoryModelEditor />);
  expect(mode("Test")).toHaveAttribute("aria-pressed", "true");
});

test("cancel preserves the saved diagram; confirm retains the existing destructive reset", () => {
  localStorage.setItem("canvas_ui_state_v3", JSON.stringify({questionIndex: 1, questionType: "practice", sandboxMode: true}));
  localStorage.setItem("question_canvas_practice_1", "saved diagram");
  render(<MemoryModelEditor />);
  fireEvent.click(mode("Test"));
  expect(screen.getByText(/saved diagram is also cleared/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(localStorage.getItem("question_canvas_practice_1")).toBe("saved diagram");
  fireEvent.click(mode("Test"));
  fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
  expect(localStorage.getItem("question_canvas_practice_1")).toBeNull();
});
