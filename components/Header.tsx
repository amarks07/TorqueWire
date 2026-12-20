import Link from "next/link";
import Stripes from "./Stripes";

export default function Header() {
  return (
    <header className="site-header">
      <div className="wrap site-header__inner">
        <Link href="/" className="logo">
          Torque<span>Wire</span>
        </Link>
        <nav className="site-nav" aria-label="Sections">
          <Link href="/">News</Link>
          <Link href="/about">About</Link>
        </nav>
        {/* A route handler, so a plain link: it redirects to the newest weekly roundup. */}
        <a href="/brief" className="btn btn--orange">Weekly brief</a>
      </div>
      <Stripes />
    </header>
  );
}
