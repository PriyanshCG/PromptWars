import Link from "next/link";
import { Inter } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

export default function NotFoundPage() {
  return (
    <div
      className={`${inter.className} relative min-h-dvh w-full overflow-hidden bg-[#FAF8F7] text-[#000000] px-[16px] py-[48px] flex items-center justify-center`}
    >
      {/* Subtle 404 tiled background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 select-none overflow-hidden opacity-[0.06]"
      >
        <div className="grid grid-cols-3 gap-6 -rotate-6 scale-110 font-bold text-[140px] sm:text-[200px] leading-none tracking-tight text-[#000000]">
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i} className="text-center">
              404
            </span>
          ))}
        </div>
      </div>

      <main className="relative z-10 w-full max-w-lg">
        <div className="rounded-[8px] border border-[#E5E7EB] bg-[#FAF8F7] p-[16px] sm:p-[28px]">
          <p className="text-[16px] font-normal leading-[28px] tracking-[-0.32px] text-[#000000]">
            404 — Page not found
          </p>

          <h1 className="mt-[16px] text-[40px] font-normal leading-[48px] tracking-[-0.24px] text-[#000000]">
            This page does not exist.
          </h1>

          <p className="mt-[16px] text-[16px] font-normal leading-[28px] tracking-[-0.32px] text-[#000000]">
            The page you are looking for was moved or removed. Return to the
            home page or start planning your event.
          </p>

          <div className="mt-[28px] flex flex-wrap items-center gap-[16px]">
            <Link
              href="/"
              className="inline-flex min-h-[47px] min-w-[158px] items-center justify-center rounded-[9999px] border border-transparent bg-[#95BF46] px-[24px] py-[13px] text-[21px] font-semibold leading-none text-[#000000] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#000000]"
            >
              Go home
            </Link>

            <Link
              href="/plan/new"
              className="inline-flex min-h-[47px] min-w-[158px] items-center justify-center rounded-[9999px] border border-[#000000] bg-transparent px-[24px] py-[13px] text-[21px] font-semibold leading-none text-[#000000] transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#000000]"
            >
              Plan event
            </Link>
          </div>

          <div className="mt-[28px] border-t border-[#E5E7EB] pt-[16px]">
            <Link
              href="/pricing"
              className="inline-block rounded-none bg-transparent text-[16px] font-semibold text-[#000000] underline underline-offset-4 hover:opacity-75"
            >
              View pricing
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
