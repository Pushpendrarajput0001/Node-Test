import {
  calculateTransferBreakdown,
  createTransferId,
  DEFAULT_SETTINGS,
  stableTransferPayload,
  type Account,
  type AppSettings,
  type CreateTransferInput,
  type Transfer,
} from "./transfer.js";

export interface IdempotencyRecord {
  payloadHash: string;
  transferId: string;
}

export interface StoreSnapshot {
  accounts: Account[];
  transfers: Transfer[];
  settings: AppSettings;
}

export interface CreateTransferResult {
  transfer: Transfer;
  replay: boolean;
}

export class TransferStore {
  private readonly accounts = new Map<string, Account>();
  private readonly transfers = new Map<string, Transfer>();
  private readonly idempotencyRecords = new Map<string, IdempotencyRecord>();

  private settings: AppSettings = { ...DEFAULT_SETTINGS };

  constructor(seedAccounts: Account[] = []) {
    for (const account of seedAccounts) {
      this.accounts.set(account.id, { ...account });
    }
  }

  getSettings(): AppSettings {
    return { ...this.settings };
  }

  setTransferFeePercent(transferFeePercent: number): void {
    this.settings = {
      ...this.settings,
      transferFeePercent,
    };
  }

  getAccount(accountId: string): Account | undefined {
    const account = this.accounts.get(accountId);
    return account ? { ...account } : undefined;
  }

  getTransfer(transferId: string): Transfer | undefined {
    const transfer = this.transfers.get(transferId);
    return transfer ? { ...transfer } : undefined;
  }

  findIdempotencyRecord(idempotencyKey: string): IdempotencyRecord | undefined {
    const record = this.idempotencyRecords.get(idempotencyKey);
    return record ? { ...record } : undefined;
  }

  createTransfer(input: CreateTransferInput): CreateTransferResult {
    const payloadHash = stableTransferPayload(input);

    const existingRecord = this.idempotencyRecords.get(input.idempotencyKey);

    if (existingRecord) {
      if (existingRecord.payloadHash !== payloadHash) {
        throw new Error("IDEMPOTENCY_CONFLICT");
      }

      const existingTransfer = this.transfers.get(existingRecord.transferId);

      if (!existingTransfer) {
        throw new Error("Stored transfer not found.");
      }

      return {
        transfer: { ...existingTransfer },
        replay: true,
      };
    }

    const fromAccount = this.accounts.get(input.fromAccountId);
    const toAccount = this.accounts.get(input.toAccountId);

    if (!fromAccount || !toAccount) {
      throw new Error("Account not found.");
    }

    if (fromAccount.balanceCents < input.amountCents) {
      throw new Error("Insufficient balance.");
    }

    const breakdown = calculateTransferBreakdown(
      input.amountCents,
      this.settings.transferFeePercent,
    );

    fromAccount.balanceCents -= breakdown.amountCents;
    toAccount.balanceCents += breakdown.netCents;

    const transfer: Transfer = {
      id: createTransferId(),
      fromAccountId: input.fromAccountId,
      toAccountId: input.toAccountId,
      amountCents: breakdown.amountCents,
      feeCents: breakdown.feeCents,
      netCents: breakdown.netCents,
      idempotencyKey: input.idempotencyKey,
      createdAt: new Date().toISOString(),
    };

    this.transfers.set(transfer.id, transfer);

    this.idempotencyRecords.set(input.idempotencyKey, {
      payloadHash,
      transferId: transfer.id,
    });

    return {
      transfer: { ...transfer },
      replay: false,
    };
  }

  snapshot(): StoreSnapshot {
    return {
      accounts: [...this.accounts.values()].map((account) => ({
        ...account,
      })),
      transfers: [...this.transfers.values()].map((transfer) => ({
        ...transfer,
      })),
      settings: { ...this.settings },
    };
  }
}

export function createDefaultStore(): TransferStore {
  return new TransferStore([
    {
      id: "alice",
      balanceCents: 100_000,
    },
    {
      id: "bob",
      balanceCents: 0,
    },
  ]);
}
