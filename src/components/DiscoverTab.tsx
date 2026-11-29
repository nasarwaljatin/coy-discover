"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import type { Match, Profile, SwipeAction } from "@/lib/types";
import { MatchModal } from "./MatchModal";
import { MatchesList } from "./MatchesList";
import { BackCard, SwipeCard, type SwipeCardHandle } from "./SwipeCard";

type View = "swipe" | "matches";
type Toast = { id: number; text: string; kind: "like" | "pass" | "error" };

export function DiscoverTab() {
  const [view, setView] = useState<View>("swipe");
  const [feed, setFeed] = useState<Profile[] | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [matchesLoading, setMatchesLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [newMatch, setNewMatch] = useState<Match | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const cardRef = useRef<SwipeCardHandle>(null);
  const busy = useRef(false);

  const showToast = useCallback((text: string, kind: Toast["kind"]) => {
    setToast({ id: Date.now(), text, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 1400);
    return () => clearTimeout(t);
  }, [toast]);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [f, m] = await Promise.all([api.feed(), api.matches()]);
      setFeed(f);
      setMatches(m);
    } catch {
      setLoadError("Couldn't load profiles. Check your connection and try again.");
    } finally {
      setMatchesLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const closeMatch = useCallback(() => setNewMatch(null), []);
  const openMatches = useCallback(() => {
    setNewMatch(null);
    setView("matches");
  }, []);

  const top = feed?.[0];
  const next = feed?.[1];

  // Called once the card has finished flying off screen.
  const handleSwiped = useCallback(
    async (profile: Profile, action: SwipeAction) => {
      setFeed((f) => (f ? f.filter((p) => p.id !== profile.id) : f));
      busy.current = false; // the next card can be swiped while this one saves
      showToast(action === "like" ? `You liked ${profile.name}` : "Passed", action);
      try {
        const result = await api.swipe(profile.id, action);
        if (result.matched) {
          setMatches((m) => [result.match, ...m.filter((x) => x.profile.id !== profile.id)]);
          setNewMatch(result.match);
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) return; // already recorded
        // Put the card back so the swipe can be retried.
        setFeed((f) => (f && !f.some((p) => p.id === profile.id) ? [profile, ...f] : f));
        showToast("Swipe didn't save. Try again.", "error");
      }
    },
    [showToast],
  );

  const swipeTop = useCallback((action: SwipeAction) => {
    if (busy.current || !cardRef.current) return;
    busy.current = true;
    cardRef.current.swipe(action);
  }, []);

  // Keyboard support on desktop: ← pass, → like.
  useEffect(() => {
    if (view !== "swipe" || newMatch) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") swipeTop("like");
      if (e.key === "ArrowLeft") swipeTop("pass");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, newMatch, swipeTop]);

  async function resetDemo() {
    await api.reset();
    setFeed(null);
    setMatchesLoading(true);
    await load();
  }

  return (
    <section className="discover" aria-label="Discover">
      <header className="discover-header">
        <h1 className="logo">coy</h1>
        <div className="segmented" role="tablist" aria-label="Discover views">
          <button role="tab" aria-selected={view === "swipe"} onClick={() => setView("swipe")}>
            Discover
          </button>
          <button role="tab" aria-selected={view === "matches"} onClick={() => setView("matches")}>
            Matches{matches.length > 0 && <span className="badge">{matches.length}</span>}
          </button>
        </div>
      </header>

      {view === "matches" ? (
        <MatchesList matches={matches} loading={matchesLoading} />
      ) : loadError ? (
        <div className="empty">
          <h2>Something went wrong</h2>
          <p>{loadError}</p>
          <button className="btn btn-primary" onClick={load}>
            Retry
          </button>
        </div>
      ) : feed === null ? (
        <div className="deck">
          <div className="card card-skeleton" aria-label="Loading profiles" />
        </div>
      ) : !top ? (
        <div className="empty">
          <div className="empty-icon" aria-hidden="true">
            ✓
          </div>
          <h2>You&apos;re all caught up</h2>
          <p>You&apos;ve seen everyone for now. Check back later for new people.</p>
          <button className="btn btn-primary" onClick={() => setView("matches")}>
            See your matches
          </button>
          <button className="btn btn-ghost small" onClick={resetDemo}>
            Reset demo data
          </button>
        </div>
      ) : (
        <>
          <div className="deck">
            {next && <BackCard key={`back-${next.id}`} profile={next} />}
            <SwipeCard
              key={top.id}
              ref={cardRef}
              profile={top}
              onSwiped={(a) => handleSwiped(top, a)}
            />
          </div>
          <div className="actions">
            <button className="action action-pass" aria-label="Pass" onClick={() => swipeTop("pass")}>
              ✕
            </button>
            <button className="action action-like" aria-label="Like" onClick={() => swipeTop("like")}>
              ♥
            </button>
          </div>
          <p className="hint muted small">Drag the card, tap the buttons, or use ← →</p>
        </>
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className={`toast toast-${toast.kind}`}
            role="status"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>

      <MatchModal
        match={newMatch}
        onClose={closeMatch}
        onViewMatches={openMatches}
      />
    </section>
  );
}
