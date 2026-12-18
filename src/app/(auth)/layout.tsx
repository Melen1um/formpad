import { Wordmark } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-5 py-5 sm:px-8">
        <Wordmark />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pt-[6vh] pb-16">
        <div className="w-full max-w-[420px] rounded-[var(--radius-panel)] border border-line bg-paper px-6 py-8 sm:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}
