export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-background">
      {/* Vintage Paper / Ledger Background */}
      <div className="absolute inset-0 bg-paper-texture opacity-50 pointer-events-none" />
      <div className="absolute inset-0 bg-ledger-texture opacity-30 pointer-events-none" />
      
      {/* Subtle vignette/shadow at the edges to simulate an old desk lighting */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-transparent to-black/80 opacity-60 pointer-events-none" />

      <div className="relative z-10 w-full max-w-md px-4">
        {children}
      </div>
    </div>
  );
}
