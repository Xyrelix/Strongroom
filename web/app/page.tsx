"use client";

import { useCallback, useEffect, useState } from "react";
import { call, connect, deposit } from "../lib/adena";
import {
  GNOWEB, REALM, TAPROOM, ago, duration, getSafe, getTaproom, gnot, isAddress, listSafes, safesOf, short, toUgnot,
  type Proposal, type Safe, type Taproom,
} from "../lib/gno";

type Toast = { text: string; err?: boolean } | null;

// Routing via the hash keeps the site a static export: #/safe/3
const readRoute = () => {
  const m = typeof window !== "undefined" ? window.location.hash.match(/^#\/safe\/(\d+)/) : null;
  return m ? Number(m[1]) : 0;
};

export default function App() {
  const [addr, setAddr] = useState("");
  const [safeId, setSafeId] = useState(0);
  const [toast, setToast] = useState<Toast>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sync = () => setSafeId(readRoute());
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.err ? 8000 : 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // run wraps a wallet action: one at a time, errors surfaced as a toast.
  const run = useCallback(async (label: string, fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      setToast({ text: label });
    } catch (e) {
      setToast({ text: (e as Error).message, err: true });
    } finally {
      setBusy(false);
    }
  }, []);

  const onConnect = () => run("Wallet connected", async () => setAddr(await connect()));

  return (
    <div className="wrap">
      <header className="top">
        <a className="brand" href="#/">
          <VaultIcon /> Strongroom
        </a>
        <div className="row">
          <span className="chip net" title="Gno.land Onyx testnet (onyx-1)">Onyx testnet</span>
          {addr ? (
            <span className="chip mono" title={addr}>{short(addr)}</span>
          ) : (
            <button onClick={onConnect} disabled={busy}>Connect Adena</button>
          )}
        </div>
      </header>

      {safeId ? (
        <SafeView id={safeId} addr={addr} busy={busy} run={run} onConnect={onConnect} />
      ) : (
        <Home addr={addr} busy={busy} run={run} onConnect={onConnect} />
      )}

      <footer className="foot small muted">
        <span>Strongroom · built for the Gnome Tavern Hackathon</span>
        <span className="row">
          <a href={`${GNOWEB}/${REALM.replace("gno.land/", "")}`} target="_blank" rel="noreferrer">Realm on gnoweb</a>
          <a href={`${GNOWEB}/${TAPROOM.replace("gno.land/", "")}`} target="_blank" rel="noreferrer">Taproom</a>
          <a href="https://www.adena.app" target="_blank" rel="noreferrer">Get Adena</a>
        </span>
      </footer>

      {toast && <div className={`toast ${toast.err ? "err" : ""}`} role="status">{toast.text}</div>}
    </div>
  );
}

type Ctx = { addr: string; busy: boolean; run: (label: string, fn: () => Promise<unknown>) => Promise<void>; onConnect: () => void };

