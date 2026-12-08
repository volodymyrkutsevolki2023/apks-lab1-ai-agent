import { expect, test } from "vitest";
import { greet } from "../src/greeting";

test("GreetingText", () => {
  expect(greet("World")).toBe("Hello, World!");
});
