import Link from "next/link";
import Stripes from "./Stripes";

export default function Footer() {
  return (
    <footer className="site-footer">
      <Stripes />
      <div className="wrap site-footer__inner">
        <Link href="/" className="logo logo--small">
          Torque<span>Wire</span>
        </Link>
        <nav className="site-footer__nav" aria-label="About Torque Wire">
          <Link href="/about">About</Link>
          <Link href="/about#ai">How we use AI</Link>
          <Link href="/about#press">Press &amp; media</Link>
          <Link href="/about#contact">Contact</Link>
        </nav>
      </div>
    </footer>
  );
}
