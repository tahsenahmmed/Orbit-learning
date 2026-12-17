/**
 * Migration bridge: the proven vanilla workspace remains the source of truth
 * while its modules are moved into React one at a time.
 *
 * This page is intentionally not published yet. The production Pages workflow
 * continues to serve the existing root index.html until parity checks pass.
 */
export default function HomePage() {
  return (
    <main className="migration-shell">
      <iframe
        className="legacy-workspace"
        src="https://tahsenahmmed.github.io/Orbit-learning/"
        title="ORBIT current workspace"
        allow="fullscreen"
      />
    </main>
  );
}
