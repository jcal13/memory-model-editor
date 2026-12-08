import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import HelpTabs from "./HelpTabs";
import Tutorial from "./Tutorial";

const buildFlag = process.env.REACT_APP_INLINE_EDITING;
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear();
  delete process.env.REACT_APP_INLINE_EDITING;
  window.history.replaceState({}, "", "/");
});
afterEach(() => {
  if (buildFlag === undefined) delete process.env.REACT_APP_INLINE_EDITING;
  else process.env.REACT_APP_INLINE_EDITING = buildFlag;
});
const featureTab = () => screen.getByRole("tab", {name: "Feature Guide"});
const openFeature = () => fireEvent.click(featureTab());

test("Getting Started defaults to the existing content and forwards the tour launch", () => {
  const start = jest.fn(); render(<HelpTabs onStart={start}/>);
  expect(screen.getByRole("tab", {name: "Getting Started"})).toHaveAttribute("aria-selected", "true");
  expect(screen.getByText("3. Connect variables to objects")).toBeVisible();
  fireEvent.click(screen.getByRole("button", {name: /New to Memory Lab/}));
  expect(start).toHaveBeenCalledTimes(1);
  openFeature();
  expect(screen.queryByRole("button", {name: /New to Memory Lab/})).not.toBeInTheDocument();
});

test("all nine topics start collapsed and expand independently", () => {
  render(<HelpTabs onStart={jest.fn()}/>); openFeature();
  const topics = within(screen.getByRole("tabpanel", {name: "Feature Guide"})).getAllByRole("button");
  expect(topics).toHaveLength(9);
  topics.forEach(topic => expect(topic).toHaveAttribute("aria-expanded", "false"));
  fireEvent.click(topics[0]); fireEvent.click(topics[1]);
  expect(topics[0]).toHaveAttribute("aria-expanded", "true");
  expect(topics[1]).toHaveAttribute("aria-expanded", "true");
  fireEvent.click(topics[0]);
  expect(topics[0]).toHaveAttribute("aria-expanded", "false");
  expect(topics[1]).toHaveAttribute("aria-expanded", "true");
});

test.each([
  [undefined, undefined, false], ["on", undefined, true],
  ["on", "off", false], [undefined, "on", true],
])("guidance respects build=%s and local=%s", (build, local, inline) => {
  if (build) process.env.REACT_APP_INLINE_EDITING = String(build);
  if (local) localStorage.setItem("memorylab_inline_editing", String(local));
  render(<HelpTabs onStart={jest.fn()}/>); openFeature();
  fireEvent.click(screen.getByRole("button", {name: /Editing your model/}));
  expect(screen.queryByText(/Click a box to open its popup editor/)).toEqual(inline ? null : expect.any(HTMLElement));
  expect(screen.queryByText(/In suggestion lists/)).toEqual(inline ? expect.any(HTMLElement) : null);
});

test("tabs support arrow keys, Home and End with roving focus", () => {
  render(<HelpTabs onStart={jest.fn()}/>);
  const getting = screen.getByRole("tab", {name: "Getting Started"});
  getting.focus(); fireEvent.keyDown(getting, {key:"ArrowRight"});
  expect(featureTab()).toHaveFocus(); expect(featureTab()).toHaveAttribute("aria-selected", "true");
  expect(getting).toHaveAttribute("tabindex", "-1");
  fireEvent.keyDown(featureTab(), {key:"Home"}); expect(getting).toHaveFocus();
  fireEvent.keyDown(getting, {key:"End"}); expect(featureTab()).toHaveFocus();
});

test("labelled Help keeps focus inside, restores it on Escape, and does not change storage", () => {
  window.history.replaceState({}, "", "/?practice=1");
  localStorage.setItem("canvas_state_v3", "saved-work");
  render(<Tutorial elements={[]} correct={false} demoActive={false}/>);
  const opener = screen.getByRole("button", {name:"Help and guide"});
  expect(opener).toHaveTextContent("Help & Guide");
  userEvent.click(opener); openFeature();
  const done = screen.getByRole("button", {name:"Done"}); done.focus(); userEvent.tab();
  expect(screen.getByRole("button", {name:"Close help"})).toHaveFocus();
  userEvent.tab({shift:true}); expect(done).toHaveFocus();
  fireEvent.keyDown(done, {key:"Escape"});
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(opener).toHaveFocus();
  expect(localStorage.getItem("canvas_state_v3")).toBe("saved-work");
  userEvent.click(opener);
  expect(screen.getByRole("tab", {name:"Getting Started"})).toHaveAttribute("aria-selected", "true");
});

test("new tabs and expanded feature topics have no axe violations", async () => {
  const {container} = render(<HelpTabs onStart={jest.fn()}/>); openFeature();
  const topics = within(screen.getByRole("tabpanel", {name:"Feature Guide"})).getAllByRole("button");
  topics.forEach(topic => fireEvent.click(topic));
  expect(await axe(container)).toHaveNoViolations();
});


test("example filters update only their preview and preserve saved work", () => {
  localStorage.setItem("canvas_state_v3", "saved-work");
  const before = JSON.stringify(localStorage);
  render(<HelpTabs onStart={jest.fn()}/>); openFeature();
  fireEvent.click(screen.getByRole("button", {name: /Finding questions/}));
  expect(screen.getByRole("button", {name: "Aliasing"})).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", {name: "Aliasing"}));
  expect(screen.getByText("Showing all topics.")).toBeVisible();
  expect(screen.getByRole("button", {name: "All"})).toHaveAttribute("aria-pressed", "true");
  expect(JSON.stringify(localStorage)).toBe(before);
});

test("feedback example is keyboard focusable and checkpoint example explains both states", () => {
  render(<HelpTabs onStart={jest.fn()}/>); openFeature();
  fireEvent.click(screen.getByRole("button", {name: /Understanding feedback/}));
  const message = screen.getByText("Object id1 is unreachable because no variable or attribute points to it");
  expect(message).toHaveAttribute("tabindex", "0");
  message.focus(); expect(message).toHaveFocus();
  fireEvent.click(screen.getByRole("button", {name: /Check Line & Submit/}));
  expect(screen.getByText(/a and b both refer to 5/)).toBeVisible();
});


test("layout preview starts expanded and panels toggle independently", () => {
  render(<HelpTabs onStart={jest.fn()}/>); openFeature();
  fireEvent.click(screen.getByRole("button", {name: /Workspace & layout/}));
  const palette = screen.getByRole("button", {name: "Collapse palette in example"});
  const question = screen.getByRole("button", {name: "Collapse question & feedback in example"});
  expect(palette).toHaveAttribute("aria-pressed", "false");
  expect(question).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(question);
  expect(question).toHaveAttribute("aria-pressed", "true");
  expect(palette).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(palette);
  expect(palette).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(question);
  expect(question).toHaveAttribute("aria-pressed", "false");
  expect(palette).toHaveAttribute("aria-pressed", "true");
});
