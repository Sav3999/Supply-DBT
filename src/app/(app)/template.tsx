/**
 * Re-mounts on every page change for a gentle fade-in.
 * No slide/translate: the page heading must stay put while navigating.
 * motion-safe: people who ask their device for less motion get no animation.
 */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return (
    <div className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200 motion-safe:ease-out">
      {children}
    </div>
  );
}
