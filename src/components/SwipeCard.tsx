"use client";

import { animate, motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { useImperativeHandle, useState, type Ref } from "react";
import type { Profile, SwipeAction } from "@/lib/types";

export interface SwipeCardHandle {
  swipe: (action: SwipeAction) => void;
}

const SWIPE_DISTANCE = 110;
const SWIPE_VELOCITY = 600;

export function SwipeCard({
  profile,
  onSwiped,
  ref,
}: {
  profile: Profile;
  onSwiped: (action: SwipeAction) => void;
  ref?: Ref<SwipeCardHandle>;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-250, 0, 250], [-14, 0, 14]);
  const likeOpacity = useTransform(x, [20, SWIPE_DISTANCE], [0, 1]);
  const nopeOpacity = useTransform(x, [-SWIPE_DISTANCE, -20], [1, 0]);
  const [leaving, setLeaving] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  function flyOut(action: SwipeAction, velocity = 0) {
    if (leaving) return;
    setLeaving(true);
    const dir = action === "like" ? 1 : -1;
    const target = dir * (typeof window !== "undefined" ? window.innerWidth : 600) * 1.2;
    animate(x, target, {
      type: "tween",
      ease: "easeOut",
      duration: Math.max(0.18, 0.32 - Math.abs(velocity) / 6000),
    }).then(() => onSwiped(action));
  }

  useImperativeHandle(ref, () => ({ swipe: (a) => flyOut(a) }));

  function handleDragEnd(_: unknown, info: PanInfo) {
    const { offset, velocity } = info;
    if (offset.x > SWIPE_DISTANCE || velocity.x > SWIPE_VELOCITY) flyOut("like", velocity.x);
    else if (offset.x < -SWIPE_DISTANCE || velocity.x < -SWIPE_VELOCITY) flyOut("pass", velocity.x);
    else animate(x, 0, { type: "spring", stiffness: 500, damping: 32 });
  }

  return (
    <motion.article
      className="card"
      style={{ x, rotate }}
      drag={leaving ? false : "x"}
      dragMomentum={false}
      onDragEnd={handleDragEnd}
      initial={{ scale: 0.95, y: 8, opacity: 0.6 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      transition={{ duration: 0.2 }}
      aria-label={`${profile.name}, ${profile.age}`}
    >
      {imgFailed ? (
        <div className="card-photo card-photo-fallback" aria-hidden="true">
          {profile.name[0]}
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="card-photo"
          src={profile.photo}
          alt=""
          draggable={false}
          onError={() => setImgFailed(true)}
        />
      )}

      <motion.div className="stamp stamp-like" style={{ opacity: likeOpacity }} aria-hidden="true">
        LIKE
      </motion.div>
      <motion.div className="stamp stamp-nope" style={{ opacity: nopeOpacity }} aria-hidden="true">
        NOPE
      </motion.div>

      <div className="card-info">
        <h2>
          {profile.name}, <span className="card-age">{profile.age}</span>
        </h2>
        <p className="card-location">{profile.location}</p>
        <p className="card-bio">{profile.bio}</p>
        <ul className="chips">
          {profile.interests.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </div>
    </motion.article>
  );
}

/** Static, non-interactive card shown underneath the active one. */
export function BackCard({ profile }: { profile: Profile }) {
  return (
    <div className="card card-back" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="card-photo" src={profile.photo} alt="" draggable={false} />
    </div>
  );
}
