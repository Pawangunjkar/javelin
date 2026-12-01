import type { Metadata } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google';
import { Navbar } from '@/components/navbar';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  ),
  title: {
    default: 'Javelin — Visual Java Interview Atlas',
    template: '%s | Javelin',
  },
  description:
    'See how Java works. Then say it in 60 seconds. Two answer depths and animated technical diagrams for Java backend interviews.',
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('javelin-theme');
    var dark = saved ? saved === 'dark' : true;
    document.documentElement.classList.toggle('dark', dark);
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-[var(--bg)] text-[var(--fg)]">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-[var(--border)] bg-[var(--bg-elevated)]/60 py-8">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--fg-muted)] sm:flex-row sm:px-6 lg:px-8">
            <p>
              <span className="font-[family-name:var(--font-display)] font-semibold text-[var(--fg)]">
                Javelin
              </span>{' '}
              — See how Java works. Then say it in 60 seconds.
            </p>
            <p className="font-[family-name:var(--font-mono)]">
              Baseline: Java 21 LTS · Spring Boot 3.x · Hibernate 6.x
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
