"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
    Sun,
    Moon,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import SignInForm from "@/components/ui/sign-in-form";

export default function LoginPage() {
    const [isDark, setIsDark] = useState(true);

    const toggleTheme = () => setIsDark((prev) => !prev);

    // Theme-based styles (borrowed from college-chatbot/page.tsx)
    const theme = {
        bg: isDark ? "bg-[#0A0A0B]" : "bg-gray-50",
        text: isDark ? "text-white" : "text-gray-900",
    };

    return (
        <div
            className={cn(
                "min-h-screen flex flex-col w-full items-center justify-center p-6 relative overflow-hidden transition-colors duration-300",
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
            </div>

            {/* Theme Toggle - Right */}
            <div className="absolute top-6 right-6 z-50">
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

            <div className="w-full max-w-md relative z-10">
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold tracking-tight mb-2">Welcome Back</h1>
                    <p className={cn("text-sm", isDark ? "text-white/60" : "text-gray-500")}>
                        Sign in to continue to College Assistant
                    </p>
                </div>

                <SignInForm />
            </div>
        </div>
    );
}
