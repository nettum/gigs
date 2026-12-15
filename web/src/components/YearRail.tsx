'use client';

import { useEffect, useState } from 'react';

export type YearMark = { year: string; index: number; date: string };

type Props = {
  marks: YearMark[];
  onJump: (mark: YearMark) => void;
};

export default function YearRail({ marks, onJump }: Props) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (marks.length < 2) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const onScreen = entries.filter((entry) => entry.isIntersecting);
        if (onScreen.length === 0) return;
        const top = onScreen.reduce((a, b) =>
          a.boundingClientRect.top <= b.boundingClientRect.top ? a : b
        );
        setActive(top.target.getAttribute('data-year'));
      },
      { rootMargin: '-15% 0px -70% 0px' }
    );

    const nodes = marks
      .map((mark) => document.getElementById(`n-${mark.date}`))
      .filter((node): node is HTMLElement => !!node);

    for (const node of nodes) {
      node.setAttribute('data-year', node.id.slice(2, 6));
      observer.observe(node);
    }

    return () => observer.disconnect();
  }, [marks]);

  if (marks.length < 2) return null;

  return (
    <nav
      aria-label="Jump to year"
      className="fixed right-1 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-1 md:flex">
      {marks.map((mark) => (
        <button
          key={mark.year}
          type="button"
          onClick={() => onJump(mark)}
          className={`rounded px-2 py-1 text-[11px] tabular-nums transition-colors
            ${
              active === mark.year
                ? 'bg-accent text-on-accent'
                : 'text-ink/40 hover:text-accent'
            }`}>
          {mark.year}
        </button>
      ))}
    </nav>
  );
}
