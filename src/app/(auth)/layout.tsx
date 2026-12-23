import { LiquidLens } from "@/components/LiquidLens";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="canvas flex flex-col items-center justify-center gap-6 p-4">
      <div className="relative">
        <p className="text-7xl font-semibold tracking-tight">AURO</p>
        <LiquidLens className="-left-9 top-1/2 size-24 -translate-y-1/2" />
      </div>
      <div className="glass flex w-full max-w-sm flex-col gap-5 p-6">
        <p className="text-sm">Your life, learning and connections.</p>
        {children}
      </div>
    </main>
  );
}
