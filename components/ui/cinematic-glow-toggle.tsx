"use client";

import { cn } from "@/lib/utils";
import React, { useState } from "react";
import { motion } from "framer-motion";

export interface CinematicSwitchProps {
    isOn: boolean;
    onToggle: (state: boolean) => void;
}

export default function CinematicSwitch ({ isOn, onToggle }: CinematicSwitchProps) {
    return (
        <div
            className="inline-flex items-center gap-4 px-6 py-3 rounded-[2rem] bg-[var(--card-bg)] border border-[var(--border-color)] shadow-lg cursor-pointer w-max transition-all hover:scale-[1.02] hover:shadow-xl"
            onClick={() => onToggle(!isOn)}
        >
            {/* 'LIGHT' Label */}
            <span className={`text-xs font-bold tracking-wider transition-colors duration-300 ${isOn ? "text-[var(--text-secondary)] opacity-50" : "text-amber-500 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]"}`}>
                LIGHT
            </span>

            {/* Switch Track */}
            <motion.div
                className="relative w-16 h-8 rounded-full shadow-inner"
                initial={false}
                animate={{
                    backgroundColor: isOn ? "#14532d" : "#fefce8", // Green-900 vs Yellow-50
                }}
                transition={{ duration: 0.3 }}
            >
                {/* Switch Thumb */}
                <motion.div
                    className="absolute top-1 left-1 w-6 h-6 rounded-full shadow-md flex items-center justify-center overflow-hidden"
                    initial={false}
                    animate={{
                        x: isOn ? 32 : 0,
                        backgroundColor: isOn ? "#4ade80" : "#f59e0b", // Green-400 vs Amber-500
                        borderColor: isOn ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.4)"
                    }}
                    style={{ borderWidth: "1px" }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    whileTap={{ scale: 0.9 }}
                >
                    {/* Thumb Highlight (Gloss) */}
                    <div className="absolute top-1 left-1.5 w-2 h-1 bg-white/30 rounded-full blur-[1px]" />
                </motion.div>
            </motion.div>

            {/* 'DARK' Label */}
            <span className={`text-xs font-bold tracking-wider transition-colors duration-300 ${isOn ? "text-green-400 drop-shadow-[0_0_8px_rgba(74,222,128,0.5)]" : "text-[var(--text-secondary)] opacity-50"}`}>
                DARK
            </span>
        </div>
    );
};