function Home({ addr, busy, run, onConnect }: Ctx) {
  const [mine, setMine] = useState<{ id: number; name: string; balance: number }[] | null>(null);
  const [name, setName] = useState("");
  const [owners, setOwners] = useState("");
  const [threshold, setThreshold] = useState(2);
  const [delay, setDelay] = useState(3600);
  const [openId, setOpenId] = useState("");

  const load = useCallback(() => {
    if (addr) safesOf(addr).then(setMine).catch(() => setMine([]));
  }, [addr]);
  useEffect(() => {
    load();
    if (addr && !owners) setOwners(addr + "\n");
  }, [addr, load]); // eslint-disable-line react-hooks/exhaustive-deps

  const ownerList = owners.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
  const bad = ownerList.filter((o) => !isAddress(o));
  const canCreate = addr && name.trim() && ownerList.length > 0 && !bad.length && threshold >= 1 && threshold <= ownerList.length;

  const create = () =>
    run("Safe created", async () => {
      await call(addr, "CreateSafe", [name.trim(), ownerList.join(","), threshold, delay]);
      setName("");
      load();
    });

  return (
    <>
      <h1>Treasuries that no single key controls.</h1>
      <p className="lede">
        A Strongroom safe has its own Gno.land address. Funds leave only when <b>k of n owners</b> approve and the{" "}
        <b>timelock</b> passes. Small spends can use a rolling allowance, and any realm can hand its admin powers to a safe.
      </p>

      <LiveOnOnyx />

      <div className="grid cols-2" style={{ marginTop: 28 }}>
        <section className="card">
          <h2>Your safes</h2>
          {!addr ? (
            <div className="empty">
              <p>Connect Adena on the Onyx testnet to see your safes.</p>
              <button onClick={onConnect} disabled={busy}>Connect Adena</button>
            </div>
          ) : mine === null ? (
            <div className="empty">Loading…</div>
          ) : mine.length === 0 ? (
            <div className="empty">You are not an owner of any safe yet.</div>
          ) : (
            <div className="grid">
              {mine.map((s) => (
                <a key={s.id} className="card link" href={`#/safe/${s.id}`} style={{ color: "inherit", textDecoration: "none" }}>
                  <div className="spread">
                    <b>{s.name}</b>
                    <span className="num">{gnot(s.balance)}</span>
                  </div>
                  <div className="muted small">Safe #{s.id}</div>
                </a>
              ))}
            </div>
          )}
          <label htmlFor="open">Open any safe by number</label>
          <div className="row">
            <input id="open" inputMode="numeric" value={openId} onChange={(e) => setOpenId(e.target.value.replace(/\D/g, ""))} style={{ flex: 1 }} />
            <button className="ghost" disabled={!openId} onClick={() => (window.location.hash = `#/safe/${openId}`)}>Open</button>
          </div>
        </section>

        <section className="card">
          <h2>Create a safe</h2>
          <label htmlFor="name">Name</label>
          <input id="name" value={name} maxLength={64} onChange={(e) => setName(e.target.value)} placeholder="Guild treasury" />
          <label htmlFor="owners">Owners (one address per line)</label>
          <textarea id="owners" value={owners} onChange={(e) => setOwners(e.target.value)} spellCheck={false} />
          {bad.length > 0 && <div className="small" style={{ color: "var(--red)" }}>Not a valid address: {bad[0]}</div>}
          <div className="grid cols-2">
            <div>
              <label htmlFor="th">Approvals needed</label>
              <select id="th" value={threshold} onChange={(e) => setThreshold(Number(e.target.value))}>
                {Array.from({ length: Math.max(ownerList.length, 1) }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n} of {Math.max(ownerList.length, 1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="delay">Timelock</label>
              <select id="delay" value={delay} onChange={(e) => setDelay(Number(e.target.value))}>
                <option value={0}>None</option>
                <option value={60}>1 minute (demo)</option>
                <option value={3600}>1 hour</option>
                <option value={86400}>1 day</option>
                <option value={259200}>3 days</option>
              </select>
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <button disabled={!canCreate || busy} onClick={create}>Create safe</button>
          </div>
        </section>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <h2>How it works</h2>
        <ol className="how">
          <li><b>Deposit</b>: send GNOT to the safe&apos;s address from any wallet. It is a normal chain address.</li>
          <li><b>Propose</b>: an owner proposes a transfer, an owner change, a policy change or a realm action. Proposing counts as approving.</li>
          <li><b>Approve</b>: once enough owners approve, the timelock starts. Owners can revoke or reject until it executes.</li>
          <li><b>Execute</b>: after the timelock, any owner executes. Transfers within the allowance skip the wait.</li>
          <li><b>Govern realms</b>: a realm calls <code>strongroom.Consume</code> to redeem an approved action. See the{" "}
            <a href={`${GNOWEB}/${TAPROOM.replace("gno.land/", "")}`} target="_blank" rel="noreferrer">taproom demo</a>.</li>
        </ol>
      </section>
    </>
  );
}

// LiveOnOnyx lets visitors browse real safes and the governed taproom
// without a wallet: everything here is read straight from the chain.
function LiveOnOnyx() {
  const [safes, setSafes] = useState<Safe[] | null>(null);
  const [tap, setTap] = useState<Taproom | null>(null);
  useEffect(() => {
    listSafes().then(setSafes).catch(() => setSafes([]));
    getTaproom().then(setTap).catch(() => setTap(null));
  }, []);

  return (
    <section>
      <div className="spread" style={{ marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>Live on Onyx</h2>
        <span className="muted small">read from the chain, no wallet needed</span>
      </div>
      <div className="grid cols-3">
        {tap && (
          <a className="card link feature" href={`${GNOWEB}/${TAPROOM.replace("gno.land/", "")}`} target="_blank" rel="noreferrer">
            <div className="kind">Governed realm</div>
            <b style={{ fontSize: 17 }}>The Taproom</b>
            <div className="muted small" style={{ margin: "6px 0 10px" }}>
              Its prices change only when safe #{tap.safeId} approves. No single key can edit it.
            </div>
            <div className="row small">
              <span className="chip">Ale {tap.price} GNOT</span>
              <span className="chip">{tap.special}</span>
            </div>
          </a>
        )}
        {safes === null && <div className="card empty">Loading safes…</div>}
        {safes?.map((s) => {
          const last = s.proposals[0];
          return (
            <a key={s.id} className="card link" href={`#/safe/${s.id}`}>
              <div className="spread">
                <span className="muted small">Safe #{s.id}</span>
                {tap?.safeId === s.id && <span className="chip brass">governs Taproom</span>}
              </div>
              <b style={{ fontSize: 17 }}>{s.name}</b>
              <div className="num" style={{ fontSize: 22, fontWeight: 700, margin: "4px 0" }}>{gnot(s.balance)}</div>
              <div className="muted small">
                {s.threshold} of {s.owners.length} · timelock {duration(s.delay)}
                {last && ` · last activity ${ago(last.done || last.created, s.now)}`}
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}

type Tab = "send" | "owners" | "policy" | "govern";

function SafeView({ id, addr, busy, run, onConnect }: Ctx & { id: number }) {
  const [safe, setSafe] = useState<Safe | null>(null);
  const [err, setErr] = useState("");
  const [skew, setSkew] = useState(0); // chain time minus local time
  const [tick, setTick] = useState(0);
  const [governs, setGoverns] = useState(false);
  useEffect(() => { getTaproom().then((t) => setGoverns(t.safeId === id)).catch(() => {}); }, [id]);

  const load = useCallback(() => {
    getSafe(id)
      .then((s) => {
        setSafe(s);
        setSkew(s.now - Math.floor(Date.now() / 1000));
        setErr("");
      })
      .catch((e: Error) => setErr(e.message.includes("not found") ? `Safe #${id} does not exist.` : e.message));
  }, [id]);

  useEffect(() => {
    load();
    const poll = setInterval(load, 8000);
    const clock = setInterval(() => setTick((t) => t + 1), 1000);
    return () => { clearInterval(poll); clearInterval(clock); };
  }, [load]);

  if (err) return <div className="card empty">{err} <a href="#/">Back</a></div>;
  if (!safe) return <div className="card empty">Loading safe #{id}…</div>;

  void tick; // re-render every second for countdowns
  const now = Math.floor(Date.now() / 1000) + skew;
  const isOwner = !!addr && safe.owners.includes(addr);
  const act = (label: string, func: string, args: (string | number)[], pkg?: string) =>
    run(label, async () => { await call(addr, func, args, pkg); load(); });

  const pending = safe.proposals.filter((p) => p.status === "pending");
  const history = safe.proposals.filter((p) => p.status !== "pending");

  return (
    <>
      <a href="#/" className="small">← All safes</a>
      <div className="grid cols-2" style={{ marginTop: 12 }}>
        <section className="card">
          <div className="muted small">Safe #{safe.id}</div>
          <h1 style={{ marginBottom: 2 }}>{safe.name}</h1>
          <div className="balance num">{gnot(safe.balance)}</div>
          <div className="chips">
            <span className="chip brass">{safe.threshold} of {safe.owners.length} approvals</span>
            <span className="chip">timelock {duration(safe.delay)}</span>
            {governs && (
              <a className="chip brass" href={`${GNOWEB}/${TAPROOM.replace("gno.land/", "")}`} target="_blank" rel="noreferrer">governs Taproom ↗</a>
            )}
            {safe.allowance > 0 && (
              <span className="chip">allowance {gnot(safe.remaining)} / {gnot(safe.allowance)} per {duration(safe.period)}</span>
            )}
          </div>
          <label>Safe address (send GNOT here)</label>
          <div className="row">
            <code style={{ wordBreak: "break-all", flex: 1 }}>{safe.address}</code>
            <button className="ghost" onClick={() => navigator.clipboard.writeText(safe.address)}>Copy</button>
          </div>
          <Deposit addr={addr} to={safe.address} busy={busy} run={run} onDone={load} onConnect={onConnect} />
          <p className="small muted" style={{ marginBottom: 0 }}>
            On-chain view:{" "}
            <a href={`${GNOWEB}/${REALM.replace("gno.land/", "")}:safe/${safe.id}`} target="_blank" rel="noreferrer">gnoweb</a>
          </p>
        </section>

        <section className="card">
          <h2>Owners</h2>
          {safe.owners.map((o) => (
            <div key={o} className="mono small" style={{ padding: "4px 0", wordBreak: "break-all" }}>
              {o} {o === addr && <span className="chip brass">you</span>}
            </div>
          ))}
          {isOwner ? (
            <ProposeForm safe={safe} addr={addr} busy={busy} act={act} />
          ) : (
            <p className="muted small" style={{ marginTop: 16 }}>
              {addr ? "You are not an owner of this safe; you can deposit but not propose." : "Connect an owner wallet to propose and approve."}
            </p>
          )}
        </section>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <h2>Pending ({pending.length})</h2>
        {pending.length === 0 && <div className="empty">Nothing waiting for approval.</div>}
        {pending.map((p) => (
          <ProposalRow key={p.id} p={p} safe={safe} addr={addr} isOwner={isOwner} now={now} busy={busy} act={act} />
        ))}
      </section>

      {history.length > 0 && (
        <section className="card" style={{ marginTop: 16 }}>
          <h2>History</h2>
          {history.map((p) => (
            <ProposalRow key={p.id} p={p} safe={safe} addr={addr} isOwner={false} now={now} busy={busy} act={act} />
          ))}
        </section>
      )}
    </>
  );
}

function Deposit({ addr, to, busy, run, onDone, onConnect }: { addr: string; to: string; busy: boolean; run: Ctx["run"]; onDone: () => void; onConnect: () => void }) {
  const [amt, setAmt] = useState("");
  const ugnot = toUgnot(amt);
  if (!addr) return <div style={{ marginTop: 14 }}><button className="ghost" onClick={onConnect}>Connect to deposit</button></div>;
  return (
    <div className="row" style={{ marginTop: 14 }}>
      <input aria-label="Deposit amount in GNOT" inputMode="decimal" placeholder="GNOT" value={amt}
        onChange={(e) => setAmt(e.target.value.replace(/[^\d.]/g, ""))} style={{ flex: 1 }} />
      <button disabled={busy || !(ugnot > 0)} onClick={() => run("Deposit sent", async () => { await deposit(addr, to, ugnot); setAmt(""); onDone(); })}>
        Deposit
      </button>
    </div>
  );
}

function ProposeForm({ safe, addr, busy, act }: { safe: Safe; addr: string; busy: boolean; act: (l: string, f: string, a: (string | number)[], pkg?: string) => Promise<void> }) {
  const [tab, setTab] = useState<Tab>("send");
  const [to, setTo] = useState("");
  const [amt, setAmt] = useState("");
  const [memo, setMemo] = useState("");
  const [num, setNum] = useState("");
  const [period, setPeriod] = useState(86400);
  const [target, setTarget] = useState(TAPROOM);
  const [action, setAction] = useState("set-price");
  const [arg, setArg] = useState("");

  const sid = safe.id;
  const submit = (func: string, args: (string | number)[]) => act("Proposal created", func, args);

  return (
    <div style={{ marginTop: 18 }}>
      <h2>New proposal</h2>
      <div className="tabs" role="tablist">
        {(["send", "owners", "policy", "govern"] as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
            {{ send: "Send", owners: "Owners", policy: "Policy", govern: "Govern a realm" }[t]}
          </button>
        ))}
      </div>

      {tab === "send" && (
        <>
          <label>Recipient</label>
          <input className="mono" value={to} onChange={(e) => setTo(e.target.value.trim())} placeholder="g1…" />
          <label>Amount (GNOT)</label>
          <input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^\d.]/g, ""))} />
          {toUgnot(amt) > safe.balance && <div className="small" style={{ color: "var(--red)" }}>More than the safe holds.</div>}
          {toUgnot(amt) > 0 && toUgnot(amt) <= safe.remaining && <div className="small muted">Fits the allowance: executes without the timelock once approved.</div>}
          <label>Memo</label>
          <input value={memo} maxLength={280} onChange={(e) => setMemo(e.target.value)} />
          <button style={{ marginTop: 14 }} disabled={busy || !isAddress(to) || !(toUgnot(amt) > 0)}
            onClick={() => submit("ProposeTransfer", [sid, to, toUgnot(amt), memo])}>Propose transfer</button>
        </>
      )}

      {tab === "owners" && (
        <>
          <label>Address</label>
          <input className="mono" value={to} onChange={(e) => setTo(e.target.value.trim())} placeholder="g1…" />
          <div className="row" style={{ marginTop: 14 }}>
            <button disabled={busy || !isAddress(to) || safe.owners.includes(to)} onClick={() => submit("ProposeAddOwner", [sid, to, memo])}>Propose add</button>
            <button className="danger" disabled={busy || !safe.owners.includes(to)} onClick={() => submit("ProposeRemoveOwner", [sid, to, memo])}>Propose remove</button>
          </div>
          <label>Approvals needed</label>
          <div className="row">
            <select value={num || safe.threshold} onChange={(e) => setNum(e.target.value)} style={{ flex: 1 }}>
              {safe.owners.map((_, i) => <option key={i} value={i + 1}>{i + 1} of {safe.owners.length}</option>)}
            </select>
            <button className="ghost" disabled={busy || !num || Number(num) === safe.threshold} onClick={() => submit("ProposeThreshold", [sid, num, memo])}>Propose</button>
          </div>
        </>
      )}

      {tab === "policy" && (
        <>
          <label>Timelock (seconds)</label>
          <div className="row">
            <input inputMode="numeric" value={num} placeholder={String(safe.delay)} onChange={(e) => setNum(e.target.value.replace(/\D/g, ""))} style={{ flex: 1 }} />
            <button className="ghost" disabled={busy || num === ""} onClick={() => submit("ProposeDelay", [sid, num, memo])}>Propose</button>
          </div>
          <label>Allowance: GNOT that may skip the timelock per period</label>
          <div className="row">
            <input inputMode="decimal" value={amt} placeholder="0 turns it off" onChange={(e) => setAmt(e.target.value.replace(/[^\d.]/g, ""))} style={{ flex: 1 }} />
            <select value={period} onChange={(e) => setPeriod(Number(e.target.value))} style={{ width: 130 }}>
              <option value={3600}>per hour</option>
              <option value={86400}>per day</option>
              <option value={604800}>per week</option>
            </select>
            <button className="ghost" disabled={busy || amt === ""} onClick={() => submit("ProposeAllowance", [sid, toUgnot(amt), period, memo])}>Propose</button>
          </div>
        </>
      )}

      {tab === "govern" && (
        <>
          <p className="small muted">Authorize a realm to run one admin action. The realm redeems it by calling <code>strongroom.Consume</code>.</p>
          <label>Realm path</label>
          <input className="mono" value={target} onChange={(e) => setTarget(e.target.value.trim())} />
          <div className="grid cols-2">
            <div>
              <label>Action</label>
              <input value={action} onChange={(e) => setAction(e.target.value.trim())} />
            </div>
            <div>
              <label>Argument</label>
              <input value={arg} onChange={(e) => setArg(e.target.value)} placeholder={action === "set-price" ? "7" : ""} />
            </div>
          </div>
          <button style={{ marginTop: 14 }} disabled={busy || !target || !action} onClick={() => submit("ProposeAction", [sid, target, action, arg, memo])}>
            Propose action
          </button>
        </>
      )}
    </div>
  );
}

function ProposalRow({ p, safe, addr, isOwner, now, busy, act }: {
  p: Proposal; safe: Safe; addr: string; isOwner: boolean; now: number; busy: boolean;
  act: (l: string, f: string, a: (string | number)[], pkg?: string) => Promise<void>;
}) {
  const approved = p.approvals.filter((a) => safe.owners.includes(a)).length;
  const mine = p.approvals.includes(addr);
  const fast = p.kind === "transfer" && safe.allowance > 0 && p.amount <= safe.remaining;
  const ready = p.status === "pending" && p.readyAt > 0 && (now >= p.readyAt || fast);
  const left = p.readyAt > 0 ? p.readyAt - now : 0;

  let statusText = p.status as string;
  let statusCls = p.status as string;
  if (p.status === "pending") {
    if (p.readyAt === 0) { statusText = `needs ${safe.threshold - approved} more`; statusCls = "wait"; }
    else if (ready) { statusText = fast && left > 0 ? "ready (allowance)" : "ready"; statusCls = "ready"; }
    else { statusText = `unlocks in ${duration(left)}`; statusCls = "wait"; }
  }

  return (
    <div className="prop">
      <div className="spread">
        <div>
          <span className="kind">#{p.id} · {p.kind.replace("-", " ")}</span>
          <div style={{ marginTop: 2 }}>{describe(p)}</div>
          {p.memo && <div className="muted small">“{p.memo}”</div>}
          <div className="muted small">
            by <span className="mono">{short(p.proposer)}</span> · {p.status === "pending" ? `proposed ${ago(p.created, now)}` : `${p.status} ${ago(p.done, now)}`}
            {p.fast && " · paid from allowance"}
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div className="dots" aria-label={`${approved} of ${safe.threshold} approvals`}>
            {Array.from({ length: safe.threshold }, (_, i) => <span key={i} className={`dot ${i < approved ? "on" : ""}`} />)}
          </div>
          <div className={`status ${statusCls}`}>{statusText}</div>
        </div>
      </div>
      {isOwner && p.status === "pending" && (
        <div className="row" style={{ marginTop: 10 }}>
          {!mine && <button disabled={busy} onClick={() => act("Approved", "Approve", [safe.id, p.id])}>Approve</button>}
          {mine && <button className="ghost" disabled={busy} onClick={() => act("Approval revoked", "Revoke", [safe.id, p.id])}>Revoke</button>}
          {!p.rejects.includes(addr) && <button className="ghost" disabled={busy} onClick={() => act("Rejected", "Reject", [safe.id, p.id])}>Reject</button>}
          {p.kind !== "action" && <button disabled={busy || !ready} onClick={() => act("Executed", "Execute", [safe.id, p.id])}>Execute</button>}
          {p.kind === "action" && ready && p.target.endsWith("/taproom") && (
            <button disabled={busy} onClick={() => act("Applied in the taproom", p.action === "set-price" ? "SetPrice" : "SetSpecial", [p.id], TAPROOM)}
              title="The taproom redeems this approval">
              Apply in taproom
            </button>
          )}
          {p.proposer === addr && <button className="danger" disabled={busy} onClick={() => act("Cancelled", "Cancel", [safe.id, p.id])}>Cancel</button>}
        </div>
      )}
    </div>
  );
}

function describe(p: Proposal): string {
  switch (p.kind) {
    case "transfer": return `Send ${gnot(p.amount)} to ${short(p.to)}`;
    case "add-owner": return `Add owner ${short(p.to)}`;
    case "remove-owner": return `Remove owner ${short(p.to)}`;
    case "set-threshold": return `Require ${p.value} approvals`;
    case "set-delay": return `Set timelock to ${duration(p.value)}`;
    case "set-allowance": return p.amount ? `Allow ${gnot(p.amount)} per ${duration(p.value)} without timelock` : "Turn off the allowance";
    case "action": return `${p.action}(${p.arg}) on ${p.target.split("/").slice(-1)[0]}`;
  }
}

function VaultIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 8.5v-1M12 16.5v-1M15.5 12h1M7.5 12h1" />
    </svg>
  );
}
