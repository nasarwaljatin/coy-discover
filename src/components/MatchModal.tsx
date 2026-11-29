"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef } from "react";
import type { Match } from "@/lib/types";

export function MatchModal({
  match,
  onClose,
  onViewMatches,
}: {
  match: Match | null;
  onClose: () => void;
  onViewMatches: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!match) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [match, onClose]);

  return (
    <AnimatePresence>
      {match && (
        <motion.div
          className="match-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="match-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="match-content"
            initial={{ scale: 0.7, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
          >
            <h2 id="match-title">It&apos;s a match!</h2>
            <p>You and {match.profile.name} liked each other.</p>
            <div className="match-avatars">
              <div className="avatar avatar-you" aria-label="You">
                You
              </div>
              <span className="match-heart" aria-hidden="true">
                ♥
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="avatar" src={match.profile.photo} alt={match.profile.name} />
            </div>
            <button className="btn btn-primary" onClick={onViewMatches}>
              View matches
            </button>
            <button ref={closeRef} className="btn btn-ghost" onClick={onClose}>
              Keep swiping
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
