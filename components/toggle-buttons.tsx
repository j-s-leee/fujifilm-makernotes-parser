"use client";

import { type ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";

interface ToggleButtonsProps<T extends string> {
  /** Accessible name of the group. */
  label: string;
  value: T;
  options: { value: T; label: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
}

/**
 * Picks one of a few options. Built from Button because Astryx's
 * SegmentedControl adds over 50 KB (gzipped) of gesture code to the page.
 */
export function ToggleButtons<T extends string>({
  label,
  value,
  options,
  onChange,
}: ToggleButtonsProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1">
      {options.map((option) => (
        <Button
          key={option.value}
          label={option.label}
          icon={option.icon}
          size="sm"
          variant={option.value === value ? "secondary" : "ghost"}
          aria-pressed={option.value === value}
          onClick={() => option.value !== value && onChange(option.value)}
        />
      ))}
    </div>
  );
}
