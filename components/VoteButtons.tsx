"use client";

import { useEffect, useState, useTransition } from "react";
import { vote } from "@/app/actions";

type Props = { postId: number; initialScore: number; tone?: "light" | "dark" | "plain" };

const fmt = (n: number) => n.toLocaleString("en-US");

export default function VoteButtons({ postId, initialScore, tone = "plain" }: Props) {
  const [score, setScore] = useState(initialScore);
  const [myVote, setMyVote] = useState<0 | 1 | -1>(0);
  const [pending, startTransition] = useTransition();
  // Which way the number last moved, so it can roll up or down.
  const [dir, setDir] = useState<"up" | "down" | null>(null);
  const key = `tw-vote-${postId}`;

  useEffect(() => {
    const saved = Number(localStorage.getItem(key));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring from localStorage after mount
    if (saved === 1 || saved === -1) setMyVote(saved);
  }, [key]);

  function cast(value: 1 | -1) {
    const next = myVote === value ? 0 : value;
    setDir(next - myVote > 0 ? "up" : "down");
    // Optimistic update, then settle on the server's numbers.
    setScore((s) => s - myVote + next);
    setMyVote(next);
    startTransition(async () => {
      try {
        const res = await vote(postId, value);
        setScore(res.score);
        setMyVote(res.myVote as 0 | 1 | -1);
        if (res.myVote) localStorage.setItem(key, String(res.myVote));
        else localStorage.removeItem(key);
      } catch {
        setScore((s) => s - next + myVote);
        setMyVote(myVote);
      }
    });
  }

  return (
    <div className={`votes votes--${tone}`} aria-busy={pending}>
      <button
        type="button"
        className={`votes__btn votes__up${myVote === 1 ? " is-on" : ""}`}
        aria-label="Upvote"
        aria-pressed={myVote === 1}
        onClick={() => cast(1)}
      >
        ▲
      </button>
      <span className="votes__score" aria-live="polite">
        <span key={score} className={dir ? `votes__num votes__num--${dir}` : "votes__num"}>
          {fmt(score)}
        </span>
      </span>
      <button
        type="button"
        className={`votes__btn votes__down${myVote === -1 ? " is-on" : ""}`}
        aria-label="Downvote"
        aria-pressed={myVote === -1}
        onClick={() => cast(-1)}
      >
        ▼
      </button>
    </div>
  );
}
