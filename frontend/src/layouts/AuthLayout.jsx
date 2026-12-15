import { Outlet, Link } from 'react-router-dom';
import {
  BookOpen,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import Logo from '../components/Logo';

function AuthArt() {
  return (
    <div className="relative hidden min-h-[680px] w-full max-w-[540px] overflow-hidden rounded-[36px] bg-gradient-to-br from-[#06403E] via-[#0A3A42] to-[#141A2E] p-9 text-white shadow-soft lg:block">
      {/* Soft color glows */}
      <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#5B3FD6]/45 blur-3xl" aria-hidden="true" />
      <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-[#0B5D5A]/70 blur-3xl" aria-hidden="true" />
      <div className="absolute right-16 top-1/2 h-36 w-36 rounded-full bg-[#F5B400]/20 blur-2xl" aria-hidden="true" />

      <div className="relative flex h-full flex-col">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/90 backdrop-blur">
            <Sparkles size={13} />
            Community sharing
          </span>
          <Link
            to="/"
            className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/80 backdrop-blur transition hover:bg-white/20 hover:text-white"
          >
            Back to Home
          </Link>
        </div>

        <div className="mt-9">
          <p className="text-[34px] font-bold leading-[1.08] tracking-[-0.03em]">
            Share more.
            <br />
            Buy less.
          </p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/65">
            The things you use once a month can help someone today.
          </p>
        </div>

        {/* Abstract 3D-style composition, kept below the heading */}
        <div className="relative mt-5 h-[310px] shrink-0" aria-hidden="true">
          <div className="absolute left-5 top-6 h-32 w-32 rotate-[-14deg] rounded-[28px] bg-gradient-to-br from-[#5B3FD6] to-[#7C5CE6] shadow-2xl shadow-black/30" />
          <div className="absolute right-8 top-2 h-24 w-24 rotate-[16deg] rounded-[24px] bg-gradient-to-br from-[#F5B400] to-[#FFD166] shadow-2xl shadow-black/25" />
          <div className="absolute bottom-4 right-6 h-32 w-32 rotate-[10deg] rounded-[30px] bg-gradient-to-br from-[#0B5D5A] to-[#1D8F89] shadow-2xl shadow-black/30" />
          <div className="absolute bottom-12 left-2 h-16 w-16 rotate-[-8deg] rounded-[20px] bg-gradient-to-br from-[#E6F4F1] to-[#9FE3D8] shadow-xl shadow-black/20" />

          <div className="absolute left-1/2 top-1/2 flex h-44 w-44 -translate-x-1/2 -translate-y-1/2 rotate-[-7deg] items-center justify-center rounded-[42px] border border-white/20 bg-white/10 shadow-2xl shadow-black/35 backdrop-blur-md">
            <div className="flex h-24 w-24 items-center justify-center rounded-[30px] bg-white/95 text-primary shadow-xl">
              <KeyRound size={46} strokeWidth={1.8} />
            </div>
          </div>

          <div className="absolute left-0 top-1/2 flex -translate-y-1/2 rotate-[-5deg] items-center gap-2.5 rounded-2xl border border-white/20 bg-white/10 px-3.5 py-3 shadow-xl backdrop-blur-md">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-purple">
              <BookOpen size={18} />
            </span>
            <span className="text-xs font-semibold text-white/90">Books &amp; notes</span>
          </div>

          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 rotate-[4deg] items-center gap-2.5 rounded-2xl border border-white/20 bg-white/10 px-3.5 py-3 shadow-xl backdrop-blur-md">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3D6] text-[#B45309]">
              <Wrench size={18} />
            </span>
            <span className="text-xs font-semibold text-white/90">Tools &amp; gear</span>
          </div>

          <div className="absolute right-0 top-[42%] flex rotate-[6deg] items-center gap-2.5 rounded-2xl border border-white/20 bg-white/10 px-3.5 py-3 shadow-xl backdrop-blur-md">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DCFCE7] text-success">
              <ShieldCheck size={18} />
            </span>
            <span className="text-xs font-semibold text-white/90">Owner approved</span>
          </div>
        </div>

        <p className="relative mt-6 text-xs leading-relaxed text-white/55">
          Books, calculators, tools, and more, shared by people near you.
        </p>
      </div>
    </div>
  );
}

export default function AuthLayout() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-white">
      <div
        className="pointer-events-none absolute -left-28 -top-28 h-80 w-80 rounded-full bg-primary-soft/70 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 right-10 h-72 w-72 rounded-full bg-lavender/60 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1120px] items-center justify-center gap-8 px-4 py-8 sm:px-6 lg:px-8">
        <div className="w-full max-w-[460px] rounded-[32px] border border-line bg-white p-6 shadow-soft sm:p-9">
          <div className="mb-6 flex justify-center">
            <Logo size="lg" />
          </div>
          <Outlet />
        </div>
        <AuthArt />
      </div>
    </div>
  );
}
