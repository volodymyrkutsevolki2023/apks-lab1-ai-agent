import { expect, test } from "vitest";
import { add } from "../src/math";

test("BasicAddition", () => {
  expect(add(2, 3)).toBe(5);
});
