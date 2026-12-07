"use client";

import { useEffect, useRef, useState } from "react";
import { GNOWEB, REALM, TAPROOM, ago, duration, getTaproom, gnot, listSafes, short, type Safe, type Taproom } from "../lib/gno";

const gnoweb = (pkg: string) => `${GNOWEB}/${pkg.replace("gno.land/", "")}`;

// useReveal fades sections in as they scroll into view.
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll(".reveal:not(.in)");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))),
      { threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  });
}

export function useChain() {
  const [safes, setSafes] = useState<Safe[] | null>(null);
  const [tap, setTap] = useState<Taproom | null>(null);
  useEffect(() => {
    listSafes(0).then(setSafes).catch(() => setSafes([]));
    getTaproom().then(setTap).catch(() => setTap(null));
  }, []);
  return { safes, tap };
}

export default function Landing() {
  const { safes, tap } = useChain();
  useReveal();

  const secured = safes?.reduce((n, s) => n + s.balance, 0) ?? 0;
  const executed = safes?.reduce((n, s) => n + s.proposals.filter((p) => p.status === "executed").length, 0) ?? 0;
  const showcase = safes?.find((s) => s.id === tap?.safeId) ?? safes?.[0];

  return (
    <>
      <section className="hero">
        <div className="gridbg" />
        <div className="aura" />
        <Dial />
        <div className="eyebrow" style={{ marginTop: 26 }}>Multisig treasuries for Gno.land</div>
        <h1 className="display">
          Treasuries <span className="gold">no single key</span> controls.
        </h1>
        <p className="lede">
          Every safe has its own on-chain address. Funds move only when <b>k of n owners</b> approve and a <b>timelock</b> passes,
          and any realm can hand its admin powers to a safe with one call.
        </p>
        <div className="row" style={{ justifyContent: "center" }}>
          <a className="btn lg" href="#/app">Launch app →</a>
          <a className="btn ghost lg" href="#live" onClick={scrollTo("live")}>See it live</a>
        </div>

        <div className="stats reveal">
          <div className="stat"><b className="num">{safes ? gnot(secured).replace(" GNOT", "") : "–"}</b><span>GNOT secured on Onyx</span></div>
          <div className="stat"><b className="num">{safes ? safes.length : "–"}</b><span>live safes</span></div>
          <div className="stat"><b className="num">{safes ? executed : "–"}</b><span>proposals executed on-chain</span></div>
        </div>

        {showcase && (
          <div className="frame reveal" style={{ textAlign: "left" }}>
            <div className="frame-inner">
              <div className="frame-bar"><i /><i /><i /><span>{gnoweb(REALM)}:safe/{showcase.id}</span></div>
              <ShowcaseSafe s={showcase} governs={tap?.safeId === showcase.id} />
            </div>
          </div>
        )}
      </section>

      <section className="section" id="how">
        <div className="section-head reveal">
          <div className="eyebrow">How it works</div>
          <h2>Four guarantees, enforced by the realm</h2>
          <p>No backend and no admin key. The rules live in an importable Gno package and are checked on every call.</p>
        </div>
        <div className="grid cols-4">
          {FEATURES.map((f, i) => (
            <div key={f.title} className="card feat reveal" style={{ transitionDelay: `${i * 80}ms` }}>
              <div className="icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="grid cols-2" style={{ alignItems: "center", gap: 40 }}>
          <div className="reveal">
            <div className="eyebrow">Govern any realm</div>
            <h2 className="display" style={{ fontSize: "clamp(28px, 4vw, 42px)", lineHeight: 1.08, margin: "12px 0 14px" }}>
              Replace your admin key with one line.
            </h2>
            <p className="muted">
              Your realm asks the safe for permission. <code>Consume</code> passes only for an approved, unlocked proposal made out to
              your realm&apos;s path and this exact action, and it works once.
            </p>
            {tap && (
              <a className="card link feature" href={gnoweb(TAPROOM)} target="_blank" rel="noreferrer" style={{ marginTop: 22 }}>
                <div className="spread">
                  <span className="kind">Live example</span>
                  <span className="chip brass">governed by safe #{tap.safeId}</span>
                </div>
                <b style={{ fontSize: 18, display: "block", margin: "8px 0 4px" }}>The Taproom ↗</b>
                <div className="row small" style={{ marginTop: 8 }}>
                  <span className="chip">Ale {tap.price} GNOT</span>
                  <span className="chip">Special: {tap.special}</span>
                </div>
              </a>
            )}
          </div>
          <pre className="code reveal" aria-label="Gno code example">
            <span className="c">{"// taproom.gno"}</span>{"\n"}
            <span className="k">func</span> <span className="f">SetPrice</span>(cur realm, proposalID uint64) {"{"}{"\n"}
            {"    "}arg := strongroom.<span className="f">Consume</span>({"\n"}
            {"        "}cross(cur), councilSafe, proposalID, <span className="s">&quot;set-price&quot;</span>,{"\n"}
            {"    "}){"\n"}
            {"    "}price = mustParse(arg){"\n"}
            {"}"}{"\n\n"}
            <span className="c">{"// before: if caller != admin { panic(...) }"}</span>
          </pre>
        </div>
      </section>

      <section className="section" id="live">
        <div className="section-head reveal">
          <div className="eyebrow">Live on Onyx</div>
          <h2>Real safes, read straight from the chain</h2>
          <p>Open any safe to see its owners, balance and full proposal history. No wallet needed.</p>
        </div>
        <div className="grid cols-3">
          {safes === null && <div className="card empty">Loading safes…</div>}
          {safes?.map((s) => <SafeCard key={s.id} s={s} governs={tap?.safeId === s.id} />)}
        </div>
      </section>

      <section className="section reveal">
        <div className="cta">
          <h2 className="display">Put your treasury in a strongroom.</h2>
          <p className="muted" style={{ marginBottom: 26 }}>Create a safe in under a minute with the Adena wallet on the Onyx testnet.</p>
          <div className="row" style={{ justifyContent: "center" }}>
            <a className="btn lg" href="#/app">Launch app →</a>
            <a className="btn ghost lg" href="https://www.adena.app" target="_blank" rel="noreferrer">Get Adena</a>
          </div>
        </div>
      </section>
    </>
  );
}

export function SafeCard({ s, governs }: { s: Safe; governs?: boolean }) {
  const last = s.proposals[0];
  return (
    <a className="card link reveal" href={`#/safe/${s.id}`}>
      <div className="spread">
        <span className="kind">Safe #{s.id}</span>
        {governs && <span className="chip brass">governs Taproom</span>}
      </div>
      <b style={{ fontSize: 18, display: "block", marginTop: 8 }}>{s.name}</b>
      <div className="balance num" style={{ fontSize: 30, margin: "6px 0 8px" }}>{gnot(s.balance)}</div>
      <div className="muted small">
        {s.threshold} of {s.owners.length} · timelock {duration(s.delay)}
        {last && ` · active ${ago(last.done || last.created, s.now)}`}
      </div>
    </a>
  );
}

function ShowcaseSafe({ s, governs }: { s: Safe; governs: boolean }) {
  return (
    <div className="frame-body grid cols-2" style={{ gap: 28 }}>
      <div>
        <div className="kind">Safe #{s.id}</div>
        <div className="display" style={{ fontSize: 26, fontWeight: 700, margin: "6px 0 2px" }}>{s.name}</div>
        <div className="balance num gold">{gnot(s.balance)}</div>
        <div className="chips">
          <span className="chip brass">{s.threshold} of {s.owners.length} approvals</span>
          <span className="chip">timelock {duration(s.delay)}</span>
          {governs && <span className="chip brass">governs Taproom</span>}
        </div>
        <div className="small faint" style={{ marginTop: 16 }}>Owners</div>
        {s.owners.map((o) => <div key={o} className="mono small muted">{short(o)}</div>)}
      </div>
      <div>
        <div className="small faint" style={{ marginBottom: 6 }}>Recent proposals</div>
        {s.proposals.slice(0, 3).map((p) => (
          <div key={p.id} className="prop" style={{ padding: "12px 0" }}>
            <div className="spread">
              <span className="kind">#{p.id} · {p.kind.replace("-", " ")}</span>
              <span className="dots">
                {Array.from({ length: s.threshold }, (_, i) => <span key={i} className={`dot ${i < p.approvals.length ? "on" : ""}`} />)}
              </span>
            </div>
            <div className="spread small" style={{ marginTop: 4 }}>
              <span>{p.kind === "transfer" ? `Send ${gnot(p.amount)}` : p.kind === "action" ? `${p.action}(${p.arg})` : p.kind}</span>
              <span className={`status ${p.status}`}>{p.status}</span>
            </div>
          </div>
        ))}
        <a className="btn ghost" href={`#/safe/${s.id}`} style={{ marginTop: 10 }}>Open safe →</a>
      </div>
    </div>
  );
}

function scrollTo(id: string) {
  return (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };
}

function Dial() {
  const ticks = Array.from({ length: 60 }, (_, i) => i);
  return (
    <svg className="dial" viewBox="0 0 120 120" aria-hidden>
      <g className="ring" fill="none" stroke="currentColor">
        <circle cx="60" cy="60" r="56" strokeWidth="1" opacity=".5" />
        {ticks.map((i) => (
          <line key={i} x1="60" y1="6" x2="60" y2={i % 5 ? 10 : 14} strokeWidth={i % 5 ? 0.8 : 1.6} transform={`rotate(${i * 6} 60 60)`} opacity={i % 5 ? 0.5 : 1} />
        ))}
      </g>
      <g className="ring2" fill="none" stroke="currentColor">
        <circle cx="60" cy="60" r="38" strokeWidth="1.4" strokeDasharray="3 5" opacity=".7" />
      </g>
      <circle cx="60" cy="60" r="24" fill="rgba(226,178,90,.08)" stroke="currentColor" strokeWidth="2" />
      <path d="M60 44v8M60 68v8M44 60h8M68 60h8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="60" cy="60" r="5" fill="currentColor" />
    </svg>
  );
}

const FEATURES = [
  {
    title: "k-of-n approval",
    body: "Owners propose, approve, revoke and reject. Nothing moves until the threshold is met.",
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 19c.6-3 3-5 6-5s5.4 2 6 5M15 14.5c2.6.2 4.4 1.8 5 4.5" /></svg>,
  },
  {
    title: "Timelock veto window",
    body: "Approved proposals wait out a delay, so a stolen key can't drain the safe before others react.",
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M9 2h6" /></svg>,
  },
  {
    title: "Rolling allowance",
    body: "Small, approved payments within the daily or weekly allowance skip the wait.",
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>,
  },
  {
    title: "Realm governance",
    body: "Hand any realm's admin functions to a safe. Each approval works once, for one action.",
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3 4 7v5c0 5 3.5 8 8 9 4.5-1 8-4 8-9V7z" /><path d="m9 12 2 2 4-4" /></svg>,
  },
];
