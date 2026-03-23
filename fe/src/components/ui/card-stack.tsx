import React, { useState } from 'react';
import { motion, useMotionValue, useTransform, AnimatePresence } from 'framer-motion';
import { RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// Gradient backgrounds that work in both light and dark modes
const gradients = [
  'bg-gradient-to-br from-violet-500 via-purple-500 to-indigo-600',
  'bg-gradient-to-br from-rose-400 via-pink-500 to-fuchsia-600',
  'bg-gradient-to-br from-amber-400 via-orange-500 to-red-500',
  'bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-600',
  'bg-gradient-to-br from-blue-400 via-indigo-500 to-violet-600',
  'bg-gradient-to-br from-fuchsia-500 via-purple-600 to-indigo-700',
  'bg-gradient-to-br from-cyan-400 via-sky-500 to-blue-600',
  'bg-gradient-to-br from-lime-400 via-emerald-500 to-teal-600',
  'bg-gradient-to-br from-pink-400 via-rose-500 to-red-600',
  'bg-gradient-to-br from-yellow-400 via-amber-500 to-orange-600',
];

// Flashcard interface from API
export interface Flashcard {
  question: string;
  answer: string;
}

interface CardStackProps {
  isDark: boolean;
  flashcards: Flashcard[];
  onClose?: () => void;
}

export function CardStack({ isDark, flashcards, onClose }: CardStackProps) {
  // Shuffle gradients randomly for each card
  const getRandomGradient = () => gradients[Math.floor(Math.random() * gradients.length)];

  const cards = flashcards.map((card, index) => ({
    id: index + 1,
    question: card.question,
    answer: card.answer,
    gradient: getRandomGradient()
  }));

  const [cardStack, setCardStack] = useState(cards);
  const [dragDirection, setDragDirection] = useState<'up' | 'down' | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const dragY = useMotionValue(0);
  const rotateX = useTransform(dragY, [-200, 0, 200], [15, 0, -15]);

  // Configuration
  const offset = 10;
  const scaleStep = 0.06;
  const dimStep = 0.15;
  const stiff = 170;
  const damp = 26;
  const borderRadius = 16;
  const swipeThreshold = 50;

  const spring = {
    type: 'spring' as const,
    stiffness: stiff,
    damping: damp
  };

  const moveToEnd = () => {
    setCardStack(prev => [...prev.slice(1), prev[0]]);
    setCurrentIndex((prev) => (prev + 1) % cards.length);
    setShowAnswer(false);
  };

  const moveToStart = () => {
    setCardStack(prev => [prev[prev.length - 1], ...prev.slice(0, -1)]);
    setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length);
    setShowAnswer(false);
  };

  const resetCards = () => {
    setCardStack(cards);
    setCurrentIndex(0);
    setShowAnswer(false);
  };

  const handleDragEnd = (_: any, info: any) => {
    const velocity = info.velocity.y;
    const offsetY = info.offset.y;

    if (Math.abs(offsetY) > swipeThreshold || Math.abs(velocity) > 500) {
      if (offsetY < 0 || velocity < 0) {
        setDragDirection('up');
        setTimeout(() => {
          moveToEnd();
          setDragDirection(null);
        }, 150);
      } else {
        setDragDirection('down');
        setTimeout(() => {
          moveToStart();
          setDragDirection(null);
        }, 150);
      }
    }
    dragY.set(0);
  };

  return (
    <div className={cn(
      "w-full rounded-2xl border shadow-xl backdrop-blur-xl p-6",
      isDark
        ? "bg-white/[0.02] border-white/[0.05]"
        : "bg-white/80 border-gray-200"
    )}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className={cn(
            "text-xl font-bold",
            isDark ? "text-white" : "text-gray-900"
          )}>
            Flashcards
          </h2>
          <p className={cn(
            "text-sm",
            isDark ? "text-white/60" : "text-gray-500"
          )}>
            Card {currentIndex + 1} of {cards.length}
          </p>
        </div>
        <div className="flex gap-2">
          <motion.button
            onClick={resetCards}
            className={cn(
              "p-2 rounded-lg border transition-colors",
              isDark
                ? "bg-white/10 border-white/20 hover:bg-white/20"
                : "bg-gray-100 border-gray-200 hover:bg-gray-200"
            )}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            title="Reset"
          >
            <RotateCcw className={cn("w-4 h-4", isDark ? "text-white" : "text-gray-700")} />
          </motion.button>
          {onClose && (
            <motion.button
              onClick={onClose}
              className={cn(
                "px-3 py-2 rounded-lg border transition-colors text-sm font-medium",
                isDark
                  ? "border-white/20 text-white/70 hover:bg-white/10"
                  : "border-gray-200 text-gray-700 hover:bg-gray-100"
              )}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Close
            </motion.button>
          )}
        </div>
      </div>

      {/* Card Stack Container */}
      <div className="relative flex items-center justify-center">
        {/* Navigation Buttons */}
        <motion.button
          onClick={moveToStart}
          className={cn(
            "absolute left-0 z-20 p-3 rounded-full border backdrop-blur-sm transition-colors",
            isDark
              ? "bg-white/10 border-white/20 hover:bg-white/20"
              : "bg-white border-gray-200 hover:bg-gray-100"
          )}
          whileHover={{ scale: 1.1, x: -3 }}
          whileTap={{ scale: 0.9 }}
        >
          <ChevronLeft className={cn("w-5 h-5", isDark ? "text-white" : "text-gray-700")} />
        </motion.button>

        {/* Card Stack */}
        <div className="relative w-full max-w-md aspect-[3/2] mx-16">
          <ul className="relative w-full h-full m-0 p-0">
            <AnimatePresence>
              {cardStack.map(({ id, question, answer, gradient }, i) => {
                const isFront = i === 0;
                const brightness = Math.max(0.3, 1 - i * dimStep);
                const baseZ = cardStack.length - i;

                return (
                  <motion.li
                    key={id}
                    className={cn(
                      "absolute w-full h-full list-none overflow-hidden",
                      gradient,
                      isDark ? "border-2 border-white/10" : "border-2 border-white/50"
                    )}
                    style={{
                      borderRadius: `${borderRadius}px`,
                      cursor: isFront ? 'grab' : 'auto',
                      touchAction: 'none',
                      boxShadow: isFront
                        ? isDark ? '0 25px 50px rgba(0, 0, 0, 0.5)' : '0 25px 50px rgba(0, 0, 0, 0.2)'
                        : isDark ? '0 15px 30px rgba(0, 0, 0, 0.3)' : '0 15px 30px rgba(0, 0, 0, 0.1)',
                      rotateX: isFront ? rotateX : 0,
                      transformPerspective: 1000
                    }}
                    animate={{
                      top: `${i * -offset}%`,
                      scale: 1 - i * scaleStep,
                      filter: `brightness(${brightness})`,
                      zIndex: baseZ,
                      opacity: dragDirection && isFront ? 0 : 1
                    }}
                    exit={{
                      opacity: 0,
                      scale: 0.8,
                      transition: { duration: 0.2 }
                    }}
                    transition={spring}
                    drag={isFront ? 'y' : false}
                    dragConstraints={{ top: 0, bottom: 0 }}
                    dragElastic={0.7}
                    onDrag={(_, info) => {
                      if (isFront) {
                        dragY.set(info.offset.y);
                      }
                    }}
                    onDragEnd={handleDragEnd}
                    whileDrag={
                      isFront
                        ? {
                          zIndex: cardStack.length + 1,
                          cursor: 'grabbing',
                          scale: 1.05,
                        }
                        : {}
                    }
                    onClick={() => isFront && setShowAnswer(!showAnswer)}
                  >
                    {/* Card Content */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                      <AnimatePresence mode="wait">
                        {showAnswer && isFront ? (
                          <motion.div
                            key="answer"
                            initial={{ opacity: 0, rotateY: 90 }}
                            animate={{ opacity: 1, rotateY: 0 }}
                            exit={{ opacity: 0, rotateY: -90 }}
                            transition={{ duration: 0.3 }}
                            className="w-full"
                          >
                            <span className="text-white/60 text-xs font-medium uppercase tracking-wider mb-2 block">
                              Answer
                            </span>
                            <p className="text-white text-lg font-medium leading-relaxed">
                              {answer}
                            </p>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="question"
                            initial={{ opacity: 0, rotateY: -90 }}
                            animate={{ opacity: 1, rotateY: 0 }}
                            exit={{ opacity: 0, rotateY: 90 }}
                            transition={{ duration: 0.3 }}
                            className="w-full"
                          >
                            <span className="text-white/60 text-xs font-medium uppercase tracking-wider mb-2 block">
                              Question
                            </span>
                            <p className="text-white text-lg font-semibold leading-relaxed">
                              {question}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Tap hint for front card */}
                    {isFront && (
                      <div className="absolute bottom-4 left-0 right-0 text-center">
                        <span className="text-white/40 text-xs">
                          Tap to {showAnswer ? 'see question' : 'reveal answer'}
                        </span>
                      </div>
                    )}
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        </div>

        {/* Navigation Button Right */}
        <motion.button
          onClick={moveToEnd}
          className={cn(
            "absolute right-0 z-20 p-3 rounded-full border backdrop-blur-sm transition-colors",
            isDark
              ? "bg-white/10 border-white/20 hover:bg-white/20"
              : "bg-white border-gray-200 hover:bg-gray-100"
          )}
          whileHover={{ scale: 1.1, x: 3 }}
          whileTap={{ scale: 0.9 }}
        >
          <ChevronRight className={cn("w-5 h-5", isDark ? "text-white" : "text-gray-700")} />
        </motion.button>
      </div>

      {/* Progress Indicator */}
      <div className="flex justify-center gap-2 mt-6">
        {cards.map((_, i) => (
          <motion.div
            key={i}
            className={cn(
              "h-1.5 rounded-full transition-all duration-300",
              i === currentIndex % cards.length
                ? isDark ? 'bg-white w-8' : 'bg-violet-600 w-8'
                : isDark ? 'bg-white/30 w-1.5' : 'bg-gray-300 w-1.5'
            )}
            whileHover={{ scale: 1.2 }}
          />
        ))}
      </div>

      {/* Instructions */}
      <div className={cn(
        "text-center mt-4 text-sm",
        isDark ? "text-white/50" : "text-gray-500"
      )}>
        ↕️ Drag up/down • ← → Navigate • � Tap to flip
      </div>
    </div>
  );
}