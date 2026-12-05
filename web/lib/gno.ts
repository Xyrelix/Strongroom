// Chain access: reads go straight to the Onyx RPC, writes go through Adena.

export const CHAIN_ID = "onyx-1";
export const RPC = "https://rpc.onyx.testnets.gno.land:443";
export const GNOWEB = "https://onyx.testnets.gno.land";
export const NS = "g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew";
export const REALM = `gno.land/r/${NS}/strongroom`;
export const TAPROOM = `gno.land/r/${NS}/taproom`;

export type Proposal = {
  id: number;
  kind: "transfer" | "add-owner" | "remove-owner" | "set-threshold" | "set-delay" | "set-allowance" | "action";
  status: "pending" | "executed" | "rejected" | "cancelled";
  state: string;
  proposer: string;
  to: string;
  amount: number;
  value: number;
  target: string;
  action: string;
  arg: string;
  memo: string;
  approvals: string[];
  rejects: string[];
  created: number;
  readyAt: number;
  fast: boolean;
  done: number;
};

export type Safe = {
  id: number;
  name: string;
  address: string;
  balance: number;
  threshold: number;
  delay: number;
  allowance: number;
  period: number;
  remaining: number;
  now: number;
  owners: string[];
  proposals: Proposal[];
};

async function abci(path: string, data: string): Promise<string> {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "abci_query", params: { path, data: btoa(data) } }),
  });
  const body = await res.json();
  const r = body?.result?.response?.ResponseBase;
  if (!r) throw new Error("RPC error");
  if (r.Error) throw new Error(r.Log || "query failed");
  return new TextDecoder().decode(Uint8Array.from(atob(r.Data ?? ""), (c) => c.charCodeAt(0)));
}

// qeval returns e.g. `("{\"id\":1}" string)`; unwrap the Go-quoted string.
export async function evalString(expr: string): Promise<string> {
  const out = await abci("vm/qeval", `${REALM}.${expr}`);
  const m = out.match(/^\("([\s\S]*)" string\)\s*$/);
  if (!m) throw new Error(out);
  return JSON.parse(`"${m[1]}"`);
}

export const getSafe = async (id: number) => JSON.parse(await evalString(`SafeJSON(${id}, 50)`)) as Safe;

export const safesOf = async (addr: string) =>
  JSON.parse(await evalString(`SafesOf("${addr}")`)) as { id: number; name: string; balance: number }[];

export async function walletBalance(addr: string): Promise<number> {
  const out = await abci(`bank/balances/${addr}`, "");
  const m = out.match(/(\d+)ugnot/);
  return m ? Number(m[1]) : 0;
}

export const isAddress = (s: string) => /^g1[02-9ac-hj-np-z]{38}$/.test(s.trim());

export const gnot = (ugnot: number) =>
  (ugnot / 1e6).toLocaleString(undefined, { maximumFractionDigits: 6 }) + " GNOT";

export const toUgnot = (gnotStr: string) => Math.round(Number(gnotStr) * 1e6);

export function duration(sec: number): string {
  if (sec <= 0) return "none";
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return [d && `${d}d`, h && `${h}h`, m && `${m}m`, !d && !h && s && `${s}s`].filter(Boolean).join(" ");
}

export const short = (a: string) => (a.length > 14 ? `${a.slice(0, 8)}…${a.slice(-5)}` : a);
