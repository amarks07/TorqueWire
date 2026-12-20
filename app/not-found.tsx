import { PageTransition } from "@/components/Motion";
import Link from "next/link";

export default function NotFound() {
  return (
    <PageTransition>
    <main className="wrap prose">
      <h1 className="cooper">That story isn&apos;t on the lift.</h1>
      <p>
        It may have moved or never existed. <Link href="/">Back to the front page</Link>
      </p>
    </main>
    </PageTransition>
  );
}
