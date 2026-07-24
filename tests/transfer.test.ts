import { describe, expect, it } from "vitest";

import {
  calculateTransferBreakdown,
  MAX_TRANSFER_FEE_PERCENT,
  validateFeePercent,
  validateTransferInput,
} from "../src/transfer.js";

describe("transfer helpers", () => {
  describe("validateFeePercent", () => {
    it("accepts valid fee percentages", () => {
      expect(validateFeePercent(0)).toBeNull();
      expect(validateFeePercent(1)).toBeNull();
      expect(validateFeePercent(MAX_TRANSFER_FEE_PERCENT)).toBeNull();
    });

    it("rejects invalid fee percentages", () => {
      expect(validateFeePercent(-1)).not.toBeNull();
      expect(validateFeePercent(MAX_TRANSFER_FEE_PERCENT + 1)).not.toBeNull();
      expect(validateFeePercent(1.5)).not.toBeNull();
      expect(validateFeePercent(Number.NaN)).not.toBeNull();
      expect(validateFeePercent(Number.POSITIVE_INFINITY)).not.toBeNull();
    });
  });

  describe("validateTransferInput", () => {
    it("accepts a valid transfer", () => {
      expect(
        validateTransferInput({
          fromAccountId: "alice",
          toAccountId: "bob",
          amountCents: 100,
          idempotencyKey: "key-1",
        }),
      ).toBeNull();
    });

    it("rejects transfers to the same account", () => {
      expect(
        validateTransferInput({
          fromAccountId: "alice",
          toAccountId: "alice",
          amountCents: 100,
          idempotencyKey: "key-1",
        }),
      ).not.toBeNull();
    });

    it("rejects invalid transfer amounts", () => {
      expect(
        validateTransferInput({
          fromAccountId: "alice",
          toAccountId: "bob",
          amountCents: 0,
          idempotencyKey: "key-1",
        }),
      ).not.toBeNull();

      expect(
        validateTransferInput({
          fromAccountId: "alice",
          toAccountId: "bob",
          amountCents: -100,
          idempotencyKey: "key-1",
        }),
      ).not.toBeNull();
    });

    it("rejects blank account ids", () => {
      expect(
        validateTransferInput({
          fromAccountId: "",
          toAccountId: "bob",
          amountCents: 100,
          idempotencyKey: "key-1",
        }),
      ).not.toBeNull();

      expect(
        validateTransferInput({
          fromAccountId: "alice",
          toAccountId: "",
          amountCents: 100,
          idempotencyKey: "key-1",
        }),
      ).not.toBeNull();
    });

    it("rejects a blank idempotency key", () => {
      expect(
        validateTransferInput({
          fromAccountId: "alice",
          toAccountId: "bob",
          amountCents: 100,
          idempotencyKey: "",
        }),
      ).not.toBeNull();
    });
  });

  describe("calculateTransferBreakdown", () => {
    it("calculates a transfer with a fee", () => {
      const breakdown = calculateTransferBreakdown(10_000, 1);

      expect(breakdown).toEqual({
        amountCents: 10_000,
        feeCents: 100,
        netCents: 9_900,
      });
    });

    it("calculates a transfer with zero fee", () => {
      const breakdown = calculateTransferBreakdown(5_000, 0);

      expect(breakdown).toEqual({
        amountCents: 5_000,
        feeCents: 0,
        netCents: 5_000,
      });
    });

    it("calculates a transfer at the maximum fee", () => {
      const breakdown = calculateTransferBreakdown(
        10_000,
        MAX_TRANSFER_FEE_PERCENT,
      );

      expect(breakdown).toEqual({
        amountCents: 10_000,
        feeCents: 500,
        netCents: 9_500,
      });
    });

    it("rounds fees down to the nearest cent", () => {
      const breakdown = calculateTransferBreakdown(101, 1);

      expect(breakdown).toEqual({
        amountCents: 101,
        feeCents: 1,
        netCents: 100,
      });
    });
  });
});
