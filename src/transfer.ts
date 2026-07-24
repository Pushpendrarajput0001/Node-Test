import { randomUUID } from "node:crypto";

export interface Account {
  id: string;
  balanceCents: number;
}

export interface Transfer {
  id: string;
  fromAccountId: string;
  toAccountId: string;
  amountCents: number;
  feeCents: number;
  netCents: number;
  idempotencyKey: string;
  createdAt: string;
}

export interface AppSettings {
  transferFeePercent: number;
}

export interface CreateTransferInput {
  fromAccountId: string;
  toAccountId: string;
  amountCents: number;
  idempotencyKey: string;
}

export interface TransferBreakdown {
  amountCents: number;
  feeCents: number;
  netCents: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  transferFeePercent: 0,
};

export const MAX_TRANSFER_FEE_PERCENT = 5;

export function calculateTransferBreakdown(
  amountCents: number,
  feePercent: number,
): TransferBreakdown {
  const feeCents = Math.floor((amountCents * feePercent) / 100);

  return {
    amountCents,
    feeCents,
    netCents: amountCents - feeCents,
  };
}

export function validateFeePercent(feePercent: number): string | null {
  if (!Number.isFinite(feePercent)) {
    return "Transfer fee percent must be a valid number.";
  }

  if (!Number.isInteger(feePercent)) {
    return "Transfer fee percent must be an integer.";
  }

  if (feePercent < 0) {
    return "Fee must be zero or greater.";
  }

  if (feePercent > MAX_TRANSFER_FEE_PERCENT) {
    return `Fee cannot exceed ${MAX_TRANSFER_FEE_PERCENT}%.`;
  }

  return null;
}

export function validateTransferInput(
  input: CreateTransferInput,
): string | null {
  if (!input.fromAccountId.trim()) {
    return "From account is required.";
  }

  if (!input.toAccountId.trim()) {
    return "To account is required.";
  }

  if (!input.idempotencyKey.trim()) {
    return "Idempotency key is required.";
  }

  if (input.fromAccountId === input.toAccountId) {
    return "Cannot transfer to the same account.";
  }

  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
    return "Transfer amount must be a positive integer number of cents.";
  }

  return null;
}

export function createTransferId(): string {
  return `tr_${randomUUID()}`;
}

export function stableTransferPayload(input: CreateTransferInput): string {
  return JSON.stringify({
    fromAccountId: input.fromAccountId.trim(),
    toAccountId: input.toAccountId.trim(),
    amountCents: input.amountCents,
  });
}
