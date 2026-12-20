"use client";

import { useLinkStatus } from "next/link";

/** A thin bar under a link that pulses while the page it points to is loading. Must sit inside a <Link>. */
export default function LinkPending() {
  const { pending } = useLinkStatus();
  return <span aria-hidden="true" className={`link-pending${pending ? " is-pending" : ""}`} />;
}
