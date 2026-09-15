# NINJA PROMAX — ETAPA 3 — RUNTIME CHECKLIST

This checklist records the remaining evidence gates for Commerce + Checkout. A green implementation status does not equal 100% until runtime evidence exists.

- [ ] CI build + TypeScript + unit tests + lint green on the final commit
- [ ] Checkout/order idempotency verified against the database constraint
- [ ] Payment webhook replay is safe and retryable after downstream failure
- [ ] Purchase/refund events preserve project, visitor/session, click/conversion, UTM, value and currency
- [ ] Attribution reconciliation verified from persisted purchase data
- [ ] Migration 0010/0011 applied in the target database
- [ ] Stripe sandbox E2E with authorized credentials
- [ ] Mercado Pago sandbox E2E with authorized credentials
- [ ] Critical production-like E2E and release gate green

## 100% rule

Do not mark this stage 100% from UI, mocks, contracts, or isolated unit tests. External-provider gates require real authorized sandbox credentials and execution evidence.
