import type { ReactNode } from "react";

interface ScreenProps {
  title: string;
  /** Move the focus to the title when the screen appears, so screen readers announce it. */
  focusTitle?: boolean;
  children: ReactNode;
  /** Buttons kept at the bottom, within reach of the thumb. */
  actions: ReactNode;
}

// Stable, so React calls it only when the heading mounts.
function focusOnMount(heading: HTMLHeadingElement | null) {
  heading?.focus({ preventScroll: true });
}

/** The layout shared by the screens after a photo is sent. */
export function Screen({ title, focusTitle = false, children, actions }: ScreenProps) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 pt-[max(env(safe-area-inset-top),1rem)]">
      <h1 ref={focusTitle ? focusOnMount : undefined} tabIndex={-1} className="text-lg font-semibold outline-none">
        {title}
      </h1>
      {children}
      <div className="sticky bottom-0 -mx-4 mt-auto flex flex-col gap-2 bg-background px-4 pt-3 pb-[max(env(safe-area-inset-bottom),1rem)]">
        {actions}
      </div>
    </main>
  );
}
