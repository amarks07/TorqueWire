import { ViewTransition, type ReactNode } from "react";

/** Wraps a whole page so it fades and slides when you navigate to or away from it. */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      {children}
    </ViewTransition>
  );
}

/** Content that loads in: slides up into place when its data arrives. */
export function Reveal({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="reveal" default="none">
      {children}
    </ViewTransition>
  );
}

/** Loading placeholder: fades out quickly when the real content is ready. */
export function SkeletonExit({ children }: { children: ReactNode }) {
  return (
    <ViewTransition exit="skeleton-exit" default="none">
      {children}
    </ViewTransition>
  );
}

/** Crossfades its content whenever `id` changes, e.g. switching feed tabs or pages. */
export function Swap({ id, children }: { id: string; children: ReactNode }) {
  return (
    <ViewTransition key={id} enter="swap-enter" exit="swap-exit" default="none">
      {children}
    </ViewTransition>
  );
}
