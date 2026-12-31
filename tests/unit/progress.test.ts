import { expect, it } from "vitest";
import { getProgress } from "@/lib/progress";
import type { TodoStatus } from "@/lib/types";

it.each<[TodoStatus[], number]>([
  [["done", "todo", "doing", "todo"], 25],
  [["done", "done", "todo"], 67],
  [[], 0],
  [["done"], 100],
])("%j -> %i%%", (statuses, percent) => {
  expect(getProgress(statuses.map((status) => ({ status }))).percent).toBe(percent);
});
