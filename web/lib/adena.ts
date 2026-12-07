import { CHAIN_ID, REALM, RPC } from "./gno";

type AdenaResponse = { status: "success" | "failure"; message?: string; type?: string; data?: any };

declare global {
  interface Window {
    adena?: {
      AddEstablish(name: string): Promise<AdenaResponse>;
      GetAccount(): Promise<AdenaResponse>;
      SwitchNetwork(chainId: string): Promise<AdenaResponse>;
      AddNetwork(n: { chainId: string; chainName: string; rpcUrl: string }): Promise<AdenaResponse>;
      DoContract(tx: object): Promise<AdenaResponse>;
    };
  }
}

const wallet = () => {
  if (!window.adena) throw new Error("Adena wallet not found. Install it from adena.app, unlock it and reload.");
  return window.adena;
};

// The extension can inject window.adena after the page loads; wait up to 3s.
async function waitForWallet() {
  for (let i = 0; i < 30 && !window.adena; i++) await new Promise((r) => setTimeout(r, 100));
  return wallet();
}

// connect returns the active address, switching Adena to Onyx if needed.
export async function connect(): Promise<string> {
  const a = await waitForWallet();
  await a.AddEstablish("Strongroom");
  let acc = await a.GetAccount();
  if (acc.status !== "success") throw new Error(acc.message || "Could not read the Adena account");
  if (acc.data?.chainId !== CHAIN_ID) {
    let sw = await a.SwitchNetwork(CHAIN_ID);
    if (sw.status !== "success") {
      // Older Adena builds may not know Onyx yet: add it, then switch.
      await a.AddNetwork({ chainId: CHAIN_ID, chainName: "Gno.land Onyx", rpcUrl: RPC });
      sw = await a.SwitchNetwork(CHAIN_ID);
    }
    if (sw.status !== "success") throw new Error(`Switch Adena to the ${CHAIN_ID} network and try again`);
    acc = await a.GetAccount();
  }
  return acc.data.address as string;
}

// Onyx accepts 0.005 ugnot per unit of gas (verified on chain); the fee is
// charged in full, so keep gasWanted close to real usage (~7M for a vote).
const GAS_PRICE = 0.005;

async function broadcast(messages: object[], gasWanted: number): Promise<string> {
  const gasFee = Math.ceil(gasWanted * GAS_PRICE);
  const res = await wallet().DoContract({ messages, gasFee, gasWanted, memo: "" });
  if (res.status !== "success") throw new Error(res.message || res.type || "Transaction failed");
  return res.data?.hash ?? "";
}

// call runs a Strongroom realm function. Args are passed as strings, the
// way the chain expects them for MsgCall.
export const call = (caller: string, func: string, args: (string | number)[], pkg = REALM) =>
  broadcast(
    [{ type: "/vm.m_call", value: { caller, send: "", pkg_path: pkg, func, args: args.map(String) } }],
    30_000_000,
  );

// deposit is a plain bank send to the safe's own address.
export const deposit = (from: string, to: string, ugnot: number) =>
  broadcast([{ type: "/bank.MsgSend", value: { from_address: from, to_address: to, amount: `${ugnot}ugnot` } }], 2_000_000);
