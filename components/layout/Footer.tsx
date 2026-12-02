import Link from "next/link";
import { site } from "@/content/site";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer data-hide-during-intro className="relative z-10 border-t border-steel/15 bg-night">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-4 py-16 sm:px-8 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-sm">
          <Link href="/" className="text-mist" aria-label="Vixonix home">
            <Logo />
          </Link>
          <p className="mt-6 text-steel">
            From connected data to completed work. {site.city}.
          </p>
          <a
            href={`mailto:${site.email}`}
            className="mt-4 inline-block text-lg text-mist underline decoration-steel/50 underline-offset-4 hover:decoration-mist"
          >
            {site.email}
          </a>
        </div>

        {site.footerNav.map((group) => (
          <nav key={group.heading} aria-label={group.heading}>
            <h2 className="text-sm text-steel">{group.heading}</h2>
            <ul className="mt-4 space-y-2.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-mist/90 hover:text-mist">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="mx-auto max-w-[1440px] border-t border-steel/10 px-4 py-6 text-sm text-steel sm:px-8">
        © {site.legalName}
      </div>
    </footer>
  );
}
