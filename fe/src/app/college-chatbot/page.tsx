"use client";

import { useEffect, useRef, useCallback, useTransition } from "react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import {
    FileText,
    Paperclip,
    SendIcon,
    XIcon,
    LoaderIcon,
    GraduationCap,
    AlertCircle,
    Sun,
    Moon,
    User,
    Bot,
    FileIcon,
    Home,
    MessageSquare,
    BookOpen,
    FileSearch,
    LogOut,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import * as React from "react";
import { CircleMenu } from "@/components/ui/circle-menu";
import { logout } from "@/app/actions/auth";

// API Configuration
const API_BASE_URL = "http://localhost:8000";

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
            <div className={cn("relative", containerClassName)}>
                <textarea
                    className={cn(
                        "flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm",
                        "transition-all duration-200 ease-in-out",
                        "placeholder:text-muted-foreground",
                        "disabled:cursor-not-allowed disabled:opacity-50",
                        showRing
                            ? "focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                            : "",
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
        );
    }
);
Textarea.displayName = "Textarea";

interface FileAttachment {
    name: string;
    type: string;
    size: number;
    file: File;
}

interface Source {
    file: string;
    page: string;
    score: number;
}

interface Message {
    id: string;
    type: "user" | "assistant";
    content: string;
    sources?: Source[];
    attachments?: string[];
    timestamp: Date;
}

const MAX_FILES = 5;
const UPLOAD_COOLDOWN_MS = 3000;
const ALLOWED_EXTENSIONS = [".pdf", ".docx"];
const ALLOWED_MIME_TYPES = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

// API Functions
async function uploadFile(file: File): Promise<{ status: string; message: string; file_name: string }> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(`${API_BASE_URL}/upload`, {
        method: "POST",
        body: formData,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Failed to upload file");
    }

    return response.json();
}

async function queryChat(question: string, chatHistory: {role: string, content: string}[] = []): Promise<{ answer: string; sources: Source[] }> {
    const response = await fetch(`${API_BASE_URL}/query`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ question, chat_history: chatHistory }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Failed to get response");
    }

    return response.json();
}

