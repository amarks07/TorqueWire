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
        actually drive. Torque Wire is edited by Adam Marks.
      </p>

      <h2 id="ai" className="cooper">How we use AI</h2>
      <p>
        Every morning we pick the day&apos;s most important car story from trusted automotive news sources. AI
        drafts a summary from those sources, and an editor checks it before or shortly after it goes up. These
        posts are labeled &ldquo;AI-assisted&rdquo; and always link to the original reporting.
      </p>
      <p>
        Road tests, show coverage and opinion pieces carry a person&apos;s byline and are written by that person.
      </p>

      <h2 id="press" className="cooper">Press &amp; media</h2>
      <p>
        PR teams and press offices can reach the editor for news releases, event invitations and press
        credentials at <strong>[CONTACT EMAIL]</strong>.
      </p>

      <h2 id="contact" className="cooper">Contact</h2>
      <p>
        Tips, corrections and letters: <strong>[CONTACT EMAIL]</strong>. We correct mistakes quickly and note the
        change on the story.
      </p>
    </main>
    </PageTransition>
  );
}
