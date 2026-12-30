import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found">
      <p className="mono not-found__kicker"><i className="cue-dot" aria-hidden="true" /> 404 · Page not found</p>
      <h1 className="display">This page<br />is not here.</h1>
      <p>The page you asked for does not exist. Go back to the homepage, or browse the music catalogue and the video library.</p>
      <div className="not-found__actions">
        <Link href="/" className="btn btn--lime">Back to the homepage</Link>
        <Link href="/music" className="btn btn--ghost-light">Browse music</Link>
      </div>
    </main>
  );
}