export default function CollegeChatbotPage() {
    const [value, setValue] = useState("");
    const [attachments, setAttachments] = useState<FileAttachment[]>([]);
    const [isTyping, setIsTyping] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
    const { textareaRef, adjustHeight } = useAutoResizeTextarea({
        minHeight: 60,
        maxHeight: 200,
    });
    const [inputFocused, setInputFocused] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [isUploadCooldown, setIsUploadCooldown] = useState(false);
    const [cooldownRemaining, setCooldownRemaining] = useState(0);
    const [isDark, setIsDark] = useState(true);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const toggleTheme = () => setIsDark((prev) => !prev);

    const handleLogout = async () => {
        await logout();
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            setMousePosition({ x: e.clientX, y: e.clientY });
        };

        window.addEventListener("mousemove", handleMouseMove);
        return () => {
            window.removeEventListener("mousemove", handleMouseMove);
        };
    }, []);

    useEffect(() => {
        if (uploadError) {
            const timer = setTimeout(() => setUploadError(null), 4000);
            return () => clearTimeout(timer);
        }
    }, [uploadError]);

    useEffect(() => {
        if (isUploadCooldown) {
            const interval = setInterval(() => {
                setCooldownRemaining((prev) => {
                    if (prev <= 100) {
                        setIsUploadCooldown(false);
                        return 0;
                    }
                    return prev - 100;
                });
            }, 100);
            return () => clearInterval(interval);
        }
    }, [isUploadCooldown]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (value.trim() && !isTyping) {
                handleSendMessage();
            }
        }
    };

    const handleSendMessage = async () => {
        if ((!value.trim() && attachments.length === 0) || isTyping) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            type: "user",
            content: value.trim(),
            attachments: attachments.map((a) => a.name),
            timestamp: new Date(),
        };

        setMessages((prev) => [...prev, userMessage]);
        const question = value.trim();
        setValue("");
        adjustHeight(true);
        setIsTyping(true);

        try {
            // Upload files first if any
            if (attachments.length > 0) {
                setIsUploading(true);
                for (const attachment of attachments) {
                    try {
                        await uploadFile(attachment.file);
                    } catch (error) {
                        console.error(`Failed to upload ${attachment.name}:`, error);
                    }
                }
                setAttachments([]);
                setIsUploading(false);
            }

            // Query the chatbot with history
            if (question) {
                // Build history from messages already in state (before this turn)
                const chatHistory = messages.map((m) => ({
                    role: m.type === "user" ? "user" : "assistant",
                    content: m.content,
                }));
                const response = await queryChat(question, chatHistory);

                const assistantMessage: Message = {
                    id: (Date.now() + 1).toString(),
                    type: "assistant",
                    content: response.answer,
                    sources: response.sources,
                    timestamp: new Date(),
                };

                setMessages((prev) => [...prev, assistantMessage]);
            }
        } catch (error) {
            const errorMessage: Message = {
                id: (Date.now() + 1).toString(),
                type: "assistant",
                content: `An error occurred: ${error instanceof Error ? error.message : "Unknown error"}`,
                timestamp: new Date(),
            };
            setMessages((prev) => [...prev, errorMessage]);
        } finally {
            setIsTyping(false);
            setIsUploading(false);
        }
    };

    const validateFile = (file: File): string | null => {
        const extension = "." + file.name.split(".").pop()?.toLowerCase();
        if (!ALLOWED_EXTENSIONS.includes(extension)) {
            return `Invalid file type. Only PDF and DOCX files are allowed.`;
        }
        if (!ALLOWED_MIME_TYPES.includes(file.type)) {
            return `Invalid file type. Only PDF and DOCX files are allowed.`;
        }
        if (file.size > 20 * 1024 * 1024) {
            return `File "${file.name}" is too large. Maximum size is 10MB.`;
        }
        return null;
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files) return;

        if (isUploadCooldown) {
            setUploadError(
                `Please wait ${Math.ceil(cooldownRemaining / 1000)} seconds before uploading more files.`
            );
            return;
        }

        const remainingSlots = MAX_FILES - attachments.length;
        if (remainingSlots <= 0) {
            setUploadError(`Maximum ${MAX_FILES} files allowed per message.`);
            return;
        }

        const filesToAdd = Array.from(files).slice(0, remainingSlots);
        const newAttachments: FileAttachment[] = [];

        for (const file of filesToAdd) {
            const error = validateFile(file);
            if (error) {
                setUploadError(error);
                continue;
            }

            if (attachments.some((a) => a.name === file.name)) {
                setUploadError(`File "${file.name}" is already attached.`);
                continue;
            }

            newAttachments.push({
                name: file.name,
                type: file.type,
                size: file.size,
                file: file,
            });
        }

        if (newAttachments.length > 0) {
            setAttachments((prev) => [...prev, ...newAttachments]);
            setIsUploadCooldown(true);
            setCooldownRemaining(UPLOAD_COOLDOWN_MS);
        }

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleAttachClick = () => {
        if (isUploadCooldown) {
            setUploadError(
                `Please wait ${Math.ceil(cooldownRemaining / 1000)} seconds before uploading more files.`
            );
            return;
        }
        if (attachments.length >= MAX_FILES) {
            setUploadError(`Maximum ${MAX_FILES} files allowed per message.`);
            return;
        }
        fileInputRef.current?.click();
    };

    const removeAttachment = (index: number) => {
        setAttachments((prev) => prev.filter((_, i) => i !== index));
    };

    const formatFileSize = (bytes: number): string => {
        if (bytes < 1024) return bytes + " B";
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
        return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    };

    // Theme-based styles
    const theme = {
        bg: isDark ? "bg-[#0A0A0B]" : "bg-gray-50",
        text: isDark ? "text-white" : "text-gray-900",
        textMuted: isDark ? "text-white/40" : "text-gray-500",
        textSecondary: isDark ? "text-white/70" : "text-gray-600",
        textTertiary: isDark ? "text-white/90" : "text-gray-800",
        cardBg: isDark ? "bg-white/[0.02]" : "bg-white",
        cardBorder: isDark ? "border-white/[0.05]" : "border-gray-200",
        inputBg: isDark ? "bg-transparent" : "bg-gray-50",
        buttonBg: isDark ? "bg-white/[0.05]" : "bg-gray-100",
        buttonHoverBg: isDark ? "hover:bg-white/[0.1]" : "hover:bg-gray-200",
        iconColor: isDark ? "text-white/40" : "text-black",
        iconHover: isDark ? "hover:text-white/90" : "hover:text-black/80",
        accentBg: isDark ? "bg-violet-500/10" : "bg-violet-100",
        accentBorder: isDark ? "border-violet-500/20" : "border-violet-300",
        accentText: isDark ? "text-violet-400" : "text-violet-600",
        sendButtonActive: isDark
            ? "bg-white text-[#0A0A0B]"
            : "bg-violet-600 text-white",
        sendButtonInactive: isDark
            ? "bg-white/[0.05] text-white/40"
            : "bg-gray-200 text-gray-400",
        errorBg: isDark ? "bg-red-500/10" : "bg-red-50",
        errorText: isDark ? "text-red-400" : "text-red-600",
        fileBg: isDark ? "bg-violet-500/10" : "bg-violet-50",
        fileBorder: isDark ? "border-violet-500/20" : "border-violet-200",
        divider: isDark ? "border-white/[0.05]" : "border-gray-200",
        gradientText: isDark
            ? "bg-gradient-to-r from-white/90 to-white/40"
            : "bg-gradient-to-r from-gray-900 to-gray-600",
        gradientLine: isDark
            ? "from-transparent via-white/20 to-transparent"
            : "from-transparent via-gray-300 to-transparent",
        hintBg: isDark ? "bg-white/[0.02]" : "bg-gray-100",
        hintHoverBg: isDark ? "hover:bg-white/[0.05]" : "hover:bg-gray-200",
        typingBg: isDark ? "bg-white/[0.02]" : "bg-white",
        typingIconBg: isDark ? "bg-violet-500/20" : "bg-violet-100",
        userMessageBg: isDark ? "bg-violet-600" : "bg-violet-600",
        assistantMessageBg: isDark ? "bg-white/[0.05]" : "bg-white",
        sourceBg: isDark ? "bg-white/[0.03]" : "bg-gray-50",
    };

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

            <div className="w-full max-w-4xl mx-auto relative flex flex-col h-[calc(100vh-3rem)]">
                {/* Header */}
                <motion.div
                    className="py-4 flex-shrink-0"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <div className="flex items-center gap-3">
                        <GraduationCap className={cn("w-7 h-7", theme.accentText)} />
                        <h1
                            className={cn(
                                "text-2xl font-medium tracking-tight bg-clip-text text-transparent",
                                theme.gradientText
                            )}
                        >
                            College Info Assistant
                        </h1>
                    </div>
                    <motion.p
                        className={cn("text-sm mt-1", theme.textMuted)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                    >
                        Ask questions about college policies, courses, or upload documents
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
                    <AnimatePresence>
                        {messages.map((message) => (
                            <motion.div
                                key={message.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                className={cn(
                                    "flex gap-3",
                                    message.type === "user" ? "justify-end" : "justify-start"
                                )}
                            >
                                {message.type === "assistant" && (
                                    <div
                                        className={cn(
                                            "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                                            theme.typingIconBg
                                        )}
                                    >
                                        <Bot className={cn("w-5 h-5", theme.accentText)} />
                                    </div>
                                )}

                                <div
                                    className={cn(
                                        "max-w-[80%] rounded-2xl px-4 py-3",
                                        message.type === "user"
                                            ? "bg-violet-600 text-white"
                                            : cn(theme.assistantMessageBg, theme.cardBorder, "border")
                                    )}
                                >
                                    {/* User attachments */}
                                    {message.attachments && message.attachments.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mb-2">
                                            {message.attachments.map((fileName, idx) => (
                                                <div
                                                    key={idx}
                                                    className="flex items-center gap-1 text-xs bg-white/20 px-2 py-1 rounded"
                                                >
                                                    <FileIcon className="w-3 h-3" />
                                                    <span>{fileName}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Message content */}
                                    {message.type === "user" ? (
                                        <p className="text-sm">{message.content}</p>
                                    ) : (
                                        <div
                                            className={cn(
                                                "prose prose-sm max-w-none",
                                                isDark
                                                    ? "prose-invert prose-p:text-white/90 prose-headings:text-white prose-strong:text-white prose-li:text-white/80"
                                                    : "prose-gray prose-p:text-gray-800 prose-headings:text-gray-900"
                                            )}
                                        >
                                            <ReactMarkdown>{message.content}</ReactMarkdown>
                                        </div>
                                    )}

                                    {/* Sources */}
                                    {message.sources && message.sources.length > 0 && (
                                        <div
                                            className={cn(
                                                "mt-3 pt-3 border-t",
                                                isDark ? "border-white/10" : "border-gray-200"
                                            )}
                                        >
                                            <p
                                                className={cn(
                                                    "text-xs font-medium mb-2",
                                                    theme.textMuted
                                                )}
                                            >
                                                Sources:
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                {message.sources.map((source, idx) => (
                                                    <div
                                                        key={idx}
                                                        className={cn(
                                                            "text-xs px-2 py-1 rounded flex items-center gap-1",
                                                            theme.sourceBg,
                                                            theme.textSecondary
                                                        )}
                                                    >
                                                        <FileText className="w-3 h-3" />
                                                        <span>
                                                            {source.file} • Page {source.page}
                                                        </span>
                                                        {source.score && (
                                                            <span className={theme.textMuted}>
                                                                ({(source.score * 100).toFixed(0)}%)
                                                            </span>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {message.type === "user" && (
                                    <div className="w-8 h-8 rounded-full bg-violet-600 flex items-center justify-center flex-shrink-0">
                                        <User className="w-5 h-5 text-white" />
                                    </div>
                                )}
                            </motion.div>
                        ))}
                    </AnimatePresence>

                    {/* Typing indicator */}
                    {isTyping && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex gap-3"
                        >
                            <div
                                className={cn(
                                    "w-8 h-8 rounded-full flex items-center justify-center",
                                    theme.typingIconBg
                                )}
                            >
                                <Bot className={cn("w-5 h-5", theme.accentText)} />
                            </div>
                            <div
                                className={cn(
                                    "rounded-2xl px-4 py-3",
                                    theme.assistantMessageBg,
                                    theme.cardBorder,
                                    "border"
                                )}
                            >
                                <div className="flex items-center gap-2">
                                    <span className={theme.textSecondary}>
                                        {isUploading ? "Uploading files..." : "Thinking"}
                                    </span>
                                    <TypingDots isDark={isDark} />
                                </div>
                            </div>
                        </motion.div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <motion.div
                    className={cn(
                        "relative backdrop-blur-2xl rounded-2xl border shadow-2xl transition-colors duration-300 flex-shrink-0",
                        theme.cardBg,
                        theme.cardBorder
                    )}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.docx"
                        multiple
                        onChange={handleFileSelect}
                        className="hidden"
                    />

                    <div className="p-4">
                        <Textarea
                            ref={textareaRef}
                            value={value}
                            onChange={(e) => {
                                setValue(e.target.value);
                                adjustHeight();
                            }}
                            onKeyDown={handleKeyDown}
                            onFocus={() => setInputFocused(true)}
                            onBlur={() => setInputFocused(false)}
                            placeholder="Ask about college policies, courses, or upload documents..."
                            containerClassName="w-full"
                            isDark={isDark}
                            disabled={isTyping}
                            className={cn(
                                "w-full px-4 py-3 resize-none border-none text-sm focus:outline-none min-h-[60px]",
                                theme.inputBg,
                                theme.textTertiary,
                                isDark ? "placeholder:text-white/20" : "placeholder:text-gray-400"
                            )}
                            style={{ overflow: "hidden" }}
                            showRing={false}
                        />
                    </div>

                    {/* Error message */}
                    <AnimatePresence>
                        {uploadError && (
                            <motion.div
                                className="px-4 pb-3"
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                            >
                                <div
                                    className={cn(
                                        "flex items-center gap-2 text-xs px-3 py-2 rounded-lg",
                                        theme.errorBg,
                                        theme.errorText
                                    )}
                                >
                                    <AlertCircle className="w-4 h-4" />
                                    <span>{uploadError}</span>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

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
                                            "flex items-center gap-2 text-xs border py-1.5 px-3 rounded-lg",
                                            theme.fileBg,
                                            theme.fileBorder,
                                            theme.textSecondary
                                        )}
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                    >
                                        <FileText className="w-4 h-4" />
                                        <div className="flex flex-col">
                                            <span className="font-medium truncate max-w-[150px]">
                                                {file.name}
                                            </span>
                                            <span className={theme.textMuted}>
                                                {formatFileSize(file.size)}
                                            </span>
                                        </div>
                                        <button
                                            onClick={() => removeAttachment(index)}
                                            className={cn(
                                                theme.iconColor,
                                                theme.iconHover,
                                                "transition-colors ml-1"
                                            )}
                                        >
                                            <XIcon className="w-3 h-3" />
                                        </button>
                                    </motion.div>
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <div
                        className={cn(
                            "p-4 border-t flex items-center justify-between gap-4",
                            theme.divider
                        )}
                    >
                        <div className="flex items-center gap-3">
                            <motion.button
                                type="button"
                                onClick={handleAttachClick}
                                whileTap={{ scale: 0.94 }}
                                disabled={isUploadCooldown || attachments.length >= MAX_FILES || isTyping}
                                className={cn(
                                    "p-2 rounded-lg transition-colors relative group",
                                    isUploadCooldown || attachments.length >= MAX_FILES || isTyping
                                        ? isDark
                                            ? "text-white/20 cursor-not-allowed"
                                            : "text-gray-400 cursor-not-allowed"
                                        : cn(theme.iconColor, theme.iconHover)
                                )}
                            >
                                <Paperclip className="w-4 h-4 relative z-10" />
                                {isUploadCooldown && (
                                    <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-violet-500 flex items-center justify-center">
                                        <span className="text-[8px] text-white font-bold">
                                            {Math.ceil(cooldownRemaining / 1000)}
                                        </span>
                                    </div>
                                )}
                            </motion.button>
                            <span className={cn("text-xs", theme.textMuted)}>
                                {attachments.length}/{MAX_FILES} files
                            </span>
                        </div>

                        <motion.button
                            type="button"
                            onClick={handleSendMessage}
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.98 }}
                            disabled={isTyping || (!value.trim() && attachments.length === 0)}
                            className={cn(
                                "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                                value.trim() || attachments.length > 0
                                    ? theme.sendButtonActive
                                    : theme.sendButtonInactive
                            )}
                        >
                            {isTyping ? (
                                <LoaderIcon className="w-4 h-4 animate-spin" />
                            ) : (
                                <SendIcon className="w-4 h-4" />
                            )}
                            <span>Send</span>
                        </motion.button>
                    </div>
                </motion.div>
            </div>

            {/* Mouse follow effect */}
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
                        isDark ? "bg-white/90" : "bg-gray-700"
                    )}
                    initial={{ opacity: 0.3 }}
                    animate={{
                        opacity: [0.3, 0.9, 0.3],
                        scale: [0.85, 1.1, 0.85],
                    }}
                    transition={{
                        duration: 1.2,
                        repeat: Infinity,
                        delay: dot * 0.15,
                        ease: "easeInOut",
                    }}
                />
            ))}
        </div>
    );
}
