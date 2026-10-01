"use client";

import { animate, useMotionValue, useReducedMotion, useTransform, motion } from "motion/react";
import { useEffect } from "react";

import { cn } from "@/lib/utils";

/** Número que conta até o delta (+18 / -14) ao aparecer. */
export function PointsDelta({ value, className }: { value: number; className?: string }) {
  const reduceMotion = useReducedMotion();
  const mv = useMotionValue(reduceMotion ? value : 0);
  const text = useTransform(mv, (v) => `${v >= 0 ? "+" : ""}${Math.round(v)}`);
  useEffect(() => {
    if (reduceMotion) return;
    const controls = animate(mv, value, { duration: 1.1, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [mv, value, reduceMotion]);
  return <motion.span className={cn("tabular-nums", value >= 0 ? "text-success" : "text-danger", className)}>{text}</motion.span>;
}
