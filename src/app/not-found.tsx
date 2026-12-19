import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found">
      <p className="mono not-found__kicker"><i className="cue-dot" aria-hidden="true" /> Signal lost · 404</p>
      <h1 className="display">This channel<br />is off air.</h1>
      <p>The page you asked for is not here. The broadcast continues on the homepage, in the music catalogue and on the video wall.</p>
      <div className="not-found__actions">
        <Link href="/" className="btn btn--lime">Back to the homepage</Link>
        <Link href="/music" className="btn btn--ghost-light">Browse music</Link>
      </div>
    </main>
  );
}
