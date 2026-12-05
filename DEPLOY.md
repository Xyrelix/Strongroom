# Deployment record: Onyx testnet (`onyx-1`)

Deployed 2026-12-05 with `scripts/deploy.sh` from deployer `g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew` (testnet-only key, faucet funds).
Each package was submitted with `addpkg`, sat `inert` for ~20-40s, then was auto-enabled (`vm/qpkgmeta_json` status `live`).

| Package | Height | Tx hash |
|---|---|---|
| [`p/.../strongroom/multisig`](https://onyx.testnets.gno.land/p/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/strongroom/multisig) | 1639332 | `AfudPw0jKenA7kcC7Uzwi5qL59woycFIQ16LiSGD7uc=` |
| [`r/.../strongroom`](https://onyx.testnets.gno.land/r/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/strongroom) | 1639347 | `0f323NiHEqnBjcKChHdyyAXGKHyRvEK4jEOTmeWwLPw=` |
| [`r/.../taproom`](https://onyx.testnets.gno.land/r/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/taproom) | 1639369 | `XvKixbhvqMPOX14TGcttg9kezzFPbcJHNooooNMcJgM=` |

Cost: the multisig package took 4.23 GNOT (gas fee + storage deposit). The three deploys plus the smoke-test transactions below took about 19 GNOT in total.
