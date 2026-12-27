import Backdrop from "./Backdrop";
import Countdown from "./Countdown";
import BigPrint from "./BigPrint";
import Hero3D from "./Hero3D";
import RegisterButton from "./RegisterButton";
import RegisterFlow from "./RegisterFlow";
import { CAMP } from "@/app/utils/chuvadu";

export default function ChuvaduPage() {
  return (
    <main className="relative isolate overflow-x-clip text-[#2b2f24]">
      <Backdrop />

      {/* 1 · Landing: title + Register on the left, big fingerprint on the right */}
      <section className="relative mx-auto grid min-h-[100svh] w-full max-w-[1800px] items-center gap-4 px-5 py-12 sm:px-8 lg:grid-cols-2 lg:gap-10 lg:px-14 xl:px-24">
        <div className="relative z-10 text-center lg:text-left">
          <Hero3D />
          <Countdown />
          <p className="mt-4 text-lg font-bold sm:text-xl">{CAMP.dateLine}</p>
          <p className="text-base font-extrabold sm:text-lg">{CAMP.venue}</p>
          <RegisterButton />
        </div>
        <BigPrint />
      </section>

      {/* 2 · The form */}
      <section id="register" className="mx-auto max-w-3xl scroll-mt-6 px-4 pb-24 pt-10 sm:px-6">
        <RegisterFlow />
        <footer className="pt-8 text-center text-xs text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.35)]">
          <b className="text-sm">{CAMP.organiser}</b>
          <br />
          <span className="text-white/90">{CAMP.address}</span>
        </footer>
      </section>
    </main>
  );
}
