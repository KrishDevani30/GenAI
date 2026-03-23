"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import {
    Sun,
    Moon,
    MessageSquare,
    BookOpen,
    FileSearch,
    Sparkles,
    GraduationCap,
    ArrowRight,
    Brain,
    CheckCircle2,
    Zap,
    Shield
} from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";

export default function LandingPage() {
    const [isDark, setIsDark] = useState(true);
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

    const toggleTheme = () => setIsDark((prev) => !prev);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            setMousePosition({ x: e.clientX, y: e.clientY });
        };

        window.addEventListener("mousemove", handleMouseMove);
        return () => {
            window.removeEventListener("mousemove", handleMouseMove);
        };
    }, []);

    const theme = {
        bg: isDark ? "bg-[#0A0A0B]" : "bg-gray-50",
        text: isDark ? "text-white" : "text-gray-900",
        textMuted: isDark ? "text-white/40" : "text-gray-500",
        textSecondary: isDark ? "text-white/70" : "text-gray-600",
        cardBg: isDark ? "bg-white/[0.02]" : "bg-white",
        cardBorder: isDark ? "border-white/[0.05]" : "border-gray-200",
        accentText: isDark ? "text-violet-400" : "text-violet-600",
        gradientText: isDark
            ? "bg-gradient-to-r from-white/90 to-white/40"
            : "bg-gradient-to-r from-gray-900 to-gray-600",
    };

    const features = [
        {
            icon: Brain,
            title: "Smart Study Companion",
            description: "An AI study assistant that breaks down complex topics, generates flashcards, and creates practice quizzes.",
            darkIconBg: "bg-violet-500/20",
            lightIconBg: "bg-violet-100",
            darkIconColor: "text-violet-400",
            lightIconColor: "text-violet-600",
            darkCardBorder: "border-violet-500/20",
            lightCardBorder: "border-violet-200",
            darkCardGlow: "shadow-violet-500/10",
        },
        {
            icon: GraduationCap,
            title: "College Info Assistant",
            description: "Upload college documents and chat directly with them. Get quick answers about exams, policies, and courses.",
            darkIconBg: "bg-indigo-500/20",
            lightIconBg: "bg-indigo-100",
            darkIconColor: "text-indigo-400",
            lightIconColor: "text-indigo-600",
            darkCardBorder: "border-indigo-500/20",
            lightCardBorder: "border-indigo-200",
            darkCardGlow: "shadow-indigo-500/10",
        },
        {
            icon: FileSearch,
            title: "Research Summarizer",
            description: "Analyze and synthesize multiple academic papers at once. Extract key findings and compare methodologies instantly.",
            darkIconBg: "bg-emerald-500/20",
            lightIconBg: "bg-emerald-100",
            darkIconColor: "text-emerald-400",
            lightIconColor: "text-emerald-600",
            darkCardBorder: "border-emerald-500/20",
            lightCardBorder: "border-emerald-200",
            darkCardGlow: "shadow-emerald-500/10",
        },
    ];

    const benefits = [
        { icon: Zap, title: "Lightning Fast", description: "Get answers in seconds, not hours." },
        { icon: Shield, title: "Accurate & Cited", description: "AI responses are backed by document sources." },
        { icon: CheckCircle2, title: "Tailored Learning", description: "Personalized quizzes and explanations for any level." },
    ];

    return (
        <div
            className={cn(
                "min-h-screen flex flex-col w-full items-center relative overflow-x-hidden transition-colors duration-300",
                theme.bg,
                theme.text
            )}
        >
            {/* Background effects */}
            <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-0">
                <div
                    className={cn(
                        "absolute top-0 right-1/4 w-96 h-96 rounded-full mix-blend-normal filter blur-[128px] animate-pulse duration-10000",
                        isDark ? "bg-violet-500/10" : "bg-violet-300/20"
                    )}
                />
                <div
                    className={cn(
                        "absolute top-1/3 left-0 w-96 h-96 rounded-full mix-blend-normal filter blur-[128px] animate-pulse delay-700",
                        isDark ? "bg-indigo-500/10" : "bg-indigo-300/20"
                    )}
                />
            </div>

            {/* Mouse follow effect */}
            <motion.div
                className={cn(
                    "fixed w-[40rem] h-[40rem] rounded-full pointer-events-none z-0 blur-[96px]",
                    isDark
                        ? "opacity-[0.02] bg-gradient-to-r from-violet-500 via-fuchsia-500 to-indigo-500"
                        : "opacity-[0.05] bg-gradient-to-r from-violet-400 via-fuchsia-400 to-indigo-400"
                )}
                animate={{
                    x: mousePosition.x - 320,
                    y: mousePosition.y - 320,
                }}
                transition={{
                    type: "spring",
                    damping: 25,
                    stiffness: 150,
                    mass: 0.5,
                }}
            />

            {/* Header */}
            <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-50">
                <div className="flex items-center gap-2">
                    <Sparkles className={cn("w-6 h-6", theme.accentText)} />
                    <span className="font-bold text-xl tracking-tight">College Mate</span>
                </div>
                <div className="flex items-center gap-4">
                    <motion.button
                        onClick={toggleTheme}
                        className={cn(
                            "p-2 rounded-full backdrop-blur-xl transition-all duration-300",
                            isDark
                                ? "bg-white/10 hover:bg-white/20 text-yellow-400"
                                : "bg-gray-900/10 hover:bg-gray-900/20 text-gray-700"
                        )}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                    </motion.button>
                    <Link href="/login">
                        <button className="px-5 py-2 text-sm font-medium rounded-full bg-white text-black hover:bg-gray-200 transition-colors shadow-lg">
                            Sign In
                        </button>
                    </Link>
                </div>
            </header>

            {/* Hero Section */}
            <main className="w-full max-w-6xl mx-auto px-6 py-20 lg:py-32 flex flex-col items-center text-center z-10">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full border mb-8 backdrop-blur-md bg-white/5 border-white/10"
                >
                    <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-sm font-medium">College Mate AI Platform is Live</span>
                </motion.div>

                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className={cn(
                        "text-5xl md:text-7xl font-bold tracking-tight mb-8 leading-tight",
                        theme.gradientText,
                        "bg-clip-text text-transparent"
                    )}
                >
                    Empower Your <br className="hidden md:block" />
                    Learning with AI
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className={cn("text-lg md:text-xl max-w-2xl mb-12", theme.textSecondary)}
                >
                    The all-in-one AI platform designed for students. Chat with your college documents, summarize heavy research papers, and generate custom study materials instantly.
                </motion.p>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                    className="flex flex-col sm:flex-row gap-4"
                >
                    <Link href="/login">
                        <button className="flex items-center gap-2 px-8 py-4 rounded-full bg-violet-600 hover:bg-violet-700 text-white font-medium transition-all shadow-lg hover:shadow-violet-500/25">
                            Get Started for Free
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </Link>
                    <a href="#features">
                        <button className={cn(
                            "px-8 py-4 rounded-full font-medium transition-all border",
                            isDark 
                                ? "border-white/10 hover:bg-white/5 text-white" 
                                : "border-gray-200 hover:bg-gray-50 text-gray-900"
                        )}>
                            Explore Features
                        </button>
                    </a>
                </motion.div>
            </main>

            {/* Features Section */}
            <section id="features" className="w-full max-w-7xl mx-auto px-6 py-24 z-10">
                <div className="text-center mb-16">
                    <h2 className="text-3xl md:text-4xl font-bold mb-4">Everything you need to ace your classes</h2>
                    <p className={cn("text-lg max-w-2xl mx-auto", theme.textSecondary)}>
                        We've built a suite of dedicated AI tools specialized for the academic environment.
                    </p>
                </div>

                <div className="grid md:grid-cols-3 gap-8">
                    {features.map((feature, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                            className={cn(
                                "p-8 rounded-3xl border backdrop-blur-sm transition-all duration-300 hover:-translate-y-2 shadow-lg",
                                isDark ? feature.darkCardBorder : feature.lightCardBorder,
                                isDark ? feature.darkCardGlow : "",
                                theme.cardBg
                            )}
                        >
                            <div className={cn(
                                "w-12 h-12 rounded-xl flex items-center justify-center mb-6",
                                isDark ? feature.darkIconBg : feature.lightIconBg
                            )}>
                                <feature.icon className={cn(
                                    "w-6 h-6",
                                    isDark ? feature.darkIconColor : feature.lightIconColor
                                )} />
                            </div>
                            <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                            <p className={cn(theme.textSecondary, "leading-relaxed")}>{feature.description}</p>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* Benefits Section */}
            <section className={cn(
                "w-full border-y relative overflow-hidden",
                isDark ? "border-white/5 bg-white/[0.01]" : "border-gray-100 bg-gray-50/50"
            )}>
                <div className="max-w-7xl mx-auto px-6 py-24 z-10 relative">
                    <div className="grid md:grid-cols-3 gap-12 text-center md:text-left">
                        {benefits.map((benefit, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, x: -20 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                                className="flex flex-col items-center md:items-start gap-4"
                            >
                                <div className={cn(
                                    "p-3 rounded-full",
                                    isDark ? "bg-white/5" : "bg-white shadow-sm"
                                )}>
                                    <benefit.icon className={cn("w-6 h-6", theme.textSecondary)} />
                                </div>
                                <h4 className="text-lg font-bold">{benefit.title}</h4>
                                <p className={theme.textMuted}>{benefit.description}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="w-full max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-center justify-between gap-4 z-10">
                <div className="flex items-center gap-2">
                    <Sparkles className={cn("w-5 h-5", theme.accentText)} />
                    <span className="font-semibold tracking-tight">College Mate</span>
                </div>
                <p className={theme.textMuted + " text-sm"}>
                    © {new Date().getFullYear()} College Mate. All rights reserved.
                </p>
                <div className="flex gap-4">
                    <a href="#" className={cn("text-sm transition-colors", theme.textMuted, "hover:" + theme.text)}>Privacy</a>
                    <a href="#" className={cn("text-sm transition-colors", theme.textMuted, "hover:" + theme.text)}>Terms</a>
                </div>
            </footer>
        </div>
    );
}
