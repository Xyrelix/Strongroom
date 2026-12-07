import { Mark } from "./logo";

// NotFoundView is the one dead-end page: unknown paths (Next's 404.html),
// unknown in-app routes (#/...) and safes that don't exist.
export function NotFoundView({ title = "This vault is sealed.", detail }: { title?: string; detail?: string }) {
  return (
    <section className="hero lost">
      <div className="gridbg" />
      <div className="aura" />
      <div className="lost-mark">
        <Mark size={88} />
      </div>
      <div className="lost-code gold">404</div>
      <h1 className="display lost-title">{title}</h1>
      <p className="lede">{detail ?? "There's nothing behind this door. The link may be broken, or the page never existed."}</p>
      <div className="row" style={{ justifyContent: "center" }}>
        <a className="btn lg" href="/#/">Back to overview</a>
        <a className="btn ghost lg" href="/#/app">Open the app</a>
      </div>
    </section>
  );
}

export default function NotFound() {
  return (
    <div className="wrap">
      <header className="top">
        <a className="brand" href="/#/">
          <Mark size={26} ticks={false} /> Strongroom
        </a>
      </header>
      <NotFoundView />
    </div>
  );
}
