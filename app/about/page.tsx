import { PageTransition } from "@/components/Motion";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "Who makes Torque Wire, how we use AI, and how to reach us.",
};

export default function About() {
  return (
    <PageTransition>
    <main className="wrap prose">
      <span className="eyebrow eyebrow--rust">About</span>
      <h1 className="cooper">Torque Wire is a Chicago car news site.</h1>
      <p>
        We cover new cars, the industry, racing and the auto shows, with an eye on what matters to people who
        actually drive.
      </p>

      <h2 id="ai" className="cooper">How we use AI</h2>
      <p>
        Most Torque Wire posts are fully AI-generated. Every Sunday we gather the week&apos;s biggest car stories
        from trusted automotive news sources, and AI writes a roundup from them that is published automatically,
        without a person reviewing it first. These posts are labeled &ldquo;AI-assisted&rdquo; and always link to
        the original reporting.
      </p>
      <p>
        Now and then we also publish a post that a person asked for and prompted. Those carry that person&apos;s
        byline.
      </p>

      <h2 id="press" className="cooper">Press &amp; media</h2>
      <p>
        PR teams and press offices can reach the editor for news releases, event invitations and press
        credentials at <a href="mailto:contact@torquewire.net">contact@torquewire.net</a>.
      </p>

      <h2 id="contact" className="cooper">Contact</h2>
      <p>
        Tips, corrections and letters: <a href="mailto:contact@torquewire.net">contact@torquewire.net</a>. We correct mistakes quickly and note the
        change on the story.
      </p>
    </main>
    </PageTransition>
  );
}
