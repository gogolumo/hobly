import Brand from "@/components/Brand";

export default function Loading() {
  return (
    <main className="brand-loading" role="status" aria-live="polite">
      <Brand />
      <span>Loading Hobly…</span>
    </main>
  );
}
