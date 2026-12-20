"use client";

import { useEffect, useRef, useState } from "react";

type Props = { path: string; title: string; label?: string; tone?: "light" | "dark" | "link" };

export default function ShareButton({ path, title, label = "Share", tone = "link" }: Props) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const url = () => new URL(path, window.location.origin).toString();

  async function onShare() {
    // Phones get the native share sheet (Messages, WhatsApp, etc.).
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url: url() });
        return;
      } catch {
        /* cancelled: fall through to the menu */
      }
    }
    setOpen((o) => !o);
  }

  async function copy() {
    await navigator.clipboard.writeText(url());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const enc = encodeURIComponent;
  const links = () => {
    const u = url();
    return [
      { name: "Text message", href: `sms:?&body=${enc(`${title} ${u}`)}` },
      { name: "WhatsApp", href: `https://wa.me/?text=${enc(`${title} ${u}`)}` },
      { name: "X", href: `https://x.com/intent/post?text=${enc(title)}&url=${enc(u)}` },
      { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${enc(u)}` },
      { name: "Email", href: `mailto:?subject=${enc(title)}&body=${enc(u)}` },
    ];
  };

  return (
    <div className="share" ref={ref}>
      <button type="button" className={`share__btn share__btn--${tone}`} aria-expanded={open} onClick={onShare}>
        {label}
      </button>
      {open && (
        <div className="share__menu" role="menu">
          <button type="button" role="menuitem" className="share__item share__copy" onClick={copy}>
            <span key={String(copied)} className={copied ? "share__copied" : undefined}>
              {copied ? "Link copied ✓" : "Copy link"}
            </span>
          </button>
          {links().map((l) => (
            <a key={l.name} role="menuitem" className="share__item" href={l.href} target="_blank" rel="noopener noreferrer">
              {l.name}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
