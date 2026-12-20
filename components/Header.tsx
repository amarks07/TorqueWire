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
          <Link href="/?sort=new">News</Link>
          <Link href="/?sort=hot">Hottest</Link>
          <Link href="/?sort=top">Top this week</Link>
          <Link href="/about">About</Link>
        </nav>
        <Link href="/#brief" className="btn btn--orange">Weekly brief</Link>
      </div>
      <Stripes />
    </header>
  );
}
