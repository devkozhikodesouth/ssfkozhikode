"use client";

import React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { Sparkles, ArrowRight } from "lucide-react";
import LogoSlider from "./LogoSlider";

const LandingPage = () => {
  return (
    <div className="min-h-screen text-slate-900 selection:bg-purple-500 selection:text-white">
      {/* Hero Section */}
      <section className="relative z-10 min-h-[85vh] flex flex-col justify-center items-center text-center px-4 sm:px-6 md:px-16 pt-24 pb-16">
        <motion.div
          className="max-w-4xl mx-auto flex flex-col items-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-100/80 border border-purple-200 text-purple-800 text-xs sm:text-sm font-medium shadow-sm mb-6">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Official Student & Delegate Portal — Kozhikode South</span>
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-medium tracking-tight leading-[1.12] mb-6 text-slate-900">
            Empowering Youth & <br className="hidden sm:block" />
            <span className="font-medium bg-gradient-to-r from-purple-600 via-indigo-600 to-teal-600 bg-clip-text text-transparent">
              Transforming Leadership
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-600 max-w-2xl font-normal leading-relaxed mb-10 px-2">
            Welcome to the official portal of <span className="font-cooper">SSF</span> Kozhikode South. Serving delegates across units, sectors, and divisions.
          </p>

          {/* Primary Event Card */}
          <div className="w-full max-w-2xl text-left mt-2 space-y-6">
            {/* Chuvadu Pathiyunna Vazhikal 1.0 camp card */}
            <div className="group relative overflow-hidden rounded-3xl p-8 sm:p-10 bg-white/90 border border-lime-300/80 hover:border-lime-500 transition-all duration-300 shadow-xl hover:shadow-2xl backdrop-blur-sm">
              <div className="flex justify-between items-center mb-4">
                <span className="px-3.5 py-1 rounded-full bg-lime-100 text-lime-800 text-xs font-medium uppercase tracking-wider border border-lime-300">
                  2026 Dec 31 • Thursday • 5 PM
                </span>
                <Sparkles className="w-6 h-6 text-lime-600" />
              </div>
              <Image
                src="/1.png"
                alt="ചുവടു പതിയുന്ന വഴികൾ 1.0"
                width={1716}
                height={1347}
                sizes="(min-width: 640px) 320px, 70vw"
                className="mx-auto h-auto w-[70%] max-w-[320px] drop-shadow-[0_8px_10px_rgba(84,138,14,0.3)]"
              />
              <p className="text-base sm:text-lg text-slate-600 mt-4 text-center leading-relaxed font-normal">
                Camp at Markaz Knowledge City, organised by SSF Kozhikode South. Register and get your QR pass.
              </p>
              <Link href="/chuvadu" className="mt-6 block">
                <button className="w-full py-4 rounded-2xl bg-gradient-to-b from-[#8ABB1F] to-[#548A0E] hover:from-[#7DAB1A] hover:to-[#4A7A0C] text-white text-base sm:text-lg font-medium shadow-lg shadow-[#548A0E]/30 flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer">
                  <span>Register now</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </Link>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Stats Counter Section */}
      <section className="py-12 bg-white/60 backdrop-blur-sm border-y border-slate-200/80">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
          <div>
            <p className="text-4xl sm:text-5xl font-medium text-emerald-600">10</p>
            <p className="text-xs sm:text-sm text-slate-500 uppercase font-medium mt-1">Divisions</p>
          </div>
          <div>
            <p className="text-4xl sm:text-5xl font-medium text-amber-600">50+</p>
            <p className="text-xs sm:text-sm text-slate-500 uppercase font-medium mt-1">Sectors</p>
          </div>
          <div>
            <p className="text-4xl sm:text-5xl font-medium text-teal-600">100%</p>
            <p className="text-xs sm:text-sm text-slate-500 uppercase font-medium mt-1">Digital QR System</p>
          </div>
        </div>
      </section>

      {/* Logo Slider */}
      <div className="py-12 bg-transparent">
        <LogoSlider />
      </div>
    </div>
  );
};

export default LandingPage;
