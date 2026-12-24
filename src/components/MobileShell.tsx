import React from 'react';

interface MobileShellProps {
  children: React.ReactNode;
  bg?: string;
}

/**
 * Centered 430px mobile-sized app frame on desktop (mobile-designed web shell)
 * and edge-to-edge full-screen layout on real phones.
 */
export function MobileShell({ children, bg = 'bg-[#F2F5F7]' }: MobileShellProps) {
  return (
    <div className="min-h-[100dvh] w-full flex justify-center bg-gradient-to-br from-[#DCEFE2] via-[#EBF5EE] to-[#DDE9E1]">
      <div
        className={`relative w-full max-w-[430px] min-h-[100dvh] ${bg} flex flex-col shadow-[0_0_50px_rgba(11,122,59,0.14)] sm:border-x sm:border-[#0B7A3B]/10 overflow-x-hidden`}
      >
        {children}
      </div>
    </div>
  );
}
