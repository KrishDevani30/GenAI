"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import {
    Sun,
    Moon,
    Home,
    MessageSquare,
    BookOpen,
    FileSearch,
    Sparkles,
    GraduationCap,
    FileText,
    ArrowRight,
    Brain,
    Lightbulb,
    HelpCircle,
    Upload,
    Search,
    Quote,
    LogOut,
} from "lucide-react";
import { logout } from "@/app/actions/auth";
import { motion } from "framer-motion";
import { CircleMenu } from "@/components/ui/circle-menu";
import Link from "next/link";

export default function DashboardPage() {
    const [isDark, setIsDark] = useState(true);
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

    const toggleTheme = () => setIsDark((prev) => !prev);

    const handleLogout = async () => {
        await logout();
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            setMousePosition({ x: e.clientX, y: e.clientY });
        };

        window.addEventListener("mousemove", handleMouseMove);
        return () => {
            window.removeEventListener("mousemove", handleMouseMove);
        };
    }, []);

    // Theme-based styles (same as college-chatbot)
    const theme = {
        bg: isDark ? "bg-[#0A0A0B]" : "bg-gray-50",
        text: isDark ? "text-white" : "text-gray-900",
        textMuted: isDark ? "text-white/40" : "text-gray-500",
        textSecondary: isDark ? "text-white/70" : "text-gray-600",
        textTertiary: isDark ? "text-white/90" : "text-gray-800",
        cardBg: isDark ? "bg-white/[0.02]" : "bg-white",
        cardBorder: isDark ? "border-white/[0.05]" : "border-gray-200",
        accentText: isDark ? "text-violet-400" : "text-violet-600",
        gradientText: isDark
            ? "bg-gradient-to-r from-white/90 to-white/40"
            : "bg-gradient-to-r from-gray-900 to-gray-600",
    };

    const features = [
        {
            id: 1,
            icon: Brain,
            accentColor: isDark ? "from-violet-500/20 to-purple-500/20" : "from-violet-100 to-purple-100",
            borderColor: isDark ? "border-violet-500/20" : "border-violet-300",
            iconBg: isDark ? "bg-violet-500/20" : "bg-violet-100",
            iconColor: isDark ? "text-violet-400" : "text-violet-600",
            title: "Smart Study Companion",
            subtitle: "Your AI-powered learning assistant",
            description: "An AI study assistant that helps students understand topics better. Given any subject or topic, generate simple explanations, create practice questions, and make flashcards to help students learn effectively.",
            features: [
                { icon: HelpCircle, text: "Topic Input: Accept text input (topic name or concept)" },
                { icon: Lightbulb, text: "Explain Simply: Generate easy-to-understand explanations (like explaining to a 10-year-old)" },
                { icon: FileText, text: "Create Flashcards: Generate 5-10 question-answer flashcards" },
                { icon: Sparkles, text: "Practice Quiz: Create 5 MCQ questions with correct answers" },
                { icon: BookOpen, text: "Study Tips: Provide 3-5 study tips for the topic" },
            ],
            href: "/study-companion",
        },
        {
            id: 2,
            icon: GraduationCap,
            accentColor: isDark ? "from-indigo-500/20 to-blue-500/20" : "from-indigo-100 to-blue-100",
            borderColor: isDark ? "border-indigo-500/20" : "border-indigo-300",
            iconBg: isDark ? "bg-indigo-500/20" : "bg-indigo-100",
            iconColor: isDark ? "text-indigo-400" : "text-indigo-600",
            title: "College Info Assistant",
            subtitle: "Ask questions about college policies, courses, or upload documents",
            description: "A Q&A chatbot that answers questions about college information using uploaded documents. Students can ask about exam rules, hostel policies, course details, etc., and get accurate answers with source citations.",
            features: [
                { icon: Upload, text: "Document Upload: Accept 5-10 PDF documents (exam rules, hostel handbook, course catalogs, etc.)" },
                { icon: MessageSquare, text: "Ask Questions: Students type questions in natural language" },
                { icon: Search, text: "Accurate Answers: Retrieve relevant information from documents" },
                { icon: Quote, text: "Show Sources: Display which document/page the answer came from" },
                { icon: HelpCircle, text: "Handle \"Don't Know\": Say \"I don't have this information\" when answer isn't in documents" },
            ],
            href: "/college-chatbot",
        },
        {
            id: 3,
            icon: FileSearch,
            accentColor: isDark ? "from-emerald-500/20 to-teal-500/20" : "from-emerald-100 to-teal-100",
            borderColor: isDark ? "border-emerald-500/20" : "border-emerald-300",
            iconBg: isDark ? "bg-emerald-500/20" : "bg-emerald-100",
            iconColor: isDark ? "text-emerald-400" : "text-emerald-600",
            title: "Research Summarizer",
            subtitle: "Search, analyze, and summarize research papers with AI",
            description: "A powerful tool that reads academic research papers and answers questions about them. Upload multiple papers and ask questions like \"What methods did they use?\" or \"Compare the results of Paper A and Paper B\" and get clear, synthesized answers.",
            features: [
                { icon: Upload, text: "Multi-Paper Upload: Upload and manage multiple research papers (PDF format)" },
                { icon: Search, text: "Smart Search: Find relevant sections across all uploaded papers instantly" },
                { icon: MessageSquare, text: "Ask Questions: Query papers using natural language (\"What are the key findings?\")" },
                { icon: Sparkles, text: "Compare & Contrast: Compare methodologies, results, and conclusions across papers" },
                { icon: FileText, text: "Generate Summaries: Create concise summaries of individual papers or collections" },
            ],
            href: "/research-summarizer",
        },
    ];

    return (
        <div
            className={cn(
                "min-h-screen flex flex-col w-full items-center p-6 relative overflow-hidden transition-colors duration-300",
                theme.bg,
                theme.text
            )}
        >
            {/* Background effects */}
            <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
                <div
                    className={cn(
                        "absolute top-0 left-1/4 w-96 h-96 rounded-full mix-blend-normal filter blur-[128px] animate-pulse",
                        isDark ? "bg-violet-500/10" : "bg-violet-300/20"
                    )}
                />
                <div
                    className={cn(
                        "absolute bottom-0 right-1/4 w-96 h-96 rounded-full mix-blend-normal filter blur-[128px] animate-pulse delay-700",
                        isDark ? "bg-indigo-500/10" : "bg-indigo-300/20"
                    )}
                />
                <div
                    className={cn(
                        "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40rem] h-[40rem] rounded-full mix-blend-normal filter blur-[160px] animate-pulse delay-1000",
                        isDark ? "bg-emerald-500/5" : "bg-emerald-300/10"
                    )}
                />
            </div>

            {/* Fixed Header Bar */}
            <div className="fixed top-0 left-0 right-0 z-50 flex items-start justify-between p-6">
                {/* Quarter-Disk Navigation Menu - Left */}
                <div className="relative" style={{ width: 48, height: 48, marginTop: -101 }}>
                    <CircleMenu
                        isDark={isDark}
                        items={[
                            {
                                label: "Home",
                                icon: <Home size={18} className={isDark ? "text-white" : "text-gray-900"} />,
                                href: "/dashboard"
                            },
                            {
                                label: "Chatbot",
                                icon: <MessageSquare size={18} className={isDark ? "text-white" : "text-gray-900"} />,
                                href: "/college-chatbot"
                            },
                            {
                                label: "Study Companion",
                                icon: <BookOpen size={18} className={isDark ? "text-white" : "text-gray-900"} />,
                                href: "/study-companion"
                            },
                            {
                                label: "Research",
                                icon: <FileSearch size={18} className={isDark ? "text-white" : "text-gray-900"} />,
                                href: "/research-summarizer"
                            },
                            {
                                label: "Logout",
                                icon: <LogOut size={18} className={isDark ? "text-white" : "text-gray-900"} />,
                                onClick: handleLogout
                            }
                        ]}
                    />
                </div>

                {/* Theme Toggle - Right */}
                <motion.button
                    onClick={toggleTheme}
                    className={cn(
                        "p-3 rounded-full backdrop-blur-xl shadow-lg transition-all duration-300",
                        isDark
                            ? "bg-white/10 hover:bg-white/20 text-yellow-400"
                            : "bg-gray-900/10 hover:bg-gray-900/20 text-gray-700"
                    )}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                >
                    {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </motion.button>
            </div>

            {/* Main Content */}
            <div className="w-full max-w-6xl mx-auto relative pt-20">
                {/* Header */}
                <motion.div
                    className="text-center mb-12"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <motion.div
                        className="flex items-center justify-center gap-3 mb-4"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.1 }}
                    >
                        <Sparkles className={cn("w-10 h-10", theme.accentText)} />
                    </motion.div>
                    <h1
                        className={cn(
                            "text-4xl md:text-5xl font-bold tracking-tight bg-clip-text text-transparent mb-4",
                            theme.gradientText
                        )}
                    >
                        COLLEGE MATE
                    </h1>
                    <motion.p
                        className={cn("text-lg max-w-2xl mx-auto", theme.textSecondary)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                    >
                        Empower your learning journey with intelligent AI assistants designed to help you study smarter, not harder.
                    </motion.p>
                </motion.div>

                {/* Feature Cards */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {features.map((feature, index) => (
                        <motion.div
                            key={feature.id}
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 + index * 0.1 }}
                        >
                            <Link href={feature.href}>
                                <motion.div
                                    className={cn(
                                        "relative group cursor-pointer rounded-3xl border backdrop-blur-xl overflow-hidden transition-all duration-300",
                                        theme.cardBg,
                                        feature.borderColor,
                                        isDark ? "hover:border-white/20" : "hover:border-gray-400"
                                    )}
                                    whileHover={{ scale: 1.02, y: -5 }}
                                    whileTap={{ scale: 0.98 }}
                                >
                                    {/* Gradient Background */}
                                    <div
                                        className={cn(
                                            "absolute inset-0 bg-gradient-to-br opacity-50 transition-opacity duration-300 group-hover:opacity-100",
                                            feature.accentColor
                                        )}
                                    />

                                    {/* Content */}
                                    <div className="relative p-6">
                                        {/* Icon */}
                                        <div
                                            className={cn(
                                                "w-14 h-14 rounded-2xl flex items-center justify-center mb-5",
                                                feature.iconBg
                                            )}
                                        >
                                            <feature.icon className={cn("w-7 h-7", feature.iconColor)} />
                                        </div>

                                        {/* Title & Subtitle */}
                                        <h2 className={cn("text-xl font-semibold mb-2", theme.text)}>
                                            {feature.title}
                                        </h2>
                                        <p className={cn("text-sm mb-4", theme.textMuted)}>
                                            {feature.subtitle}
                                        </p>

                                        {/* Description */}
                                        <p className={cn("text-sm leading-relaxed mb-6", theme.textSecondary)}>
                                            {feature.description}
                                        </p>

                                        {/* Feature List */}
                                        <div className="space-y-3 mb-6">
                                            {feature.features.map((item, idx) => (
                                                <div key={idx} className="flex items-start gap-3">
                                                    <div
                                                        className={cn(
                                                            "w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5",
                                                            feature.iconBg
                                                        )}
                                                    >
                                                        <item.icon className={cn("w-3.5 h-3.5", feature.iconColor)} />
                                                    </div>
                                                    <span className={cn("text-sm", theme.textSecondary)}>
                                                        {item.text}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>

                                        {/* CTA Button */}
                                        <div
                                            className={cn(
                                                "flex items-center gap-2 text-sm font-medium transition-all duration-300 group-hover:gap-3",
                                                feature.iconColor
                                            )}
                                        >
                                            <span>Get Started</span>
                                            <ArrowRight className="w-4 h-4" />
                                        </div>
                                    </div>
                                </motion.div>
                            </Link>
                        </motion.div>
                    ))}
                </div>

                {/* Footer */}
                <motion.div
                    className={cn("text-center mt-16 pb-8", theme.textMuted)}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                >
                    <p className="text-sm">
                        Powered by AI • Built for Students
                    </p>
                </motion.div>
            </div>

            {/* Mouse follow effect */}
            <motion.div
                className={cn(
                    "fixed w-[50rem] h-[50rem] rounded-full pointer-events-none z-0 blur-[96px]",
                    isDark
                        ? "opacity-[0.02] bg-gradient-to-r from-violet-500 via-fuchsia-500 to-indigo-500"
                        : "opacity-[0.05] bg-gradient-to-r from-violet-400 via-fuchsia-400 to-indigo-400"
                )}
                animate={{
                    x: mousePosition.x - 400,
                    y: mousePosition.y - 400,
                }}
                transition={{
                    type: "spring",
                    damping: 25,
                    stiffness: 150,
                    mass: 0.5,
                }}
            />
        </div>
    );
}
