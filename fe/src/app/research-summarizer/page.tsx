"use client";

import * as React from "react";
import { useEffect, useRef, useCallback, useState } from "react";
import { cn } from "@/lib/utils";
import {
    ArrowUpIcon,
    XIcon,
    LoaderIcon,
    Sparkles,
    Command,
    Lightbulb,
    Sun,
    Moon,
    Home,
    MessageSquare,
    BookOpen,
    FileSearch,
    Search,
    Download,
    HelpCircle,
    FileText,
    GitCompare,
    List,
    ExternalLink,
    CheckCircle2,
    Clock,
    AlertCircle,
    Send as SendIcon,
    ChevronDown,
    Paperclip,
    Upload,
    ChevronUp,
    LogOut,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { CircleMenu } from "@/components/ui/circle-menu";
import { logout } from "@/app/actions/auth";

// Theme configuration
const themes = {
    dark: {
        bg: "bg-[#0A0A0B]",
        text: "text-white",
        textMuted: "text-white/60",
        accentText: "text-emerald-400",
        gradientText: "bg-gradient-to-r from-white/90 to-white/40",
        border: "border-white/[0.05]",
        inputBg: "bg-white/[0.02]",
        buttonBg: "bg-white/10",
        buttonText: "text-white",
    },
    light: {
        bg: "bg-gradient-to-br from-slate-50 via-white to-emerald-50",
        text: "text-gray-900",
        textMuted: "text-gray-500",
        accentText: "text-emerald-600",
        gradientText: "bg-gradient-to-r from-emerald-600 to-teal-600",
        border: "border-gray-200",
        inputBg: "bg-white",
        buttonBg: "bg-gray-100",
        buttonText: "text-gray-900",
    },
};

// API Configuration
const API_BASE_URL = "http://localhost:8002/api/v1";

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
                            isDark ? "ring-emerald-500/30" : "ring-emerald-500/40"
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

// Type definitions for API responses
interface ArxivPaper {
    arxiv_id: string;
    title: string;
    authors: string[];
    abstract: string;
    published: string;
    pdf_url: string;
    arxiv_url: string;
}

interface IndexedPaper {
    id: string;
    title: string;
    authors: string[];
    status: string;
    source: string;
    created_at: string;
    arxiv_id?: string;
}

interface SourceChunk {
    paper_id: string;
    paper_title: string;
    chunk_text: string;
    section_name?: string;
    relevance_score: number;
}

interface QueryResponse {
    query_id: string;
    question: string;
    answer: string;
    sources: SourceChunk[];
    confidence_score?: number;
    response_time_ms: number;
}

interface PaperSummary {
    paper_id: string;
    title: string;
    abstract_summary: string;
    main_contribution: string;
    section_summaries?: Array<{ section_name: string; summary: string }>;
    key_findings?: Array<{ finding: string; significance: string }>;
    methodology?: { approach: string; techniques: string[] };
}

// Comparison types matching backend schemas
interface PaperComparisonItem {
    paper_id: string;
    title: string;
    authors: string[];
    publication_date?: string;
}

interface ComparisonAspect {
    aspect_name: string;
    comparisons: Record<string, string>; // {paper_id: description}
    summary: string;
}

interface ComparisonTableRow {
    aspect: string;
    values: Record<string, string>; // {paper_id: value}
}

interface ComparisonTable {
    headers: string[]; // Paper titles
    rows: ComparisonTableRow[];
}

interface PaperComparison {
    papers: PaperComparisonItem[];
    aspects: ComparisonAspect[];
    table?: ComparisonTable;
    overall_summary: string;
    key_differences: string[];
    key_similarities: string[];
    generated_at: string;
}

export default function ResearchSummarizerPage() {
    const [isDark, setIsDark] = useState(true);
    const [value, setValue] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [activeSuggestion, setActiveSuggestion] = useState<number>(-1);
    const [showCommandPalette, setShowCommandPalette] = useState(false);
    const [recentCommand, setRecentCommand] = useState<string | null>(null);
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
    const { textareaRef, adjustHeight } = useAutoResizeTextarea({
        minHeight: 60,
        maxHeight: 200,
    });
    const [inputFocused, setInputFocused] = useState(false);
    const commandPaletteRef = useRef<HTMLDivElement>(null);

    // Data states
    const [userPrompt, setUserPrompt] = useState<string | null>(null);
    const [searchResults, setSearchResults] = useState<ArxivPaper[] | null>(null);
    const [indexedPapers, setIndexedPapers] = useState<IndexedPaper[] | null>(null);
    const [queryResponse, setQueryResponse] = useState<QueryResponse | null>(null);
    const [summaryData, setSummaryData] = useState<PaperSummary | null>(null);
    const [selectedPapers, setSelectedPapers] = useState<Set<string>>(new Set());
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [ingestingPapers, setIngestingPapers] = useState<Set<string>>(new Set());
    const [comparisonData, setComparisonData] = useState<PaperComparison | null>(null);
    const [chatHistory, setChatHistory] = useState<{role: string, content: string}[]>([]);

    // File upload states
    const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState<Record<string, string>>({});
    const fileInputRef = useRef<HTMLInputElement>(null);

    // File upload constants
    const MAX_FILES = 5;
    const MAX_FILE_SIZE_MB = 15;
    const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

    const theme = isDark ? themes.dark : themes.light;

    const toggleTheme = () => setIsDark(!isDark);

    const handleLogout = async () => {
        await logout();
    };

    const commandSuggestions: CommandSuggestion[] = [
        {
            icon: <Search className="w-4 h-4" />,
            label: "Search ArXiv",
            description: "Search for papers on ArXiv",
            prefix: "/search",
        },
        {
            icon: <Download className="w-4 h-4" />,
            label: "Ingest Paper",
            description: "Ingest paper from ArXiv ID",
            prefix: "/ingest",
        },
        {
            icon: <List className="w-4 h-4" />,
            label: "List Papers",
            description: "Show all indexed papers",
            prefix: "/papers",
        },
        {
            icon: <HelpCircle className="w-4 h-4" />,
            label: "Ask Question",
            description: "Ask about selected papers",
            prefix: "/ask",
        },
        {
            icon: <FileText className="w-4 h-4" />,
            label: "Get Summary",
            description: "Summarize a paper",
            prefix: "/summary",
        },
        {
            icon: <GitCompare className="w-4 h-4" />,
            label: "Compare Papers",
            description: "Compare selected papers",
            prefix: "/compare",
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
        setUserPrompt(input);
        setValue("");
        adjustHeight(true);
        setIsLoading(true);
        setErrorMessage(null);

        // Clear previous results
        setSearchResults(null);
        setQueryResponse(null);
        setSummaryData(null);
        setComparisonData(null);

        try {
            // Parse command
            if (input.startsWith("/search ")) {
                const query = input.substring(8).trim();
                await handleSearch(query);
            } else if (input.startsWith("/ingest ")) {
                const arxivId = input.substring(8).trim();
                await handleIngest(arxivId);
            } else if (input.startsWith("/papers")) {
                await handleListPapers();
            } else if (input.startsWith("/ask ")) {
                const question = input.substring(5).trim();
                await handleAsk(question);
            } else if (input.startsWith("/summary ")) {
                const paperId = input.substring(9).trim();
                await handleSummary(paperId);
            } else if (input.startsWith("/compare")) {
                await handleCompare();
            } else {
                // Default to asking a question
                await handleAsk(input);
            }
        } catch (error) {
            console.error("Error:", error);
            setErrorMessage(error instanceof Error ? error.message : "An error occurred");
        } finally {
            setIsLoading(false);
            // Clear selected papers after operation to return to default state
            setSelectedPapers(new Set());
        }
    };

    const handleSearch = async (query: string) => {
        const response = await fetch(`${API_BASE_URL}/papers/search`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query, max_results: 10, sort_by: "relevance" }),
        });

        if (!response.ok) throw new Error("Search failed");

        const data = await response.json();
        setSearchResults(data.data?.results || []);
    };

    const handleIngest = async (arxivId: string) => {
        setIngestingPapers(prev => new Set(prev).add(arxivId));

        try {
            const response = await fetch(`${API_BASE_URL}/papers/arxiv`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ arxiv_id: arxivId }),
            });

            if (!response.ok) throw new Error("Ingestion failed");

            const data = await response.json();
            // Refresh paper list
            await handleListPapers();
            setErrorMessage(null);
        } finally {
            setIngestingPapers(prev => {
                const next = new Set(prev);
                next.delete(arxivId);
                return next;
            });
        }
    };

    const handleListPapers = async () => {
        const response = await fetch(`${API_BASE_URL}/papers`);

        if (!response.ok) throw new Error("Failed to fetch papers");

        const data = await response.json();
        setIndexedPapers(data.data?.papers || []);
    };

    const handleAsk = async (question: string) => {
        const paperIds = selectedPapers.size > 0 ? Array.from(selectedPapers) : undefined;

        const response = await fetch(`${API_BASE_URL}/query`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                question,
                paper_ids: paperIds,
                max_sources: 5,
                chat_history: chatHistory,
            }),
        });

        if (!response.ok) throw new Error("Query failed");

        const data = await response.json();
        const answer = data.data?.answer || "No answer returned.";
        setQueryResponse(data.data);

        // Append this turn to chat history for future requests
        setChatHistory(prev => [
            ...prev,
            { role: "user", content: question },
            { role: "assistant", content: answer },
        ]);
    };

    const handleSummary = async (paperId: string) => {
        const response = await fetch(
            `${API_BASE_URL}/papers/${paperId}/summary?include_sections=true&include_key_findings=true`
        );

        if (!response.ok) throw new Error("Failed to get summary");

        const data = await response.json();
        setSummaryData(data.data?.summary);
    };

    const handleCompare = async () => {
        if (selectedPapers.size < 2) {
            setErrorMessage("Please select at least 2 papers to compare");
            return;
        }

        const response = await fetch(`${API_BASE_URL}/papers/compare`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                paper_ids: Array.from(selectedPapers),
                comparison_aspects: ["methodology", "results", "datasets", "contributions"],
                include_table: true,
            }),
        });

        if (!response.ok) throw new Error("Comparison failed");

        const data = await response.json();
        // Store the full comparison data
        setComparisonData(data.data?.comparison);
    };

    const togglePaperSelection = (paperId: string) => {
        setSelectedPapers(prev => {
            const next = new Set(prev);
            if (next.has(paperId)) {
                next.delete(paperId);
            } else {
                next.add(paperId);
            }
            return next;
        });
    };

    // File upload handlers
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        // Validate file count
        if (uploadedFiles.length + files.length > MAX_FILES) {
            setErrorMessage(`Maximum ${MAX_FILES} files allowed`);
            return;
        }

        // Validate each file
        const validFiles: File[] = [];
        for (const file of files) {
            // Check if file is already selected
            if (uploadedFiles.some(f => f.name === file.name && f.size === file.size)) {
                continue;
            }

            // Check file type
            if (!file.name.toLowerCase().endsWith('.pdf')) {
                setErrorMessage(`Only PDF files are allowed: ${file.name}`);
                continue;
            }
            // Check file size
            if (file.size > MAX_FILE_SIZE_BYTES) {
                setErrorMessage(`File too large (max ${MAX_FILE_SIZE_MB}MB): ${file.name}`);
                continue;
            }
            validFiles.push(file);
        }

        if (validFiles.length > 0) {
            setUploadedFiles(prev => [...prev, ...validFiles]);
            setErrorMessage(null);
        }

        // Reset input
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const removeUploadedFile = (index: number) => {
        setUploadedFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleUploadAndSummarize = async () => {
        if (uploadedFiles.length === 0) return;

        setIsUploading(true);
        setErrorMessage(null);

        try {
            for (const file of uploadedFiles) {
                // Update progress
                setUploadProgress(prev => ({ ...prev, [file.name]: 'Uploading...' }));

                // Upload file
                const formData = new FormData();
                formData.append('file', file);

                const uploadResponse = await fetch(`${API_BASE_URL}/papers/upload`, {
                    method: 'POST',
                    body: formData,
                });

                let paperId: string | undefined;

                if (!uploadResponse.ok) {
                    const error = await uploadResponse.json();

                    // Handle duplicate file upload
                    if (uploadResponse.status === 409) {
                        const match = error.detail?.match(/ID: ([a-f0-9]+)/);
                        if (match && match[1]) {
                            // Use existing paper ID
                            paperId = match[1];
                            setUploadProgress(prev => ({ ...prev, [file.name]: 'File exists, retrieving summary...' }));
                        } else {
                            throw new Error(error.detail || 'Upload failed');
                        }
                    } else {
                        throw new Error(error.detail || 'Upload failed');
                    }
                } else {
                    const uploadData = await uploadResponse.json();
                    paperId = uploadData.data?.paper_id;
                }

                if (!paperId) {
                    throw new Error("Could not determine paper ID after upload or conflict resolution.");
                }

                setUploadProgress(prev => ({ ...prev, [file.name]: 'Processing...' }));

                // Wait for processing and generate summary
                // Poll for paper status until ready (max 3 minutes)
                let attempts = 0;
                let isReady = false;

                while (attempts < 90 && !isReady) {
                    await new Promise(resolve => setTimeout(resolve, 2000));

                    const statusResponse = await fetch(`${API_BASE_URL}/papers/${paperId}`);
                    if (statusResponse.ok) {
                        const statusData = await statusResponse.json();
                        const status = statusData.data?.paper?.status;

                        if (status === 'ready') {
                            isReady = true;
                        } else if (status === 'failed') {
                            throw new Error(`Processing failed: ${statusData.data?.paper?.processing_error || 'Unknown error'}`);
                        }
                    }
                    attempts++;
                }

                if (isReady) {
                    setUploadProgress(prev => ({ ...prev, [file.name]: 'Generating summary...' }));

                    // Generate 400-500 word summary
                    const summaryResponse = await fetch(
                        `${API_BASE_URL}/papers/${paperId}/summary?include_sections=true&include_key_findings=true&max_length=500`
                    );

                    if (summaryResponse.ok) {
                        const summaryData = await summaryResponse.json();
                        setSummaryData(summaryData.data?.summary);
                        setUploadProgress(prev => ({ ...prev, [file.name]: 'Complete ✓' }));
                    } else {
                        setUploadProgress(prev => ({ ...prev, [file.name]: 'Summary failed' }));
                    }
                } else {
                    setUploadProgress(prev => ({ ...prev, [file.name]: 'Timeout - check back later' }));
                }
            }

            // Refresh paper list
            await handleListPapers();

            // Clear uploaded files after successful upload
            setTimeout(() => {
                setUploadedFiles([]);
                setUploadProgress({});
            }, 2000);

        } catch (error) {
            console.error('Upload error:', error);
            setErrorMessage(error instanceof Error ? error.message : 'Upload failed');
        } finally {
            setIsUploading(false);
        }
    };

    const selectCommandSuggestion = (index: number) => {
        const selectedCommand = commandSuggestions[index];
        setValue(selectedCommand.prefix + ' ');
        setShowCommandPalette(false);

        setRecentCommand(selectedCommand.label);
        setTimeout(() => setRecentCommand(null), 2000);
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case "ready":
                return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
            case "parsing":
            case "indexing":
                return <Clock className="w-4 h-4 text-yellow-500 animate-pulse" />;
            case "failed":
                return <AlertCircle className="w-4 h-4 text-red-500" />;
            default:
                return <Clock className="w-4 h-4 text-gray-500" />;
        }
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
                    isDark ? "bg-emerald-500/10" : "bg-emerald-300/20"
                )} />
                <div className={cn(
                    "absolute bottom-0 right-1/4 w-96 h-96 rounded-full mix-blend-normal filter blur-[128px] animate-pulse delay-700",
                    isDark ? "bg-teal-500/10" : "bg-teal-300/20"
                )} />
                <div className={cn(
                    "absolute top-1/4 right-1/3 w-64 h-64 rounded-full mix-blend-normal filter blur-[96px] animate-pulse delay-1000",
                    isDark ? "bg-cyan-500/10" : "bg-cyan-300/20"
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
                        <FileSearch className={cn("w-7 h-7", theme.accentText)} />
                        <h1
                            className={cn(
                                "text-2xl font-medium tracking-tight bg-clip-text text-transparent",
                                theme.gradientText
                            )}
                        >
                            Research Summarizer
                        </h1>
                    </div>
                    <motion.p
                        className={cn("text-sm mt-1", theme.textMuted)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                    >
                        Search, analyze, and summarize research papers with AI
                    </motion.p>
                    {selectedPapers.size > 0 && (
                        <motion.div
                            className={cn(
                                "mt-2 text-xs px-3 py-1.5 rounded-full inline-flex items-center gap-2",
                                isDark ? "bg-emerald-500/20 text-emerald-400" : "bg-emerald-100 text-emerald-700"
                            )}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                        >
                            <CheckCircle2 className="w-3 h-3" />
                            {selectedPapers.size} paper(s) selected
                        </motion.div>
                    )}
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
                                    ? "bg-emerald-600/80 text-white"
                                    : "bg-emerald-600 text-white"
                            )}>
                                <p className="text-sm font-medium">{userPrompt}</p>
                            </div>
                        </motion.div>
                    )}

                    {/* Loading Indicator */}
                    {isLoading && (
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
                                        className={cn("w-2 h-2 rounded-full", isDark ? "bg-emerald-400" : "bg-emerald-600")}
                                        animate={{ y: [0, -4, 0] }}
                                        transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                                    />
                                    <motion.span
                                        className={cn("w-2 h-2 rounded-full", isDark ? "bg-emerald-400" : "bg-emerald-600")}
                                        animate={{ y: [0, -4, 0] }}
                                        transition={{ duration: 0.6, repeat: Infinity, delay: 0.15 }}
                                    />
                                    <motion.span
                                        className={cn("w-2 h-2 rounded-full", isDark ? "bg-emerald-400" : "bg-emerald-600")}
                                        animate={{ y: [0, -4, 0] }}
                                        transition={{ duration: 0.6, repeat: Infinity, delay: 0.3 }}
                                    />
                                </div>
                                <span className="text-sm">Processing your request...</span>
                            </div>
                        </motion.div>
                    )}

                    {/* Error Message */}
                    {errorMessage && (
                        <motion.div
                            className={cn(
                                "rounded-2xl border p-4",
                                isDark
                                    ? "bg-red-500/10 border-red-500/20 text-red-400"
                                    : "bg-red-50 border-red-200 text-red-600"
                            )}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            <div className="flex items-center gap-2">
                                <AlertCircle className="w-5 h-5" />
                                <p className="text-sm">{errorMessage}</p>
                            </div>
                        </motion.div>
                    )}

                    {/* Search Results */}
                    {searchResults && searchResults.length > 0 && (
                        <motion.div
                            className={cn(
                                "rounded-2xl border p-4 backdrop-blur-xl",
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
                                    <Search className="w-5 h-5 text-emerald-500" />
                                    ArXiv Search Results ({searchResults.length})
                                </h3>
                                <button
                                    onClick={() => setSearchResults(null)}
                                    className={cn(
                                        "p-1 rounded-lg transition-colors",
                                        isDark ? "hover:bg-white/10" : "hover:bg-gray-100"
                                    )}
                                >
                                    <XIcon className={cn("w-5 h-5", isDark ? "text-white/60" : "text-gray-500")} />
                                </button>
                            </div>
                            <div className="space-y-3 max-h-96 overflow-y-auto">
                                {searchResults.map((paper, index) => (
                                    <motion.div
                                        key={paper.arxiv_id}
                                        className={cn(
                                            "p-3 rounded-xl border transition-colors",
                                            isDark
                                                ? "bg-white/[0.02] border-white/[0.05] hover:bg-white/[0.05]"
                                                : "bg-gray-50 border-gray-200 hover:bg-gray-100"
                                        )}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                    >
                                        <div className="flex justify-between items-start gap-3">
                                            <div className="flex-1 min-w-0">
                                                <h4 className={cn(
                                                    "font-medium text-sm line-clamp-2",
                                                    isDark ? "text-white" : "text-gray-900"
                                                )}>
                                                    {paper.title}
                                                </h4>
                                                <p className={cn(
                                                    "text-xs mt-1",
                                                    isDark ? "text-white/50" : "text-gray-500"
                                                )}>
                                                    {paper.authors.slice(0, 3).join(", ")}
                                                    {paper.authors.length > 3 && " et al."}
                                                </p>
                                                <p className={cn(
                                                    "text-xs mt-1 line-clamp-2",
                                                    isDark ? "text-white/40" : "text-gray-400"
                                                )}>
                                                    {paper.abstract}
                                                </p>
                                            </div>
                                            <div className="flex flex-col gap-2">
                                                <a
                                                    href={paper.arxiv_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className={cn(
                                                        "p-2 rounded-lg transition-colors",
                                                        isDark
                                                            ? "bg-white/10 hover:bg-white/20"
                                                            : "bg-gray-200 hover:bg-gray-300"
                                                    )}
                                                >
                                                    <ExternalLink className="w-4 h-4" />
                                                </a>
                                                <motion.button
                                                    onClick={() => handleIngest(paper.arxiv_id)}
                                                    disabled={ingestingPapers.has(paper.arxiv_id)}
                                                    className={cn(
                                                        "p-2 rounded-lg transition-colors",
                                                        isDark
                                                            ? "bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400"
                                                            : "bg-emerald-100 hover:bg-emerald-200 text-emerald-700"
                                                    )}
                                                    whileTap={{ scale: 0.95 }}
                                                >
                                                    {ingestingPapers.has(paper.arxiv_id) ? (
                                                        <LoaderIcon className="w-4 h-4 animate-spin" />
                                                    ) : (
                                                        <Download className="w-4 h-4" />
                                                    )}
                                                </motion.button>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </motion.div>
                    )}

                    {/* Indexed Papers List */}
                    {indexedPapers && indexedPapers.length > 0 && (
                        <motion.div
                            className={cn(
                                "rounded-2xl border p-4 backdrop-blur-xl",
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
                                    <List className="w-5 h-5 text-emerald-500" />
                                    Indexed Papers ({indexedPapers.length})
                                </h3>
                                <button
                                    onClick={() => setIndexedPapers(null)}
                                    className={cn(
                                        "p-1 rounded-lg transition-colors",
                                        isDark ? "hover:bg-white/10" : "hover:bg-gray-100"
                                    )}
                                >
                                    <XIcon className={cn("w-5 h-5", isDark ? "text-white/60" : "text-gray-500")} />
                                </button>
                            </div>
                            <p className={cn("text-xs mb-3", isDark ? "text-white/50" : "text-gray-500")}>
                                Click to select papers for questions or comparison
                            </p>
                            <div className="space-y-2 max-h-72 overflow-y-auto">
                                {indexedPapers.map((paper, index) => (
                                    <motion.div
                                        key={paper.id}
                                        onClick={() => paper.status === "ready" && togglePaperSelection(paper.id)}
                                        className={cn(
                                            "p-3 rounded-xl border transition-all cursor-pointer",
                                            selectedPapers.has(paper.id)
                                                ? isDark
                                                    ? "bg-emerald-500/20 border-emerald-500/40"
                                                    : "bg-emerald-100 border-emerald-300"
                                                : isDark
                                                    ? "bg-white/[0.02] border-white/[0.05] hover:bg-white/[0.05]"
                                                    : "bg-gray-50 border-gray-200 hover:bg-gray-100",
                                            paper.status !== "ready" && "opacity-50 cursor-not-allowed"
                                        )}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.03 }}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={cn(
                                                "w-5 h-5 rounded border-2 flex items-center justify-center transition-colors",
                                                selectedPapers.has(paper.id)
                                                    ? "bg-emerald-500 border-emerald-500"
                                                    : isDark
                                                        ? "border-white/30"
                                                        : "border-gray-400"
                                            )}>
                                                {selectedPapers.has(paper.id) && (
                                                    <CheckCircle2 className="w-3 h-3 text-white" />
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className={cn(
                                                    "font-medium text-sm truncate",
                                                    isDark ? "text-white" : "text-gray-900"
                                                )}>
                                                    {paper.title}
                                                </h4>
                                                <p className={cn(
                                                    "text-xs",
                                                    isDark ? "text-white/50" : "text-gray-500"
                                                )}>
                                                    {paper.authors?.slice(0, 2).join(", ")}
                                                </p>
                                            </div>
                                            {getStatusIcon(paper.status)}
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </motion.div>
                    )}

                    {/* Query Response */}
                    {queryResponse && (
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
                                    <Sparkles className="w-5 h-5 text-emerald-500" />
                                    Answer
                                </h3>
                                <button
                                    onClick={() => setQueryResponse(null)}
                                    className={cn(
                                        "p-1 rounded-lg transition-colors",
                                        isDark ? "hover:bg-white/10" : "hover:bg-gray-100"
                                    )}
                                >
                                    <XIcon className={cn("w-5 h-5", isDark ? "text-white/60" : "text-gray-500")} />
                                </button>
                            </div>
                            <p className={cn(
                                "leading-relaxed whitespace-pre-wrap",
                                isDark ? "text-white/80" : "text-gray-700"
                            )}>
                                {queryResponse.answer}
                            </p>

                            {/* Sources */}
                            {queryResponse.sources && queryResponse.sources.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-white/10">
                                    <h4 className={cn(
                                        "text-sm font-medium mb-2 flex items-center gap-2",
                                        isDark ? "text-white/70" : "text-gray-600"
                                    )}>
                                        <FileText className="w-4 h-4" />
                                        Sources ({queryResponse.sources.length})
                                    </h4>
                                    <div className="space-y-2">
                                        {queryResponse.sources.map((source, index) => (
                                            <div
                                                key={index}
                                                className={cn(
                                                    "p-2 rounded-lg text-xs",
                                                    isDark ? "bg-white/[0.03]" : "bg-gray-50"
                                                )}
                                            >
                                                <p className={cn(
                                                    "font-medium",
                                                    isDark ? "text-white/80" : "text-gray-800"
                                                )}>
                                                    {source.paper_title}
                                                </p>
                                                <p className={cn(
                                                    "mt-1 line-clamp-2",
                                                    isDark ? "text-white/50" : "text-gray-500"
                                                )}>
                                                    {source.chunk_text}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {queryResponse.response_time_ms > 0 && (
                                <p className={cn(
                                    "text-xs mt-3",
                                    isDark ? "text-white/30" : "text-gray-400"
                                )}>
                                    Response time: {queryResponse.response_time_ms}ms
                                </p>
                            )}
                        </motion.div>
                    )}

                    {/* Summary View */}
                    {summaryData && (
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
                                    <FileText className="w-5 h-5 text-emerald-500" />
                                    Paper Summary
                                </h3>
                                <button
                                    onClick={() => setSummaryData(null)}
                                    className={cn(
                                        "p-1 rounded-lg transition-colors",
                                        isDark ? "hover:bg-white/10" : "hover:bg-gray-100"
                                    )}
                                >
                                    <XIcon className={cn("w-5 h-5", isDark ? "text-white/60" : "text-gray-500")} />
                                </button>
                            </div>

                            <h4 className={cn(
                                "font-semibold mb-2",
                                isDark ? "text-white" : "text-gray-900"
                            )}>
                                {summaryData.title}
                            </h4>

                            <div className="space-y-4">
                                <div>
                                    <h5 className={cn(
                                        "text-sm font-medium mb-1",
                                        isDark ? "text-emerald-400" : "text-emerald-600"
                                    )}>
                                        Abstract Summary
                                    </h5>
                                    <p className={cn(
                                        "text-sm",
                                        isDark ? "text-white/70" : "text-gray-600"
                                    )}>
                                        {summaryData.abstract_summary}
                                    </p>
                                </div>

                                <div>
                                    <h5 className={cn(
                                        "text-sm font-medium mb-1",
                                        isDark ? "text-emerald-400" : "text-emerald-600"
                                    )}>
                                        Main Contribution
                                    </h5>
                                    <p className={cn(
                                        "text-sm",
                                        isDark ? "text-white/70" : "text-gray-600"
                                    )}>
                                        {summaryData.main_contribution}
                                    </p>
                                </div>

                                {summaryData.key_findings && summaryData.key_findings.length > 0 && (
                                    <div>
                                        <h5 className={cn(
                                            "text-sm font-medium mb-2",
                                            isDark ? "text-emerald-400" : "text-emerald-600"
                                        )}>
                                            Key Findings
                                        </h5>
                                        <ul className="space-y-1">
                                            {summaryData.key_findings.map((finding, index) => (
                                                <li
                                                    key={index}
                                                    className={cn(
                                                        "text-sm flex items-start gap-2",
                                                        isDark ? "text-white/70" : "text-gray-600"
                                                    )}
                                                >
                                                    <span className="text-emerald-500 mt-1">•</span>
                                                    {finding.finding}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}

                    {/* Full Comparison View */}
                    {comparisonData && (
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
                                    <GitCompare className="w-5 h-5 text-emerald-500" />
                                    Paper Comparison ({comparisonData.papers?.length || 0} papers)
                                </h3>
                                <button
                                    onClick={() => setComparisonData(null)}
                                    className={cn(
                                        "p-1 rounded-lg transition-colors",
                                        isDark ? "hover:bg-white/10" : "hover:bg-gray-100"
                                    )}
                                >
                                    <XIcon className={cn("w-5 h-5", isDark ? "text-white/60" : "text-gray-500")} />
                                </button>
                            </div>

                            {/* Papers Being Compared */}
                            {comparisonData.papers && comparisonData.papers.length > 0 && (
                                <div className="mb-6">
                                    <h4 className={cn(
                                        "text-sm font-medium mb-2",
                                        isDark ? "text-emerald-400" : "text-emerald-600"
                                    )}>
                                        Papers Compared
                                    </h4>
                                    <div className="flex flex-wrap gap-2">
                                        {comparisonData.papers.map((paper, index) => (
                                            <div
                                                key={paper.paper_id}
                                                className={cn(
                                                    "px-3 py-1.5 rounded-lg text-xs",
                                                    isDark
                                                        ? "bg-white/[0.05] text-white/80"
                                                        : "bg-gray-100 text-gray-700"
                                                )}
                                            >
                                                <span className="font-medium">Paper {index + 1}:</span> {paper.title}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Overall Summary */}
                            <div className="mb-6">
                                <h4 className={cn(
                                    "text-sm font-medium mb-2",
                                    isDark ? "text-emerald-400" : "text-emerald-600"
                                )}>
                                    Overall Summary
                                </h4>
                                <p className={cn(
                                    "text-sm leading-relaxed",
                                    isDark ? "text-white/70" : "text-gray-600"
                                )}>
                                    {comparisonData.overall_summary}
                                </p>
                            </div>

                            {/* Comparison Table */}
                            {comparisonData.table && comparisonData.table.rows && comparisonData.table.rows.length > 0 && (
                                <div className="mb-6">
                                    <h4 className={cn(
                                        "text-sm font-medium mb-3",
                                        isDark ? "text-emerald-400" : "text-emerald-600"
                                    )}>
                                        📊 Comparison Table
                                    </h4>
                                    <div className="overflow-x-auto">
                                        <table className={cn(
                                            "w-full text-sm border-collapse",
                                            isDark ? "text-white/80" : "text-gray-700"
                                        )}>
                                            <thead>
                                                <tr className={cn(
                                                    isDark ? "bg-white/[0.05]" : "bg-gray-100"
                                                )}>
                                                    <th className={cn(
                                                        "px-4 py-2 text-left font-medium border",
                                                        isDark ? "border-white/10" : "border-gray-300"
                                                    )}>
                                                        Aspect
                                                    </th>
                                                    {comparisonData.table.headers.map((header, index) => (
                                                        <th
                                                            key={index}
                                                            className={cn(
                                                                "px-4 py-2 text-left font-medium border",
                                                                isDark ? "border-white/10" : "border-gray-300"
                                                            )}
                                                        >
                                                            {header}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {comparisonData.table.rows.map((row, rowIndex) => (
                                                    <tr
                                                        key={rowIndex}
                                                        className={cn(
                                                            rowIndex % 2 === 0
                                                                ? isDark ? "bg-white/[0.02]" : "bg-white"
                                                                : isDark ? "bg-white/[0.04]" : "bg-gray-50"
                                                        )}
                                                    >
                                                        <td className={cn(
                                                            "px-4 py-3 font-medium border align-top min-w-[100px]",
                                                            isDark ? "border-white/10 text-emerald-400" : "border-gray-300 text-emerald-600"
                                                        )}>
                                                            {row.aspect}
                                                        </td>
                                                        {comparisonData.table?.headers.map((header, colIndex) => (
                                                            <td
                                                                key={colIndex}
                                                                className={cn(
                                                                    "px-4 py-3 border text-xs leading-relaxed align-top",
                                                                    isDark ? "border-white/10 text-white/70" : "border-gray-300 text-gray-600"
                                                                )}
                                                                style={{ minWidth: "200px", maxWidth: "400px" }}
                                                            >
                                                                <div className="whitespace-pre-wrap break-words">
                                                                    {row.values[header] || row.values[Object.keys(row.values)[colIndex]] || "-"}
                                                                </div>
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* Aspect-by-Aspect Comparison */}
                            {comparisonData.aspects && comparisonData.aspects.length > 0 && (
                                <div className="mb-6">
                                    <h4 className={cn(
                                        "text-sm font-medium mb-3",
                                        isDark ? "text-emerald-400" : "text-emerald-600"
                                    )}>
                                        🔬 Detailed Aspect Comparison
                                    </h4>
                                    <div className="space-y-4">
                                        {comparisonData.aspects.map((aspect, index) => (
                                            <div
                                                key={index}
                                                className={cn(
                                                    "p-4 rounded-xl border",
                                                    isDark
                                                        ? "bg-white/[0.02] border-white/[0.05]"
                                                        : "bg-gray-50 border-gray-200"
                                                )}
                                            >
                                                <h5 className={cn(
                                                    "font-medium mb-2 capitalize",
                                                    isDark ? "text-white" : "text-gray-900"
                                                )}>
                                                    {aspect.aspect_name}
                                                </h5>
                                                {/* Individual paper comparisons */}
                                                <div className="space-y-2 mb-3">
                                                    {Object.entries(aspect.comparisons).map(([paperId, description], i) => (
                                                        <div
                                                            key={paperId}
                                                            className={cn(
                                                                "text-xs p-2 rounded-lg",
                                                                isDark ? "bg-white/[0.03]" : "bg-white"
                                                            )}
                                                        >
                                                            <span className={cn(
                                                                "font-medium",
                                                                isDark ? "text-emerald-400" : "text-emerald-600"
                                                            )}>
                                                                Paper {i + 1}:
                                                            </span>
                                                            <span className={isDark ? "text-white/60" : "text-gray-600"}>
                                                                {" "}{description}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                                {/* Aspect summary */}
                                                <div className={cn(
                                                    "text-xs p-2 rounded-lg border-l-2 border-emerald-500",
                                                    isDark ? "bg-emerald-500/10" : "bg-emerald-50"
                                                )}>
                                                    <span className={cn(
                                                        "font-medium",
                                                        isDark ? "text-emerald-400" : "text-emerald-600"
                                                    )}>
                                                        Summary:
                                                    </span>
                                                    <span className={isDark ? "text-white/70" : "text-gray-600"}>
                                                        {" "}{aspect.summary}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Key Differences */}
                            {comparisonData.key_differences && comparisonData.key_differences.length > 0 && (
                                <div className="mb-6">
                                    <h4 className={cn(
                                        "text-sm font-medium mb-2",
                                        isDark ? "text-red-400" : "text-red-600"
                                    )}>
                                        ⚡ Key Differences
                                    </h4>
                                    <ul className="space-y-1">
                                        {comparisonData.key_differences.map((diff, index) => (
                                            <li
                                                key={index}
                                                className={cn(
                                                    "text-sm flex items-start gap-2",
                                                    isDark ? "text-white/70" : "text-gray-600"
                                                )}
                                            >
                                                <span className="text-red-500 mt-0.5">•</span>
                                                {diff}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {/* Key Similarities */}
                            {comparisonData.key_similarities && comparisonData.key_similarities.length > 0 && (
                                <div className="mb-4">
                                    <h4 className={cn(
                                        "text-sm font-medium mb-2",
                                        isDark ? "text-blue-400" : "text-blue-600"
                                    )}>
                                        🔗 Key Similarities
                                    </h4>
                                    <ul className="space-y-1">
                                        {comparisonData.key_similarities.map((sim, index) => (
                                            <li
                                                key={index}
                                                className={cn(
                                                    "text-sm flex items-start gap-2",
                                                    isDark ? "text-white/70" : "text-gray-600"
                                                )}
                                            >
                                                <span className="text-blue-500 mt-0.5">•</span>
                                                {sim}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {/* Generated timestamp */}
                            {comparisonData.generated_at && (
                                <p className={cn(
                                    "text-xs mt-4 pt-4 border-t",
                                    isDark ? "text-white/30 border-white/10" : "text-gray-400 border-gray-200"
                                )}>
                                    Generated at: {new Date(comparisonData.generated_at).toLocaleString()}
                                </p>
                            )}
                        </motion.div>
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
                                                        : "bg-emerald-100 text-emerald-900"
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
                                            <div className={cn(
                                                "text-xs ml-auto",
                                                isDark ? "text-white/30" : "text-gray-400"
                                            )}>
                                                {suggestion.description}
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Selected Paper Mentions */}
                    {selectedPapers.size > 0 && indexedPapers && (
                        <motion.div
                            className={cn(
                                "px-4 pt-3 pb-2 flex flex-wrap gap-2",
                                isDark ? "border-b border-white/[0.03]" : "border-b border-gray-100"
                            )}
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                        >
                            {Array.from(selectedPapers).map((paperId) => {
                                const paper = indexedPapers.find(p => p.id === paperId);
                                if (!paper) return null;

                                // Truncate title for display
                                const displayTitle = paper.title.length > 40
                                    ? paper.title.substring(0, 40) + "..."
                                    : paper.title;

                                return (
                                    <motion.div
                                        key={paperId}
                                        className={cn(
                                            "group inline-flex items-center gap-1.5 pl-2 pr-1 py-1 rounded-full text-xs font-medium",
                                            "transition-all duration-200 cursor-default",
                                            isDark
                                                ? "bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-300 border border-emerald-500/30 hover:border-emerald-500/50"
                                                : "bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-700 border border-emerald-200 hover:border-emerald-300"
                                        )}
                                        initial={{ scale: 0.8, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        exit={{ scale: 0.8, opacity: 0 }}
                                        layout
                                    >
                                        <FileText className={cn(
                                            "w-3 h-3 flex-shrink-0",
                                            isDark ? "text-emerald-400" : "text-emerald-600"
                                        )} />
                                        <span className="max-w-[200px] truncate">
                                            {displayTitle}
                                        </span>
                                        <motion.button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                togglePaperSelection(paperId);
                                            }}
                                            className={cn(
                                                "ml-0.5 p-0.5 rounded-full transition-colors",
                                                isDark
                                                    ? "hover:bg-white/20 text-emerald-400/60 hover:text-emerald-300"
                                                    : "hover:bg-emerald-100 text-emerald-500/60 hover:text-emerald-700"
                                            )}
                                            whileHover={{ scale: 1.1 }}
                                            whileTap={{ scale: 0.9 }}
                                        >
                                            <XIcon className="w-3 h-3" />
                                        </motion.button>
                                    </motion.div>
                                );
                            })}
                            {selectedPapers.size > 0 && (
                                <motion.button
                                    onClick={() => setSelectedPapers(new Set())}
                                    className={cn(
                                        "inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs transition-colors",
                                        isDark
                                            ? "text-white/40 hover:text-white/60 hover:bg-white/5"
                                            : "text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                                    )}
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                >
                                    Clear all
                                </motion.button>
                            )}
                        </motion.div>
                    )}

                    {/* Uploaded Files Mentions */}
                    {uploadedFiles.length > 0 && (
                        <motion.div
                            className={cn(
                                "px-4 pt-3 pb-2 flex flex-wrap gap-2",
                                isDark ? "border-b border-white/[0.03]" : "border-b border-gray-100"
                            )}
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                        >
                            <span className={cn(
                                "text-xs flex items-center gap-1",
                                isDark ? "text-white/40" : "text-gray-400"
                            )}>
                                <Upload className="w-3 h-3" />
                                Files to upload:
                            </span>
                            {uploadedFiles.map((file, index) => {
                                const displayName = file.name.length > 30
                                    ? file.name.substring(0, 30) + "..."
                                    : file.name;
                                const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
                                const progress = uploadProgress[file.name];

                                return (
                                    <motion.div
                                        key={`${file.name}-${index}`}
                                        className={cn(
                                            "group inline-flex items-center gap-1.5 pl-2 pr-1 py-1 rounded-full text-xs font-medium",
                                            "transition-all duration-200 cursor-default",
                                            isDark
                                                ? "bg-gradient-to-r from-teal-500/20 to-cyan-500/20 text-teal-300 border border-teal-500/30 hover:border-teal-500/50"
                                                : "bg-gradient-to-r from-teal-50 to-cyan-50 text-teal-700 border border-teal-200 hover:border-teal-300"
                                        )}
                                        initial={{ scale: 0.8, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        exit={{ scale: 0.8, opacity: 0 }}
                                        layout
                                    >
                                        <Paperclip className={cn(
                                            "w-3 h-3 flex-shrink-0",
                                            isDark ? "text-teal-400" : "text-teal-600"
                                        )} />
                                        <span className="max-w-[200px] truncate">
                                            {displayName}
                                        </span>
                                        <span className={cn(
                                            "text-[10px]",
                                            isDark ? "text-teal-400/60" : "text-teal-500/60"
                                        )}>
                                            {progress || `${sizeMB}MB`}
                                        </span>
                                        {!isUploading && (
                                            <motion.button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    removeUploadedFile(index);
                                                }}
                                                className={cn(
                                                    "ml-0.5 p-0.5 rounded-full transition-colors",
                                                    isDark
                                                        ? "hover:bg-white/20 text-teal-400/60 hover:text-teal-300"
                                                        : "hover:bg-teal-100 text-teal-500/60 hover:text-teal-700"
                                                )}
                                                whileHover={{ scale: 1.1 }}
                                                whileTap={{ scale: 0.9 }}
                                            >
                                                <XIcon className="w-3 h-3" />
                                            </motion.button>
                                        )}
                                    </motion.div>
                                );
                            })}
                            {!isUploading && (
                                <motion.button
                                    onClick={() => setUploadedFiles([])}
                                    className={cn(
                                        "inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs transition-colors",
                                        isDark
                                            ? "text-white/40 hover:text-white/60 hover:bg-white/5"
                                            : "text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                                    )}
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                >
                                    Clear all
                                </motion.button>
                            )}
                        </motion.div>
                    )}

                    {/* Hidden File Input */}
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf"
                        multiple
                        onChange={handleFileSelect}
                        className="hidden"
                    />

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
                            }}
                            onBlur={() => {
                                setInputFocused(false);
                            }}
                            placeholder={selectedPapers.size > 0
                                ? "Ask about selected papers, or type / for commands..."
                                : "Type / for commands, or ask a question..."}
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

                            <motion.button
                                type="button"
                                onClick={() => { setValue("/papers "); handleSendMessage(); }}
                                whileTap={{ scale: 0.94 }}
                                className={cn(
                                    "px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-1.5",
                                    isDark
                                        ? "bg-white/10 text-white/70 hover:bg-white/20"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                )}
                            >
                                <List className="w-3 h-3" />
                                Papers
                            </motion.button>

                            {/* Upload Button */}
                            <motion.button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                whileTap={{ scale: 0.94 }}
                                disabled={isUploading}
                                className={cn(
                                    "px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-1.5",
                                    isDark
                                        ? "bg-white/10 text-white/70 hover:bg-white/20"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200",
                                    isUploading && "opacity-50 cursor-not-allowed"
                                )}
                            >
                                <Paperclip className="w-3 h-3" />
                                Upload PDF
                            </motion.button>

                            {/* Upload & Summarize Button */}
                            {uploadedFiles.length > 0 && (
                                <motion.button
                                    type="button"
                                    onClick={handleUploadAndSummarize}
                                    whileTap={{ scale: 0.94 }}
                                    disabled={isUploading}
                                    className={cn(
                                        "px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-1.5",
                                        isDark
                                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30"
                                            : "bg-emerald-100 text-emerald-700 border border-emerald-200 hover:bg-emerald-200"
                                    )}
                                    initial={{ scale: 0.9, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                >
                                    {isUploading ? (
                                        <LoaderIcon className="w-3 h-3 animate-spin" />
                                    ) : (
                                        <Upload className="w-3 h-3" />
                                    )}
                                    {isUploading ? 'Uploading...' : `Upload & Summarize (${uploadedFiles.length})`}
                                </motion.button>
                            )}
                        </div>

                        <motion.button
                            type="button"
                            onClick={handleSendMessage}
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.98 }}
                            disabled={isLoading || !value.trim()}
                            className={cn(
                                "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                                "flex items-center gap-2",
                                value.trim()
                                    ? isDark
                                        ? "bg-white text-[#0A0A0B] shadow-lg shadow-white/10"
                                        : "bg-emerald-600 text-white shadow-lg shadow-emerald-500/20"
                                    : isDark
                                        ? "bg-white/[0.05] text-white/40"
                                        : "bg-gray-100 text-gray-400"
                            )}
                        >
                            {isLoading ? (
                                <LoaderIcon className="w-4 h-4 animate-[spin_2s_linear_infinite]" />
                            ) : (
                                <SendIcon className="w-4 h-4" />
                            )}
                            <span>Send</span>
                        </motion.button>
                    </div>
                </motion.div>
            </div>

            {/* Cursor Follow Effect */}
            {inputFocused && (
                <motion.div
                    className={cn(
                        "fixed w-[50rem] h-[50rem] rounded-full pointer-events-none z-0 blur-[96px]",
                        isDark
                            ? "opacity-[0.02] bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500"
                            : "opacity-[0.05] bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400"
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
