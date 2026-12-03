import Link from "next/link";
import Brand from "@/components/Brand";
export default function NotFound() {
  return (
    <main className="not-found">
      <Link href="/" aria-label="Hobly home">
        <Brand />
      </Link>
      <p className="eyebrow">A LITTLE WRONG TURN</p>
      <h1>
        There’s still plenty
        <br />
        to discover.
      </h1>
      <p>We couldn’t find that page. Your next favourite thing is waiting.</p>
      <Link className="button orange" href="/discover">
        Explore hobbies →
      </Link>
    </main>
  );
}
