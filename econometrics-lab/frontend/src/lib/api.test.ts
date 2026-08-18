import { describe, expect, it } from "vitest";
import { VARIABLE_ROLES } from "./api";

describe("api 常量", () => {
  it("定义全部 7 种变量角色", () => {
    expect(VARIABLE_ROLES.map((r) => r.value)).toEqual([
      "unused",
      "dependent",
      "independent",
      "control",
      "entity_id",
      "time",
      "fixed_effect",
    ]);
  });
});
