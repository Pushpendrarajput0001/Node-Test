# Design Notes

## Assumptions

- I assumed all account IDs are already created and unique.
- Transfer amounts are always provided in cents so there are no floating-point precision issues.
- The transfer fee is deducted from the transfer amount. The sender pays the full amount and the recipient receives the remaining amount after the fee.
- One idempotency key should be used for one transfer request only. If the same key and the same payload are received again, the original transfer is returned. If the payload is different the request returns a conflict.

## Implementation

Before creating a transfer, I validate the input and check that both accounts exist. Then I calculate the fee using integer math, rounding down to avoid floating-point errors.

After validation, the sender's balance is reduced by the full transfer amount and the recipient's balance is increased by the amount after the fee deduction. Every successful transfer is stored together with its idempotency key and payload hash. If the same request is received again with the same key and payload, the existing transfer is returned instead of creating a new one.

## Concurrency

The balance check and balance update are performed together during transfer creation. The concurrent transfer test verifies that only one transfer succeeds when two requests would otherwise overdraw the account.

In a real production application I would use database transactions or row-level locking to make this safe across multiple servers.

## Trade-offs

For this assignment I used an in-memory store because it keeps the solution simple. With more time I would use a database, proper transactions for concurrency, custom error classes instead of string matching, and add better logging, authentication and additional API validation.
