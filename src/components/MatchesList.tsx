import type { Match } from "@/lib/types";

function timeAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export function MatchesList({ matches, loading }: { matches: Match[]; loading: boolean }) {
  if (loading) return <p className="muted center pad">Loading matches…</p>;

  if (matches.length === 0) {
    return (
      <div className="empty">
        <div className="empty-icon" aria-hidden="true">
          ♡
        </div>
        <h2>No matches yet</h2>
        <p>When someone you like likes you back, they&apos;ll show up here.</p>
      </div>
    );
  }

  return (
    <ul className="matches">
      {matches.map((m) => (
        <li key={m.profile.id} className="match-row">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={m.profile.photo} alt="" className="match-row-photo" />
          <div className="match-row-text">
            <strong>
              {m.profile.name}, {m.profile.age}
            </strong>
            <span className="muted">{m.profile.location}</span>
          </div>
          <span className="muted small">{timeAgo(m.matchedAt)}</span>
        </li>
      ))}
    </ul>
  );
}
