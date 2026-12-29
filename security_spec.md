# YNOVA STORE Accounting — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Owner Isolation**: Every document under `/users/{userId}/profile/info`, `/users/{userId}/vault/security`, and `/users/{userId}/entries/{entryId}` is exclusively accessible (`get`, `list`, `create`, `update`, `delete`) by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` can never change after document creation. `createdAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on both create and update.
3. **Zero Shadow Fields**: Document creation strictly validates both `hasAll(...)` and `hasOnly(...)`. Document updates strictly validate `incoming().diff(existing()).affectedKeys().hasOnly(...)` inside named action branches.
4. **No Plaintext Password Storage**: `/users/{userId}/vault/security` stores only a hex-encoded salted PBKDF2-SHA256 hash (`64..128` hex chars), salt (`32..64` hex chars), and bounded iteration count (`10000..500000`).
5. **Financial & Calendar Integrity**: `amount`, `exchangeRate`, and `amountUsd` must be positive numbers within finite upper bounds; `date` must match `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`; `type` in `['income', 'expense']`; `currency` in `['USD', 'SYP']`; `status` in `['completed', 'pending']`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read of entries**: `GET /users/uidA/entries/entry1` with `auth = null`.
2. **Cross-user read**: `GET /users/uidA/entries/entry1` with `auth.uid = uidB`.
3. **Unverified email write**: `CREATE /users/uidA/entries/entry1` with `auth.token.email_verified = false`.
4. **Identity spoofing on create**: `CREATE /users/uidA/entries/entry1` with `{ ownerId: "uidB", ... }`.
5. **Shadow field injection on create**: `CREATE /users/uidA/entries/entry1` with extra `{ isAdmin: true }`.
6. **Shadow field injection on update**: `UPDATE /users/uidA/entries/entry1` adding `{ verified: true }`.
7. **Owner tampering on update**: `UPDATE /users/uidA/entries/entry1` changing `ownerId` to `"uidB"`.
8. **Timestamp forgery**: `CREATE /users/uidA/entries/entry1` with client-provided past `createdAt`.
9. **Negative or zero financial amount**: `CREATE /users/uidA/entries/entry1` with `{ amount: -50, amountUsd: -50 }`.
10. **Oversized string DoW attack**: `CREATE /users/uidA/entries/entry1` with `title` length > 120 or `notes` length > 500.
11. **Malformed document ID poisoning**: `CREATE /users/uidA/entries/bad$id%20name!` violating `^[a-zA-Z0-9_\-]+$`.
12. **Vault plaintext/short hash injection**: `CREATE /users/uidA/vault/security` with `{ passwordHash: "123456", salt: "abc", iterations: 1 }`.
