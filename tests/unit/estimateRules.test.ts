// Unit tests for the rules of the estimate-task-time Edge Function.
// They need no Supabase project and no keys: npx jest tests/unit
import {
  MAX_MINUTES,
  MAX_REASON_LENGTH,
  parseEstimate,
} from "../../supabase/functions/_shared/estimateRules";

const reply = (minutes: unknown, reason: unknown = "Short task.") =>
  JSON.stringify({ minutes, reason });

describe("Estimate rules", () => {
  test("accepts a valid reply", () => {
    expect(parseEstimate(reply(90, "  Reading\nand notes. "))).toEqual({
      estimated_minutes: 90,
      estimate_reason: "Reading and notes.",
    });
  });

  test("rounds minutes and shortens a long reason", () => {
    const estimate = parseEstimate(reply(12.6, "x".repeat(500)));
    expect(estimate?.estimated_minutes).toBe(13);
    expect(estimate?.estimate_reason).toHaveLength(MAX_REASON_LENGTH);
  });

  test("rejects replies that are not valid JSON", () => {
    for (const bad of [null, "", "2 hours", "null"]) {
      expect(parseEstimate(bad)).toBeNull();
    }
  });

  test("rejects bad minutes and reasons", () => {
    for (const minutes of [0, -5, MAX_MINUTES + 1, "90", null]) {
      expect(parseEstimate(reply(minutes))).toBeNull();
    }
    expect(parseEstimate(reply(90, " "))).toBeNull();
    expect(parseEstimate(reply(90, 5))).toBeNull();
  });
});
