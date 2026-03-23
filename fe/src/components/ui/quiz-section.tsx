"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"

const CheckCircle = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
)

const XCircle = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
)

const Trophy = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138z"
    />
  </svg>
)

const Star = ({ className }: { className?: string }) => (
  <svg className={className} fill="currentColor" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
    />
  </svg>
)

const ChevronLeft = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
  </svg>
)

const ChevronRight = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
)

const Gift = ({ className }: { className?: string }) => (
  <svg className={className} fill="currentColor" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"
    />
  </svg>
)

// API response interface from backend
export interface QuizQuestion {
  question: string
  options: string[]
  correct_index: number
  feedback: string
}

interface QuizSectionProps {
  isDark: boolean
  questions: QuizQuestion[]
  onClose?: () => void
}

export function QuizSection({ isDark, questions, onClose }: QuizSectionProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [showFeedback, setShowFeedback] = useState(false)
  const [quizCompleted, setQuizCompleted] = useState(false)
  const [answers, setAnswers] = useState<(number | null)[]>(Array(questions.length).fill(null))

  const handleAnswerSelect = (answerIndex: number) => {
    if (selectedAnswer !== null) return

    setSelectedAnswer(answerIndex)
    setShowFeedback(true)

    const newAnswers = [...answers]
    newAnswers[currentQuestion] = answerIndex
    setAnswers(newAnswers)

    if (answerIndex === questions[currentQuestion].correct_index) {
      setScore(score + 1)
    }
  }

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
      setSelectedAnswer(answers[currentQuestion + 1])
      setShowFeedback(answers[currentQuestion + 1] !== null)
    } else {
      setQuizCompleted(true)
    }
  }

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1)
      setSelectedAnswer(answers[currentQuestion - 1])
      setShowFeedback(answers[currentQuestion - 1] !== null)
    }
  }

  const resetQuiz = () => {
    setCurrentQuestion(0)
    setSelectedAnswer(null)
    setScore(0)
    setShowFeedback(false)
    setQuizCompleted(false)
    setAnswers(Array(questions.length).fill(null))
  }

  const calculateScore = (): number => {
    return answers.reduce((total: number, answer, index) => {
      if (answer === questions[index].correct_index) {
        return total + 1
      }
      return total
    }, 0)
  }

  const getScoreMessage = () => {
    const finalScore = calculateScore()
    const percentage = (finalScore / questions.length) * 100
    if (percentage >= 80) return "Excellent! You're a genius!"
    if (percentage >= 60) return "Great job! Keep it up!"
    if (percentage >= 40) return "Not bad! Keep learning!"
    return "Keep studying and try again!"
  }

  if (quizCompleted) {
    const finalScore = calculateScore()
    return (
      <div className={cn(
        "w-full rounded-2xl border shadow-xl backdrop-blur-xl",
        isDark
          ? "bg-white/[0.02] border-white/[0.05]"
          : "bg-white/80 border-gray-200"
      )}>
        <div className="text-center pb-8 p-6">
          <div className="relative mb-6">
            <div className={cn(
              "absolute inset-0 rounded-full blur-xl animate-ping",
              isDark
                ? "bg-violet-400/30"
                : "bg-violet-200/20"
            )}></div>
            <div className="relative flex justify-center">
              <div className="animate-bounce">
                <Trophy className={cn(
                  "w-20 h-20 drop-shadow-lg",
                  isDark ? "text-violet-400" : "text-violet-500"
                )} />
              </div>
            </div>
          </div>
          <h1 className={cn(
            "text-4xl font-bold bg-clip-text text-transparent mb-4",
            isDark
              ? "bg-gradient-to-r from-white/90 to-white/40"
              : "bg-gradient-to-r from-violet-600 to-indigo-600"
          )}>
            Quiz Complete!
          </h1>
          <p className={isDark ? "text-white/60 text-lg" : "text-gray-500 text-lg"}>
            Congratulations on completing the quiz!
          </p>
        </div>
        <div className="space-y-8 p-6">
          <div className="relative">
            <div className={cn(
              "absolute inset-0 rounded-2xl blur-sm",
              isDark
                ? "bg-violet-400/20"
                : "bg-violet-100/10"
            )}></div>
            <div className={cn(
              "relative rounded-2xl p-8 border",
              isDark
                ? "bg-white/[0.02] border-violet-400/30"
                : "bg-white border-violet-200/20"
            )}>
              <div className="text-center space-y-4">
                <div className={cn(
                  "text-7xl font-bold bg-clip-text text-transparent",
                  isDark
                    ? "bg-gradient-to-r from-violet-400 to-indigo-400"
                    : "bg-gradient-to-r from-violet-500 to-indigo-600"
                )}>
                  {finalScore}/{questions.length}
                </div>
                <div className={isDark ? "text-2xl text-white/70 font-medium" : "text-2xl text-gray-600 font-medium"}>
                  {Math.round((finalScore / questions.length) * 100)}% Correct
                </div>
                <div className="flex justify-center space-x-1 mt-6">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div
                      key={i}
                      className={`transition-all duration-300 ${i < Math.ceil((finalScore / questions.length) * 5) ? "animate-pulse" : ""
                        }`}
                      style={{ animationDelay: `${i * 100}ms` }}
                    >
                      <Star
                        className={`w-10 h-10 ${i < Math.ceil((finalScore / questions.length) * 5)
                          ? "text-yellow-400"
                          : isDark ? "text-white/20" : "text-gray-300/30"
                          }`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="text-center">
            <div className={cn(
              "inline-block rounded-full px-6 py-3 border",
              isDark
                ? "bg-violet-900/20 border-violet-400/30"
                : "bg-violet-50/10 border-violet-200/20"
            )}>
              <span className={isDark ? "text-lg font-medium text-white" : "text-lg font-medium text-gray-900"}>
                {getScoreMessage()}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-3">
            {questions.map((_, index) => (
              <div key={index} className="text-center">
                <div
                  className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-2 border-2 transition-all duration-300",
                    answers[index] === questions[index].correct_index
                      ? isDark
                        ? "bg-green-400/30 border-green-500 text-green-400"
                        : "bg-green-100/20 border-green-500 text-green-600"
                      : isDark
                        ? "bg-red-400/20 border-red-400/40 text-red-400"
                        : "bg-red-100/10 border-red-300/30 text-red-600"
                  )}
                >
                  {answers[index] === questions[index].correct_index ? (
                    <CheckCircle className="w-6 h-6" />
                  ) : (
                    <XCircle className="w-6 h-6" />
                  )}
                </div>
                <span className={isDark ? "text-sm text-white/60" : "text-sm text-gray-600"}>Q{index + 1}</span>
              </div>
            ))}
          </div>

          <div className="flex justify-center gap-4 pt-4">
            <button
              onClick={resetQuiz}
              className={cn(
                "px-8 py-3 text-lg font-medium shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 active:scale-95 rounded-lg",
                isDark
                  ? "bg-white text-[#0A0A0B]"
                  : "bg-violet-600 text-white hover:bg-violet-700"
              )}
            >
              Take Quiz Again
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className={cn(
                  "px-8 py-3 text-lg font-medium transition-all duration-300 rounded-lg border",
                  isDark
                    ? "border-white/20 text-white/70 hover:bg-white/10"
                    : "border-gray-300 text-gray-700 hover:bg-gray-100"
                )}
              >
                Close
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={cn(
      "w-full rounded-2xl border shadow-xl backdrop-blur-xl",
      isDark
        ? "bg-white/[0.02] border-white/[0.05]"
        : "bg-white/80 border-gray-200"
    )}>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div className={cn("text-sm font-medium", isDark ? "text-white/60" : "text-gray-600")}>
            Question {currentQuestion + 1} of {questions.length}
          </div>
          <div className={cn("text-sm font-medium", isDark ? "text-white/60" : "text-gray-600")}>
            Score: {calculateScore()}/{answers.filter((a) => a !== null).length}
          </div>
        </div>

        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            {questions.map((_, index) => (
              <div key={index} className="flex flex-col items-center space-y-2">
                <div
                  className={`relative transition-all duration-500 ${index <= currentQuestion ? "animate-bounce" : ""
                    }`}
                >
                  <Gift
                    className={cn(
                      "w-8 h-8 transition-all duration-300",
                      answers[index] !== null
                        ? answers[index] === questions[index].correct_index
                          ? "text-green-500"
                          : "text-red-500"
                        : index === currentQuestion
                          ? isDark ? "text-violet-400 animate-pulse" : "text-violet-600 animate-pulse"
                          : isDark ? "text-white/30" : "text-gray-400/40"
                    )}
                  />
                  {answers[index] !== null && (
                    <div className="absolute -top-1 -right-1">
                      {answers[index] === questions[index].correct_index ? (
                        <CheckCircle className={cn(
                          "w-4 h-4 text-green-500 rounded-full",
                          isDark ? "bg-[#0A0A0B]" : "bg-white"
                        )} />
                      ) : (
                        <XCircle className={cn(
                          "w-4 h-4 text-red-500 rounded-full",
                          isDark ? "bg-[#0A0A0B]" : "bg-white"
                        )} />
                      )}
                    </div>
                  )}
                </div>
                <div className={cn("text-xs", isDark ? "text-white/60" : "text-gray-600")}>{index + 1}</div>
              </div>
            ))}
          </div>

          <div className={cn(
            "w-full rounded-full h-3 overflow-hidden",
            isDark ? "bg-white/10" : "bg-gray-200"
          )}>
            <div
              className={cn(
                "h-3 rounded-full transition-all duration-700 ease-out shadow-sm",
                isDark
                  ? "bg-gradient-to-r from-violet-500 to-indigo-500"
                  : "bg-gradient-to-r from-violet-600 to-indigo-600"
              )}
              style={{ width: `${((currentQuestion + (showFeedback ? 1 : 0)) / questions.length) * 100}%` }}
            />
          </div>
        </div>

        <h2 className={cn(
          "text-2xl font-bold text-balance leading-tight mb-6",
          isDark ? "text-white" : "text-gray-900"
        )}>
          {questions[currentQuestion].question}
        </h2>
      </div>

      <div className="p-6">
        <div className="space-y-3 mb-6">
          {questions[currentQuestion].options.map((option, index) => {
            let buttonClass = cn(
              "w-full p-4 text-left border-2 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] rounded-lg cursor-pointer",
              isDark
                ? "hover:border-violet-500/60 hover:shadow-lg"
                : "hover:border-violet-400/50 hover:shadow-md"
            )
            let icon = null

            if (showFeedback) {
              if (index === questions[currentQuestion].correct_index) {
                buttonClass = cn(
                  buttonClass,
                  isDark
                    ? "bg-green-400/20 text-green-400 border-green-500 shadow-lg animate-pulse"
                    : "bg-green-100/10 text-green-600 border-green-500 shadow-lg animate-pulse"
                )
                icon = <CheckCircle className="w-5 h-5 ml-2" />
              } else if (index === selectedAnswer) {
                buttonClass = cn(
                  buttonClass,
                  isDark
                    ? "bg-red-400/20 text-red-400 border-red-500"
                    : "bg-red-100/10 text-red-600 border-red-500"
                )
                icon = <XCircle className="w-5 h-5 ml-2" />
              } else {
                buttonClass = cn(buttonClass, isDark ? "opacity-40" : "opacity-50")
              }
            } else {
              if (index === selectedAnswer) {
                buttonClass = cn(
                  buttonClass,
                  isDark
                    ? "bg-violet-500/20 border-violet-500"
                    : "bg-violet-100/10 border-violet-500"
                )
              } else {
                buttonClass = cn(
                  buttonClass,
                  isDark
                    ? "hover:bg-white/5 border-white/10"
                    : "hover:bg-gray-100/50 border-gray-200"
                )
              }
            }

            return (
              <button
                key={index}
                className={buttonClass}
                onClick={() => handleAnswerSelect(index)}
                disabled={showFeedback}
              >
                <div className="flex items-center justify-between w-full">
                  <span className={cn("text-base font-medium", isDark ? "text-white" : "text-gray-900")}>{option}</span>
                  {icon}
                </div>
              </button>
            )
          })}
        </div>

        {showFeedback && (
          <div className={cn(
            "mb-6 p-4 rounded-lg border",
            isDark
              ? "bg-white/[0.02] border-white/10"
              : "bg-gray-50 border-gray-200"
          )}>
            <div className="text-center">
              {selectedAnswer === questions[currentQuestion].correct_index ? (
                <div className="text-green-500 font-medium flex items-center justify-center space-x-2">
                  <CheckCircle className="w-5 h-5" />
                  <span>Correct! Well done!</span>
                </div>
              ) : (
                <div className={isDark ? "text-white/60" : "text-gray-600"}>
                  {questions[currentQuestion].feedback}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-between items-center">
          <button
            onClick={handlePrevious}
            disabled={currentQuestion === 0}
            className={cn(
              "flex items-center space-x-2 transition-all duration-300 transform hover:scale-105 active:scale-95 disabled:hover:scale-100 disabled:opacity-50 px-4 py-2 rounded-lg border",
              isDark
                ? "hover:bg-white/10 border-white/20"
                : "hover:bg-gray-100 border-gray-200"
            )}
          >
            <ChevronLeft className="w-4 h-4" />
            <span className={isDark ? "text-white" : "text-gray-700"}>Previous</span>
          </button>

          <div className={cn("text-sm", isDark ? "text-white/60" : "text-gray-600")}>
            {selectedAnswer !== null ? "Answer selected" : "Select an answer"}
          </div>

          <button
            onClick={handleNext}
            disabled={selectedAnswer === null}
            className={cn(
              "flex items-center space-x-2 text-white transition-all duration-300 transform hover:scale-105 active:scale-95 disabled:hover:scale-100 disabled:opacity-50 px-4 py-2 rounded-lg",
              isDark
                ? "bg-white text-[#0A0A0B] hover:bg-white/90"
                : "bg-violet-600 hover:bg-violet-700"
            )}
          >
            <span>{currentQuestion === questions.length - 1 ? "Finish" : "Next"}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
