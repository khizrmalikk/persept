// Shared empty / not-connected states. Every screen explains what will appear and
// where it comes from, so a blank repo reads as "nothing yet", not "broken".

export function Empty({ line }: { line: string }) {
  return <p className="percy-empty">{line}</p>;
}

export function NotConnected({ what }: { what: string }) {
  return (
    <div className="percy-page">
      <section className="percy-card">
        <div className="percy-card-head">
          <h2>Not connected</h2>
        </div>
        <p className="percy-empty">
          {what} will appear here once the portal is connected to Percy’s repo.
          Set PERCY_GITHUB_TOKEN (and PERCY_REPO) to switch it on.
        </p>
      </section>
    </div>
  );
}
