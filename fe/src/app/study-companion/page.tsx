"use client";

import * as React from "react";
import { useEffect, useRef, useCallback, useTransition, useState } from "react";
import { cn } from "@/lib/utils";
import {
    ImageIcon,
    FileUp,
    Figma,
    MonitorIcon,
    CircleUserRound,
    ArrowUpIcon,
    Paperclip,
    PlusIcon,
    SendIcon,
    XIcon,
    LoaderIcon,
    Sparkles,
    Command,
    Lightbulb,
    Mic,
    Globe,
    Sun,
    Moon,
    Home,
    MessageSquare,
    BookOpen,
    FileSearch,
    Layers,
    LogOut,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { CircleMenu } from "@/components/ui/circle-menu";
import { QuizSection, QuizQuestion } from "@/components/ui/quiz-section";
import { CardStack, Flashcard } from "@/components/ui/card-stack";
import { logout } from "@/app/actions/auth";

// Theme configuration
const themes = {
    dark: {
        bg: "bg-[#0A0A0B]",
        text: "text-white",
        textMuted: "text-white/60",
        accentText: "text-violet-400",
        gradientText: "bg-gradient-to-r from-white/90 to-white/40",
        border: "border-white/[0.05]",
        inputBg: "bg-white/[0.02]",
        buttonBg: "bg-white/10",
        buttonText: "text-white",
    },
    light: {
        bg: "bg-gradient-to-br from-slate-50 via-white to-violet-50",
        text: "text-gray-900",
        textMuted: "text-gray-500",
        accentText: "text-violet-600",
        gradientText: "bg-gradient-to-r from-violet-600 to-indigo-600",
        border: "border-gray-200",
        inputBg: "bg-white",
        buttonBg: "bg-gray-100",
        buttonText: "text-gray-900",
    },
};

// API Configuration
const API_BASE_URL = "http://localhost:8001";

interface UseAutoResizeTextareaProps {
    minHeight: number;
    maxHeight?: number;
}

function useAutoResizeTextarea({
    minHeight,
    maxHeight,
}: UseAutoResizeTextareaProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const adjustHeight = useCallback(
        (reset?: boolean) => {
            const textarea = textareaRef.current;
            if (!textarea) return;

            if (reset) {
                textarea.style.height = `${minHeight}px`;
                return;
            }

            textarea.style.height = `${minHeight}px`;
            const newHeight = Math.max(
                minHeight,
                Math.min(
                    textarea.scrollHeight,
                    maxHeight ?? Number.POSITIVE_INFINITY
                )
            );

            textarea.style.height = `${newHeight}px`;
        },
        [minHeight, maxHeight]
    );

    useEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = `${minHeight}px`;
        }
    }, [minHeight]);

    useEffect(() => {
        const handleResize = () => adjustHeight();
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, [adjustHeight]);

    return { textareaRef, adjustHeight };
}

interface CommandSuggestion {
    icon: React.ReactNode;
    label: string;
    description: string;
    prefix: string;
    endpoint: string;
}

interface TextareaProps
    extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    containerClassName?: string;
    showRing?: boolean;
    isDark?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
    ({ className, containerClassName, showRing = true, isDark = true, ...props }, ref) => {
        const [isFocused, setIsFocused] = React.useState(false);

        return (
            <div className={cn(
                "relative",
                containerClassName
            )}>
                <textarea
                    className={cn(
                        "flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm",
                        "transition-all duration-200 ease-in-out",
                        "placeholder:text-muted-foreground",
                        "disabled:cursor-not-allowed disabled:opacity-50",
                        showRing ? "focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0" : "",
                        className
                    )}
                    ref={ref}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                    {...props}
                />

                {showRing && isFocused && (
                    <motion.span
                        className={cn(
                            "absolute inset-0 rounded-md pointer-events-none ring-2 ring-offset-0",
                            isDark ? "ring-violet-500/30" : "ring-violet-500/40"
                        )}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                    />
                )}
            </div>
        )
    }
)
Textarea.displayName = "Textarea"

