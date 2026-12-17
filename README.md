<p align="center"><img src="web/public/brand/strongroom-logo-horizontal.png" alt="Strongroom" width="420"></p>

# Strongroom

**Multisig treasuries for Gno.land.** A Strongroom safe is a shared vault with its own chain address. Its funds move only when *k of n* owners approve **and** a timelock has passed. Small, routine spends can use a rolling allowance instead of waiting. A safe can also hold the admin powers of *another realm*, so a project's settings change only by multisig vote.

Built for the Gnome Tavern Hackathon (Gno.land, DoraHacks). **App:** https://strongroom-three.vercel.app · **Live on the Onyx testnet:** [strongroom](https://onyx.testnets.gno.land/r/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/strongroom) · [taproom demo](https://onyx.testnets.gno.land/r/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/taproom/v2)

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

## Govern your realm in one line

Gno can't call an arbitrary function by name, so a safe can't "reach into" your realm. Instead, your realm asks the safe for permission. `strongroom.Consume` succeeds only if the proposal is approved, past its timelock, made out to **your realm's path** and to **this action**. It can be used once.

```go
import "gno.land/r/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/strongroom"

// Before: if cur.Previous().Address() != admin { panic("unauthorized") }
func SetFee(cur realm, proposalID uint64) {
    arg := strongroom.Consume(cross(cur), councilSafeID, proposalID, "set-fee")
    fee = mustParse(arg)
}
```

The caller is checked with `cur.Previous().PkgPath()`, so another realm (or a user) can't spend an authorization meant for yours. [`r/taproom`](gno/r/taproom/taproom.gno) is a complete working example. Its ale price and daily special change only through a vote of the 2-of-3 showcase safe (#3 on Onyx).

## Architecture

```
gno/
├─ p/multisig/      gno.land/p/<ns>/strongroom/multisig   policy engine, no coins
├─ r/strongroom/    gno.land/r/<ns>/strongroom            safes, funds, gnoweb pages, JSON reads
└─ r/taproom/       gno.land/r/<ns>/taproom               demo realm governed by a safe
web/                Next.js static site: reads from RPC, writes through Adena
```

- **`p/multisig`** holds the rules: owners, threshold, proposals, votes, timelock and allowance. It never touches coins, and time is passed in, so every rule is deterministic and unit-tested. Any realm can embed a `*multisig.Safe` directly if it wants a multisig of its own without depending on the Strongroom realm.
- **`r/strongroom`** hosts many safes. Each safe's funds live at `chain.DerivePkgSubAddr(realm, "safe/<id>")`. Only `Execute`, after `p/multisig` approves, mints the matching sub-realm banker (`banker.NewBanker(banker.BankerTypeRealmSend, cur.Sub(...))`) to move them. Events are emitted for every state change, and `Render` serves `/`, `:safe/<id>` and `:owner/<address>` pages.
- **`web/`** has no backend. Safe state comes from `vm/qeval` on `SafeJSON` / `SafesOf`. Every write is a `/vm.m_call` signed in Adena. Deposits are a plain `/bank.MsgSend`.

## How it compares

| | Single admin key | Adena multisig account | `commondao` | **Strongroom** |
|---|---|---|---|---|
| k-of-n approval | no | yes | yes (council vote) | yes |
| Timelock with veto window | no | no | voting period | yes |
| Fast path for small spends | n/a | no | no | rolling allowance |
| Votes and history on-chain, visible in gnoweb | n/a | signatures collected off-chain | yes | yes |
| Hand another realm's admin to it in one call | no | no | needs a custom proposal type | `Consume` |
| Importable rules library | n/a | n/a | yes (`p/nt/commondao`) | yes (`p/.../multisig`) |

Strongroom is narrower than `commondao` on purpose. It is a treasury and admin safe for a small group, not a DAO framework.

## Run it

**Gno packages** (needs `gno` v1.8.x and `GNOROOT` pointing at a gno checkout):

```sh
cd gno
gno test ./...    # p/multisig: 10 tests, r/strongroom: 5, r/taproom: 1
gno lint ./...
```

**Web app:**

```sh
cd web
npm install
npm run dev       # http://localhost:3000, needs the Adena extension on the Onyx network
npm run build     # static export to web/out
```

**Deploy to Onyx** (`onyx-1`): fund the deployer key from the [faucet](https://faucet.gno.land), then:

```sh
GNOKEY_PASSWORD=... scripts/deploy.sh             # p/multisig, r/strongroom, r/taproom in order
```

The script ships only non-test files and sets `-max-deposit` high enough for the storage deposit. After deploying `r/taproom`, its deployer calls `Bind(<safeID>)` once to hand it to a safe.

## Status

| | |
|---|---|
| Policy library, treasury realm, taproom demo | done, 16 tests passing |
| Web app (create, deposit, propose, vote, execute, govern) | done, builds clean |
| Onyx deployment | **live**, see [DEPLOY.md](DEPLOY.md) |
| Live end-to-end on Onyx (gnokey): deposit, timelock, transfer, taproom governance | done, tx hashes in [DEPLOY.md](DEPLOY.md) |
| Live end-to-end through the web app with Adena | done, see [DEPLOY.md](DEPLOY.md) |

### Notes from building on Gno v1.8

- `testing.SetRealm` applies to the calling frame only, so it can't be wrapped in a helper. `testing.SkipHeights` also resets it, so our tests set the caller again before every call.
- `gno` on native Windows needed two small path fixes in the toolchain. Without them, packages from the module cache fail to resolve, and every type error is reported as a nil-pointer panic. Reported upstream in [gnolang/gno#6605](https://github.com/gnolang/gno/issues/6605).

## License

[MIT](LICENSE)
