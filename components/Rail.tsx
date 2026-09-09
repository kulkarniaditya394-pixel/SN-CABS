'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface RailItem {
  href: string;
  label: string;
  count?: number;
  /** Highlights the count when something on this screen needs attention. */
  alert?: boolean;
}

interface RailProps {
  sections: { heading: string; items: RailItem[] }[];
}

export function Rail({ sections }: RailProps) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav className="flex flex-col gap-6 py-5">
      {sections.map((section) => (
        <div key={section.heading}>
          <div className="px-4 pb-1.5 font-mono text-micro font-medium uppercase text-[#6f8296]">
            {section.heading}
          </div>
          {section.items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rail-link ${isActive(item.href) ? 'rail-link-active' : ''}`}
              aria-current={isActive(item.href) ? 'page' : undefined}
            >
              <span>{item.label}</span>
              {item.count !== undefined && (
                <span
                  className="num text-tiny"
                  style={{ color: item.alert ? '#e9a06a' : '#7e93a6' }}
                >
                  {item.count}
                </span>
              )}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