export default function StudyCompanionPage() {
    const [isDark, setIsDark] = useState(true);
    const [value, setValue] = useState("");
    const [attachments, setAttachments] = useState<string[]>([]);
    const [isTyping, setIsTyping] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [activeSuggestion, setActiveSuggestion] = useState<number>(-1);
    const [showCommandPalette, setShowCommandPalette] = useState(false);
    const [recentCommand, setRecentCommand] = useState<string | null>(null);
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
    const { textareaRef, adjustHeight } = useAutoResizeTextarea({
        minHeight: 60,
        maxHeight: 200,
    });
    const [inputFocused, setInputFocused] = useState(false);
    const [isActive, setIsActive] = useState(false);
    const [thinkActive, setThinkActive] = useState(false);
    const [deepSearchActive, setDeepSearchActive] = useState(false);
    const commandPaletteRef = useRef<HTMLDivElement>(null);
    const [quizData, setQuizData] = useState<QuizQuestion[] | null>(null);
    const [flashcardData, setFlashcardData] = useState<Flashcard[] | null>(null);
    const [studyMaterial, setStudyMaterial] = useState<{
        explanation: string;
        flashcards: Flashcard[];
        quiz: QuizQuestion[];
        tips: string[];
    } | null>(null);
    const [showQuizFromMaterial, setShowQuizFromMaterial] = useState(false);
    const [showFlashcardsFromMaterial, setShowFlashcardsFromMaterial] = useState(false);
    const [userPrompt, setUserPrompt] = useState<string | null>(null);
    const [chatHistory, setChatHistory] = useState<{role: string, content: string}[]>([]);

    const theme = isDark ? themes.dark : themes.light;

    const toggleTheme = () => setIsDark(!isDark);

    const handleLogout = async () => {
        await logout();
    };

    const commandSuggestions: CommandSuggestion[] = [
        {
            icon: <BookOpen className="w-4 h-4" />,
            label: "Study Material",
            description: "Generate complete study material",
            prefix: "/study",
            endpoint: "/generate-study-material"
        },
        {
            icon: <Sparkles className="w-4 h-4" />,
            label: "Explain",
            description: "Get a simple explanation",
            prefix: "/explain",
            endpoint: "/generate-explanation"
        },
        {
            icon: <Layers className="w-4 h-4" />,
            label: "Flashcards",
            description: "Generate flashcards for a topic",
            prefix: "/flashcards",
            endpoint: "/generate-flashcards"
        },
        {
            icon: <Lightbulb className="w-4 h-4" />,
            label: "Quiz Me",
            description: "Create a quiz on a topic",
            prefix: "/quiz",
            endpoint: "/generate-quiz"
        },
    ];

    useEffect(() => {
        if (value.startsWith('/') && !value.includes(' ')) {
            setShowCommandPalette(true);

            const matchingSuggestionIndex = commandSuggestions.findIndex(
                (cmd) => cmd.prefix.startsWith(value)
            );

            if (matchingSuggestionIndex >= 0) {
                setActiveSuggestion(matchingSuggestionIndex);
            } else {
                setActiveSuggestion(-1);
            }
        } else {
            setShowCommandPalette(false);
        }
    }, [value]);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            setMousePosition({ x: e.clientX, y: e.clientY });
        };

        window.addEventListener('mousemove', handleMouseMove);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
        };
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node;
            const commandButton = document.querySelector('[data-command-button]');

            if (commandPaletteRef.current &&
                !commandPaletteRef.current.contains(target) &&
                !commandButton?.contains(target)) {
                setShowCommandPalette(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (showCommandPalette) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveSuggestion(prev =>
                    prev < commandSuggestions.length - 1 ? prev + 1 : 0
                );
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveSuggestion(prev =>
                    prev > 0 ? prev - 1 : commandSuggestions.length - 1
                );
            } else if (e.key === 'Tab' || e.key === 'Enter') {
                e.preventDefault();
                if (activeSuggestion >= 0) {
                    const selectedCommand = commandSuggestions[activeSuggestion];
                    setValue(selectedCommand.prefix + ' ');
                    setShowCommandPalette(false);

                    setRecentCommand(selectedCommand.label);
                    setTimeout(() => setRecentCommand(null), 3500);
                }
            } else if (e.key === 'Escape') {
                e.preventDefault();
                setShowCommandPalette(false);
            }
        } else if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (value.trim()) {
                handleSendMessage();
            }
        }
    };

    const handleSendMessage = async () => {
        if (!value.trim()) return;

        const input = value.trim();

        // Parse command and topic from input
        let endpoint = "/generate-study-material"; // Default endpoint
        let topic = input;

        // Check if input starts with a command
        for (const cmd of commandSuggestions) {
            if (input.startsWith(cmd.prefix + " ")) {
                endpoint = cmd.endpoint;
                topic = input.substring(cmd.prefix.length + 1).trim();
                break;
            }
        }

        if (!topic) {
            // No topic provided after command
            return;
        }

        // Store the user's prompt for display
        setUserPrompt(input);

        setValue("");
        adjustHeight(true);
        setIsTyping(true);

        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ topic, chat_history: chatHistory }),
            });

            if (!response.ok) {
                throw new Error(`API error: ${response.status}`);
            }

            const data = await response.json();
            console.log("API Response:", data);

            // Determine the AI's response text for history
            let aiResponseText = "";

            // Handle quiz response
            if (endpoint === "/generate-quiz" && data.quiz) {
                setQuizData(data.quiz);
                setFlashcardData(null);
                setStudyMaterial(null);
                aiResponseText = `Generated a quiz on "${topic}" with ${data.quiz.length} questions.`;
            }

            // Handle flashcard response
            if (endpoint === "/generate-flashcards" && data.flashcards) {
                setFlashcardData(data.flashcards);
                setQuizData(null);
                setStudyMaterial(null);
                aiResponseText = `Generated ${data.flashcards.length} flashcards on "${topic}".`;
            }

            // Handle full study material response
            if (endpoint === "/generate-study-material" && data.explanation) {
                setStudyMaterial(data);
                setQuizData(null);
                setFlashcardData(null);
                setShowQuizFromMaterial(false);
                setShowFlashcardsFromMaterial(false);
                aiResponseText = data.explanation.replace('[EXPLANATION]', '').trim().substring(0, 500);
            }

            // Handle explanation-only response
            if (endpoint === "/generate-explanation" && data.explanation) {
                setStudyMaterial({ explanation: data.explanation, flashcards: [], quiz: [], tips: [] });
                setQuizData(null);
                setFlashcardData(null);
                aiResponseText = data.explanation;
            }

            // Store this turn in chat history
            if (aiResponseText) {
                setChatHistory(prev => [
                    ...prev,
                    { role: "user", content: input },
                    { role: "assistant", content: aiResponseText },
                ]);
            }

        } catch (error) {
            console.error("Error calling API:", error);
            // TODO: Show error message to user
        } finally {
            setIsTyping(false);
        }
    };

    const handleAttachFile = () => {
        const mockFileName = `file-${Math.floor(Math.random() * 1000)}.pdf`;
        setAttachments(prev => [...prev, mockFileName]);
    };

    const removeAttachment = (index: number) => {
        setAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const selectCommandSuggestion = (index: number) => {
        const selectedCommand = commandSuggestions[index];
        setValue(selectedCommand.prefix + ' ');
        setShowCommandPalette(false);

        setRecentCommand(selectedCommand.label);
        setTimeout(() => setRecentCommand(null), 2000);
    };

    return (
        <div className={cn(
            "min-h-screen flex flex-col w-full items-center justify-center p-6 relative overflow-hidden transition-colors duration-300",
            theme.bg,
            theme.text
        )}>
            {/* Background Effects */}
            <div className="absolute inset-0 w-full h-full overflow-hidden">
                <div className={cn(
                    "absolute top-0 left-1/4 w-96 h-96 rounded-full mix-blend-normal filter blur-[128px] animate-pulse",
                    isDark ? "bg-violet-500/10" : "bg-violet-300/20"
                )} />
                <div className={cn(
                    "absolute bottom-0 right-1/4 w-96 h-96 rounded-full mix-blend-normal filter blur-[128px] animate-pulse delay-700",
                    isDark ? "bg-indigo-500/10" : "bg-indigo-300/20"
                )} />
                <div className={cn(
                    "absolute top-1/4 right-1/3 w-64 h-64 rounded-full mix-blend-normal filter blur-[96px] animate-pulse delay-1000",
                    isDark ? "bg-fuchsia-500/10" : "bg-fuchsia-300/20"
                )} />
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
            <div className="w-full max-w-4xl mx-auto relative flex flex-col h-[calc(100vh-3rem)]">
                {/* Header */}
                <motion.div
                    className="py-4 flex-shrink-0"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <div className="flex items-center gap-3">
                        <BookOpen className={cn("w-7 h-7", theme.accentText)} />
                        <h1
                            className={cn(
                                "text-2xl font-medium tracking-tight bg-clip-text text-transparent",
                                theme.gradientText
                            )}
                        >
                            Study Companion
                        </h1>
                    </div>
                    <motion.p
                        className={cn("text-sm mt-1", theme.textMuted)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                    >
                        Your AI-powered learning assistant
                    </motion.p>
                </motion.div>

                {/* Messages Area */}
                <div
                    className="flex-1 overflow-y-auto space-y-4 pb-4 px-2"
                    style={{
                        scrollbarWidth: 'none',
                        msOverflowStyle: 'none',
                    }}
                >
                    {/* User Message */}
                    {userPrompt && (
                        <motion.div
                            className="flex justify-end"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            <div className={cn(
                                "max-w-[80%] rounded-2xl px-4 py-3",
                                isDark
                                    ? "bg-violet-600/80 text-white"
                                    : "bg-violet-600 text-white"
                            )}>
                                <p className="text-sm font-medium">{userPrompt}</p>
                            </div>
                        </motion.div>
                    )}

                    {/* Loading Indicator */}
                    {isTyping && (
                        <motion.div
                            className="flex justify-start"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            <div className={cn(
                                "rounded-2xl px-4 py-3 flex items-center gap-2",
                                isDark
                                    ? "bg-white/[0.05] text-white/70"
                                    : "bg-gray-100 text-gray-600"
                            )}>
                                <div className="flex gap-1">
                                    <motion.span
                                        className={cn("w-2 h-2 rounded-full", isDark ? "bg-violet-400" : "bg-violet-600")}
                                        animate={{ y: [0, -4, 0] }}
                                        transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                                    />
                                    <motion.span
                                        className={cn("w-2 h-2 rounded-full", isDark ? "bg-violet-400" : "bg-violet-600")}
                                        animate={{ y: [0, -4, 0] }}
                                        transition={{ duration: 0.6, repeat: Infinity, delay: 0.15 }}
                                    />
                                    <motion.span
                                        className={cn("w-2 h-2 rounded-full", isDark ? "bg-violet-400" : "bg-violet-600")}
                                        animate={{ y: [0, -4, 0] }}
                                        transition={{ duration: 0.6, repeat: Infinity, delay: 0.3 }}
                                    />
                                </div>
                                <span className="text-sm">Generating study material...</span>
                            </div>
                        </motion.div>
                    )}
                    {/* Quiz Section */}
                    {quizData && (
                        <QuizSection
                            isDark={isDark}
                            questions={quizData}
                            onClose={() => setQuizData(null)}
                        />
                    )}

                    {/* Flashcard Section */}
                    {flashcardData && (
                        <CardStack
                            isDark={isDark}
                            flashcards={flashcardData}
                            onClose={() => setFlashcardData(null)}
                        />
                    )}

                    {/* Study Material Section */}
                    {studyMaterial && (
                        <div className="space-y-4">
                            {/* Explanation */}
                            <motion.div
                                className={cn(
                                    "rounded-2xl border p-6 backdrop-blur-xl",
                                    isDark
                                        ? "bg-white/[0.02] border-white/[0.05]"
                                        : "bg-white/80 border-gray-200"
                                )}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className={cn(
                                        "text-lg font-semibold flex items-center gap-2",
                                        isDark ? "text-white" : "text-gray-900"
                                    )}>
                                        <Sparkles className="w-5 h-5 text-violet-500" />
                                        Explanation
                                    </h3>
                                    <button
                                        onClick={() => setStudyMaterial(null)}
                                        className={cn(
                                            "p-1 rounded-lg transition-colors",
                                            isDark ? "hover:bg-white/10" : "hover:bg-gray-100"
                                        )}
                                    >
                                        <XIcon className={cn("w-5 h-5", isDark ? "text-white/60" : "text-gray-500")} />
                                    </button>
                                </div>
                                <p className={cn(
                                    "leading-relaxed",
                                    isDark ? "text-white/80" : "text-gray-700"
                                )}>
                                    {studyMaterial.explanation.replace('[EXPLANATION]', '').trim()}
                                </p>
                            </motion.div>

                            {/* Action Buttons */}
                            {(studyMaterial.flashcards.length > 0 || studyMaterial.quiz.length > 0) && (
                                <div className="flex gap-3 flex-wrap">
                                    {studyMaterial.flashcards.length > 0 && (
                                        <motion.button
                                            onClick={() => setShowFlashcardsFromMaterial(!showFlashcardsFromMaterial)}
                                            className={cn(
                                                "px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2",
                                                showFlashcardsFromMaterial
                                                    ? "bg-violet-600 text-white"
                                                    : isDark
                                                        ? "bg-white/10 text-white hover:bg-white/20"
                                                        : "bg-violet-100 text-violet-700 hover:bg-violet-200"
                                            )}
                                            whileHover={{ scale: 1.02 }}
                                            whileTap={{ scale: 0.98 }}
                                        >
                                            <Layers className="w-4 h-4" />
                                            {showFlashcardsFromMaterial ? 'Hide' : 'Show'} Flashcards ({studyMaterial.flashcards.length})
                                        </motion.button>
                                    )}
                                    {studyMaterial.quiz.length > 0 && (
                                        <motion.button
                                            onClick={() => setShowQuizFromMaterial(!showQuizFromMaterial)}
                                            className={cn(
                                                "px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2",
                                                showQuizFromMaterial
                                                    ? "bg-violet-600 text-white"
                                                    : isDark
                                                        ? "bg-white/10 text-white hover:bg-white/20"
                                                        : "bg-violet-100 text-violet-700 hover:bg-violet-200"
                                            )}
                                            whileHover={{ scale: 1.02 }}
                                            whileTap={{ scale: 0.98 }}
                                        >
                                            <Lightbulb className="w-4 h-4" />
                                            {showQuizFromMaterial ? 'Hide' : 'Take'} Quiz ({studyMaterial.quiz.length} Qs)
                                        </motion.button>
                                    )}
                                </div>
                            )}

                            {/* Flashcards from Study Material */}
                            {showFlashcardsFromMaterial && studyMaterial.flashcards.length > 0 && (
                                <CardStack
                                    isDark={isDark}
                                    flashcards={studyMaterial.flashcards}
                                    onClose={() => setShowFlashcardsFromMaterial(false)}
                                />
                            )}

                            {/* Quiz from Study Material */}
                            {showQuizFromMaterial && studyMaterial.quiz.length > 0 && (
                                <QuizSection
                                    isDark={isDark}
                                    questions={studyMaterial.quiz}
                                    onClose={() => setShowQuizFromMaterial(false)}
                                />
                            )}

                            {/* Study Tips */}
                            {studyMaterial.tips.length > 0 && (
                                <motion.div
                                    className={cn(
                                        "rounded-2xl border p-6 backdrop-blur-xl",
                                        isDark
                                            ? "bg-white/[0.02] border-white/[0.05]"
                                            : "bg-white/80 border-gray-200"
                                    )}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.1 }}
                                >
                                    <h3 className={cn(
                                        "text-lg font-semibold mb-3 flex items-center gap-2",
                                        isDark ? "text-white" : "text-gray-900"
                                    )}>
                                        <BookOpen className="w-5 h-5 text-emerald-500" />
                                        Study Tips
                                    </h3>
                                    <ul className="space-y-2">
                                        {studyMaterial.tips.map((tip, index) => (
                                            <li
                                                key={index}
                                                className={cn(
                                                    "flex items-start gap-2",
                                                    isDark ? "text-white/70" : "text-gray-600"
                                                )}
                                            >
                                                <span className="text-emerald-500 mt-1">•</span>
                                                {tip}
                                            </li>
                                        ))}
                                    </ul>
                                </motion.div>
                            )}
                        </div>
                    )}
                </div>

                {/* Input Area */}
                <motion.div
                    className={cn(
                        "flex-shrink-0 backdrop-blur-2xl rounded-2xl border shadow-2xl transition-colors mb-4",
                        isDark
                            ? "bg-white/[0.02] border-white/[0.05]"
                            : "bg-white/80 border-gray-200 shadow-xl"
                    )}
                    initial={{ scale: 0.98 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.1 }}
                >
                    {/* Command Palette */}
                    <AnimatePresence>
                        {showCommandPalette && (
                            <motion.div
                                ref={commandPaletteRef}
                                className={cn(
                                    "absolute left-4 right-4 bottom-full mb-2 backdrop-blur-xl rounded-lg z-50 shadow-lg border overflow-hidden",
                                    isDark
                                        ? "bg-black/90 border-white/10"
                                        : "bg-white border-gray-200"
                                )}
                                initial={{ opacity: 0, y: 5 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 5 }}
                                transition={{ duration: 0.15 }}
                            >
                                <div className={isDark ? "py-1 bg-black/95" : "py-1 bg-white"}>
                                    {commandSuggestions.map((suggestion, index) => (
                                        <motion.div
                                            key={suggestion.prefix}
                                            className={cn(
                                                "flex items-center gap-2 px-3 py-2 text-xs transition-colors cursor-pointer",
                                                activeSuggestion === index
                                                    ? isDark
                                                        ? "bg-white/10 text-white"
                                                        : "bg-violet-100 text-violet-900"
                                                    : isDark
                                                        ? "text-white/70 hover:bg-white/5"
                                                        : "text-gray-600 hover:bg-gray-100"
                                            )}
                                            onClick={() => selectCommandSuggestion(index)}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            transition={{ delay: index * 0.03 }}
                                        >
                                            <div className={cn(
                                                "w-5 h-5 flex items-center justify-center",
                                                isDark ? "text-white/60" : "text-gray-500"
                                            )}>
                                                {suggestion.icon}
                                            </div>
                                            <div className="font-medium">{suggestion.label}</div>
                                            <div className={cn(
                                                "text-xs ml-1",
                                                isDark ? "text-white/40" : "text-gray-400"
                                            )}>
                                                {suggestion.prefix}
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Textarea */}
                    <div className="p-4">
                        <Textarea
                            ref={textareaRef}
                            value={value}
                            onChange={(e) => {
                                setValue(e.target.value);
                                adjustHeight();
                            }}
                            onKeyDown={handleKeyDown}
                            onFocus={() => {
                                setInputFocused(true);
                                setIsActive(true);
                            }}
                            onBlur={() => {
                                setInputFocused(false);
                                if (!value) setIsActive(false);
                            }}
                            placeholder="Ask me anything about your studies..."
                            containerClassName="w-full"
                            isDark={isDark}
                            className={cn(
                                "w-full px-4 py-3",
                                "resize-none",
                                "bg-transparent",
                                "border-none",
                                "text-sm",
                                "focus:outline-none",
                                "min-h-[60px]",
                                isDark
                                    ? "text-white/90 placeholder:text-white/20"
                                    : "text-gray-900 placeholder:text-gray-400"
                            )}
                            style={{
                                overflow: "hidden",
                            }}
                            showRing={false}
                        />
                    </div>

                    {/* Attachments */}
                    <AnimatePresence>
                        {attachments.length > 0 && (
                            <motion.div
                                className="px-4 pb-3 flex gap-2 flex-wrap"
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                            >
                                {attachments.map((file, index) => (
                                    <motion.div
                                        key={index}
                                        className={cn(
                                            "flex items-center gap-2 text-xs py-1.5 px-3 rounded-lg",
                                            isDark
                                                ? "bg-white/[0.03] text-white/70"
                                                : "bg-gray-100 text-gray-600"
                                        )}
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                    >
                                        <span>{file}</span>
                                        <button
                                            onClick={() => removeAttachment(index)}
                                            className={cn(
                                                "transition-colors",
                                                isDark
                                                    ? "text-white/40 hover:text-white"
                                                    : "text-gray-400 hover:text-gray-700"
                                            )}
                                        >
                                            <XIcon className="w-3 h-3" />
                                        </button>
                                    </motion.div>
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Bottom Toolbar */}
                    <div className={cn(
                        "p-4 border-t flex items-center justify-between gap-4",
                        isDark ? "border-white/[0.05]" : "border-gray-200"
                    )}>
                        <div className="flex items-center gap-2">

                            {/* Command Button */}
                            <motion.button
                                type="button"
                                data-command-button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowCommandPalette(prev => !prev);
                                }}
                                whileTap={{ scale: 0.94 }}
                                className={cn(
                                    "p-2 rounded-lg transition-colors",
                                    showCommandPalette
                                        ? "bg-black text-white"
                                        : "bg-black/80 text-white hover:bg-black"
                                )}
                            >
                                <Command className="w-4 h-4" />
                            </motion.button>
                        </div>

                        <motion.button
                            type="button"
                            onClick={handleSendMessage}
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.98 }}
                            disabled={isTyping || !value.trim()}
                            className={cn(
                                "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                                "flex items-center gap-2",
                                value.trim()
                                    ? isDark
                                        ? "bg-white text-[#0A0A0B] shadow-lg shadow-white/10"
                                        : "bg-violet-600 text-white shadow-lg shadow-violet-500/20"
                                    : isDark
                                        ? "bg-white/[0.05] text-white/40"
                                        : "bg-gray-100 text-gray-400"
                            )}
                        >
                            {isTyping ? (
                                <LoaderIcon className="w-4 h-4 animate-[spin_2s_linear_infinite]" />
                            ) : (
                                <SendIcon className="w-4 h-4" />
                            )}
                            <span>Send</span>
                        </motion.button>
                    </div>
                </motion.div>
            </div>

            {/* Typing Indicator */}
            <AnimatePresence>
                {isTyping && (
                    <motion.div
                        className={cn(
                            "fixed bottom-8 mx-auto transform -translate-x-1/2 backdrop-blur-2xl rounded-full px-4 py-2 shadow-lg border",
                            isDark
                                ? "bg-white/[0.02] border-white/[0.05]"
                                : "bg-white/80 border-gray-200"
                        )}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                    >
                        <div className="flex items-center gap-3">
                            <div className={cn(
                                "w-8 h-7 rounded-full flex items-center justify-center text-center",
                                isDark ? "bg-white/[0.05]" : "bg-violet-100"
                            )}>
                                <span className={cn(
                                    "text-xs font-medium mb-0.5",
                                    isDark ? "text-white/90" : "text-violet-700"
                                )}>AI</span>
                            </div>
                            <div className={cn(
                                "flex items-center gap-2 text-sm",
                                isDark ? "text-white/70" : "text-gray-600"
                            )}>
                                <span>Thinking</span>
                                <TypingDots isDark={isDark} />
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Cursor Follow Effect */}
            {inputFocused && (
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
            )}
        </div>
    );
}

function TypingDots({ isDark }: { isDark: boolean }) {
    return (
        <div className="flex items-center ml-1">
            {[1, 2, 3].map((dot) => (
                <motion.div
                    key={dot}
                    className={cn(
                        "w-1.5 h-1.5 rounded-full mx-0.5",
                        isDark ? "bg-white/90" : "bg-violet-600"
                    )}
                    initial={{ opacity: 0.3 }}
                    animate={{
                        opacity: [0.3, 0.9, 0.3],
                        scale: [0.85, 1.1, 0.85]
                    }}
                    transition={{
                        duration: 1.2,
                        repeat: Infinity,
                        delay: dot * 0.15,
                        ease: "easeInOut",
                    }}
                    style={{
                        boxShadow: isDark
                            ? "0 0 4px rgba(255, 255, 255, 0.3)"
                            : "0 0 4px rgba(139, 92, 246, 0.3)"
                    }}
                />
            ))}
        </div>
    );
}
