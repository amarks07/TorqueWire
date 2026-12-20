"use server";

import { cookies } from "next/headers";
import { castVote } from "@/lib/posts";

const VOTER_COOKIE = "tw_voter";

export async function vote(postId: number, value: 1 | -1) {
  if (!Number.isInteger(postId) || postId <= 0) throw new Error("Bad post id");
  if (value !== 1 && value !== -1) throw new Error("Bad vote");

  // One vote per visitor: each browser gets an anonymous id in a cookie.
  const jar = await cookies();
  let voterId = jar.get(VOTER_COOKIE)?.value;
  if (!voterId || !/^[0-9a-f-]{36}$/.test(voterId)) {
    voterId = crypto.randomUUID();
    jar.set(VOTER_COOKIE, voterId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365 * 2,
      path: "/",
    });
  }
  return castVote(postId, voterId, value);
}
