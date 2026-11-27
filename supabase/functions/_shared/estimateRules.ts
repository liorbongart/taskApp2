// The rules for time estimates, used by the estimate-task-time Edge Function.
//
// This file checks the AI's reply before it is saved. It is plain TypeScript (no
// Deno or Node features), so the Jest tests in tests/unit can test it too.

// supabase/migrations/9_chat_and_time_estimate.sql has the same limits.
export const MAX_MINUTES = 100000;
export const MAX_REASON_LENGTH = 300;

export interface Estimate {
  estimated_minutes: number;
  estimate_reason: string;
}

// Turn the AI's reply into the estimate to save, or null if it is not valid.
export function parseEstimate(reply: string | null | undefined): Estimate | null {
  let parsed: any;
  try {
    parsed = JSON.parse(reply ?? "");
  } catch {
    return null;
  }

  const minutes = parsed?.minutes;
  if (typeof minutes !== "number" || !Number.isFinite(minutes)) return null;
  const rounded = Math.round(minutes);
  if (rounded < 1 || rounded > MAX_MINUTES) return null;

  if (typeof parsed.reason !== "string") return null;
  const reason = parsed.reason.trim().replace(/\s+/g, " ");
  if (!reason) return null;

  return {
    estimated_minutes: rounded,
    estimate_reason: reason.slice(0, MAX_REASON_LENGTH),
  };
}
