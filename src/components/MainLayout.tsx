import type { ReactNode } from 'react';

interface MainLayoutProps {
  children: ReactNode;
}

const MainLayout = ({ children }: MainLayoutProps) => {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-sans">
      {/* Skip-to-content link — visible on focus for keyboard/screen-reader users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-green-600 focus:text-white focus:font-bold focus:rounded-lg focus:text-sm focus:outline-none"
      >
        Skip to main content
      </a>
      <main
        id="main-content"
        className="container mx-auto px-4 py-6 lg:px-8 lg:py-10 max-w-7xl"
        tabIndex={-1}
      >
        {children}
      </main>
    </div>
  );
};

export default MainLayout;
