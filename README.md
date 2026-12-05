# Strongroom

**Multisig treasuries for Gno.land.** A Strongroom safe is a shared vault with its own chain address. Its funds move only when *k of n* owners approve **and** a timelock has passed. Small, routine spends can use a rolling allowance instead of waiting. A safe can also hold the admin powers of *another realm*, so a project's settings change only by multisig vote.

Built for the Gnome Tavern Hackathon (Gno.land, DoraHacks).

## Why

Most treasuries on Gno.land today sit behind one private key: a realm's admin, a team wallet, a bounty pool. One lost or phished key means the money or the project is gone. Strongroom replaces that key with a small group and a delay:

- **No single point of failure.** Owners propose, approve, revoke and reject. Nothing executes until the threshold is met.
- **Time to react.** Approved proposals wait out a timelock, so a compromised owner can't drain the safe before the others notice and reject.
- **Still practical.** A rolling allowance (for example, 10 GNOT per day) lets approved small payments go out immediately.
- **Governs code, not just coins.** Any realm can hand its admin functions to a safe with one call (see [Govern your realm](#govern-your-realm-in-one-line)).

## How it works

1. **Create** a safe with owners, a threshold and a timelock. It gets a dedicated address derived from the realm (`cur.Sub("safe/<id>")`).
2. **Deposit** by sending GNOT to that address from any wallet. It is ordinary bank balance, visible in any explorer.
3. **Propose** a transfer, an owner change, a policy change or a realm action. Proposing counts as the proposer's approval.
4. **Approve.** When the threshold is reached the timelock starts. Owners can revoke or reject until execution. Once rejections make the threshold unreachable, the proposal closes.
5. **Execute** after the timelock (or immediately, if a transfer fits the allowance). Any owner can execute.

| Proposal | Effect |
|---|---|
| `transfer` | Send GNOT from the safe's address |
| `add-owner` / `remove-owner` | Change the owner set; removed owners' pending votes stop counting |
| `set-threshold` / `set-delay` | Change the approvals needed or the timelock |
| `set-allowance` | Amount per period that may skip the timelock |
| `action` | Authorize one admin action in another realm, redeemed by that realm |
