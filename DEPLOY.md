# Deployment record: Onyx testnet (`onyx-1`)

Deployed 2026-12-05 with `scripts/deploy.sh` from deployer `g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew` (testnet-only key, faucet funds).
Each package was submitted with `addpkg`, sat `inert` for ~20-40s, then was auto-enabled (`vm/qpkgmeta_json` status `live`).

| Package | Height | Tx hash |
|---|---|---|
| [`p/.../strongroom/multisig`](https://onyx.testnets.gno.land/p/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/strongroom/multisig) | 1639332 | `AfudPw0jKenA7kcC7Uzwi5qL59woycFIQ16LiSGD7uc=` |
| [`r/.../strongroom`](https://onyx.testnets.gno.land/r/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/strongroom) | 1639347 | `0f323NiHEqnBjcKChHdyyAXGKHyRvEK4jEOTmeWwLPw=` |
| [`r/.../taproom`](https://onyx.testnets.gno.land/r/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/taproom) | 1639369 | `XvKixbhvqMPOX14TGcttg9kezzFPbcJHNooooNMcJgM=` |

Cost: the multisig package took 4.23 GNOT (gas fee + storage deposit). The three deploys plus the smoke-test transactions below took about 19 GNOT in total.

## Live smoke test (gnokey, 2026-12-05)

Safe #1 "Smoke test": 2-of-2 owners (deployer + `g1yx9s4m6whtagycyx86j8f9sza5r3mj20zcc2d4`), 60s timelock.
Safe address `g1gatmd86krzj4h4fylkly0zlcmhl9tm2mgpxgp7`. [View on gnoweb](https://onyx.testnets.gno.land/r/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/strongroom:safe/1)

| Step | Result | Tx hash |
|---|---|---|
| `CreateSafe` | safe 1 | `QfUu3junBTYuXwtq5oglu3hvNZaAbgqN7pLQ1Zf63rs=` |
| Plain bank send of 5 GNOT to the safe address | `Balance(1)` = 5,000,000 ugnot | `0lgYtplT+j2EBhzlYc2GO6w21cLZRh9jIZ4IA73UWg8=` |
| `ProposeTransfer` 1 GNOT to owner 2 | proposal 1 | `rd4q5mPGaE63Hv9vr7QFFlksN5WLIa0wcn7nqKxePtE=` |
| `Approve` by owner 2 | 2/2 approvals, timelock starts | `GB/K49n6+ZxshztzRsIOYmBiNqoWngRrqxIveU1pJJE=` |
| `Execute` immediately | rejected: `multisig: timelock has not elapsed` | (failed) |
| `Execute` after 65s | 1 GNOT sent; `Balance(1)` = 4,000,000 ugnot | `DBgSvtqTcYoSY+nUwBNZYZdz0nyoz8Qbd4RqAG5ax54=` |
| `taproom.Bind(1)` | taproom governed by safe 1 | `L3Di5MhQ2BhsdgEWWNMoCeuxj5gTlY1RzXyc0kgy60Y=` |
| `ProposeAction` taproom `set-price(7)` | proposal 2 | `FHJaxI7/hGIOXKWXnegvDKiXbf3O4eS5kZz9vulNQUc=` |
| `taproom.SetPrice(2)` with 1/2 approvals | rejected: `multisig: not enough approvals` | (failed) |
| `Approve` by owner 2 | 2/2 | `jRnfHwwKZCPnTKO9qliVsBj4gEAJQ3vfCPRmez4P+Is=` |
| `taproom.SetPrice(2)` after 65s | price is now 7 GNOT | `GkT1nTzs/GpeB/utLRH5q44Oy9D+h+ILh4rwRVAPvSE=` |
| `taproom.SetPrice(2)` again | rejected: `multisig: proposal is not pending` | (failed) |

## Live test through the web app with Adena (2026-12-05)

The web app ran locally (`npm run dev`) with the Adena extension on Onyx. Owner A used Adena (`g1uxecje4pt7mxrk5u9jw0xazyhyfw2lg4dv8w28`), and owner B used gnokey (`owner2`).

| Step | Signed with | Verified on chain |
|---|---|---|
| Create safe #2 "Adena test", 2-of-2, 60s timelock | Adena (`/vm.m_call`) | `SafeJSON(2)` shows both owners, threshold 2, delay 60 |
| Deposit 2 GNOT to `g1vduqkkeduk0huj54qzf3zmhrykpmmxvf78hlcu` | Adena (`/bank.MsgSend`) | balance 2 GNOT |
| Propose 0.5 GNOT to owner B, memo "first payout" | Adena | proposal 1, 1/2 approvals |
| Approve | gnokey, tx `PfbJ90a3+JrD6KUb2j2dNXenYI4uF2cMbMdIdOnrhVE=` | 2/2, "unlocks in 56s" |
| Execute after the countdown reached "ready" | Adena | balance 1.5 GNOT, proposal 1 `executed` |

[Safe #2 on gnoweb](https://onyx.testnets.gno.land/r/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/strongroom:safe/2)

## Showcase safe and taproom v2 (2026-12-07)

`taproom.Bind` works once, and `r/.../taproom` is bound to safe #1. To show realm governance on the showcase safe, the same `gno/r/taproom/taproom.gno` was deployed a second time at [`r/.../taproom/v2`](https://onyx.testnets.gno.land/r/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/taproom/v2) (height 1689674, tx `c49ldufepx1QC3gZYt4WnMG1DsGc+SJkUb6MCvXxEm8=`) and bound to safe #3.

Safe #3 "Gnome Guild Treasury": 2-of-3 (deployer, owner2, Adena test account), funded with 25 GNOT. [View on gnoweb](https://onyx.testnets.gno.land/r/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/strongroom:safe/3)

| # | Proposal | Result |
|---|---|---|
| 1 | Allowance 5 GNOT per day | executed |
| 2 | `taproom/v2` action `set-special("Mushroom & thyme stew")` | redeemed by the taproom via `Consume` |
| 3 | Timelock 0 → 1 hour | executed (set last, so setup steps did not each wait an hour) |
| 4 | 2 GNOT "Brewer's invoice #12" | executed immediately, paid from the allowance |
| 5 | 12 GNOT "Q1 builder grants" | approved 2/2, waiting out the 1-hour timelock |
| 6 | 3 GNOT "New tankards for the hall" | 1/2, left open for the demo video |

Gas note: Onyx accepted 0.005 ugnot per gas unit (`-gas-fee 100000ugnot -gas-wanted 20000000`). The fee is charged in full, so the web app now sets the fee from the gas limit (0.15 GNOT per call) instead of a flat 1 GNOT. `CreateSafe`, the heaviest call, simulates at about 11.5M gas.
