"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  side?: "bottom" | "top" | "left" | "right";
}

const Sheet = ({ open, onOpenChange, children, side = "bottom" }: SheetProps) => {
  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        onClick={() => onOpenChange(false)}
      />
      <div
        className={cn(
          "fixed z-50 gap-4 bg-surface p-6 shadow-lg transition ease-in-out data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=open]:duration-500",
          side === "bottom" && "bottom-0 left-0 right-0 w-full max-h-[90vh] rounded-t-[16px] data-[state=open]:slide-in-from-bottom-full data-[state=closed]:slide-out-to-bottom-full",
          side === "top" && "top-0 left-0 right-0 w-full max-h-[90vh] rounded-b-[16px] data-[state=open]:slide-in-from-top-full data-[state=closed]:slide-out-to-top-full",
          side === "left" && "top-0 left-0 bottom-0 h-full max-w-[90vw] rounded-r-[16px] data-[state=open]:slide-in-from-left-full data-[state=closed]:slide-out-to-left-full",
          side === "right" && "top-0 right-0 bottom-0 h-full max-w-[90vw] rounded-l-[16px] data-[state=open]:slide-in-from-right-full data-[state=closed]:slide-out-to-right-full",
        )}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Sheet</h2>
          <button
            onClick={() => onOpenChange(false)}
            className="rounded-[8px] p-1 text-text-secondary/50 hover:text-text-secondary"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </>
  );
};

const SheetTrigger = ({ children, onClick }: { children: React.ReactNode; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="inline-flex items-center justify-center">
    {children}
  </button>
);

const SheetContent = ({ children, open, onOpenChange, side = "bottom", className, heading }: { children: React.ReactNode; open: boolean; onOpenChange: (open: boolean) => void; side?: "bottom" | "top" | "left" | "right"; className?: string; heading?: React.ReactNode }) => {
  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        onClick={() => onOpenChange(false)}
      />
      <div
        className={cn(
          "fixed z-50 gap-4 bg-surface p-6 shadow-lg transition ease-in-out data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=open]:duration-500",
          side === "bottom" && "bottom-0 left-0 right-0 w-full max-h-[90vh] rounded-t-[16px] data-[state=open]:slide-in-from-bottom-full data-[state=closed]:slide-out-to-bottom-full",
          side === "top" && "top-0 left-0 right-0 w-full max-h-[90vh] rounded-b-[16px] data-[state=open]:slide-in-from-top-full data-[state=closed]:slide-out-to-top-full",
          side === "left" && "top-0 left-0 bottom-0 h-full max-w-[90vw] rounded-r-[16px] data-[state=open]:slide-in-from-left-full data-[state=closed]:slide-out-to-left-full",
          side === "right" && "top-0 right-0 bottom-0 h-full max-w-[90vw] rounded-l-[16px] data-[state=open]:slide-in-from-right-full data-[state=closed]:slide-out-to-right-full",
          className
        )}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 mb-4">
          <div className="min-w-0 flex-1">{heading}</div>
          <button
            onClick={() => onOpenChange(false)}
            className="rounded-[8px] p-1 text-text-secondary/50 hover:text-text-secondary"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </>
  );
};

const SheetHeader = ({ children }: { children: React.ReactNode }) => (
  <div className="flex flex-col space-y-2 mb-4">{children}</div>
);

const SheetFooter = ({ children }: { children: React.ReactNode }) => (
  <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 mt-4">{children}</div>
);

const SheetTitle = ({ children }: { children: React.ReactNode }) => (
  <h3 className="text-lg font-semibold">{children}</h3>
);

const SheetDescription = ({ children }: { children: React.ReactNode }) => (
  <p className="text-sm text-text-secondary">{children}</p>
);

const SheetClose = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} className="rounded-[8px] p-1 text-text-secondary/50 hover:text-text-secondary" aria-label="Close">
    <X className="h-5 w-5" />
  </button>
);

export {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
  SheetClose,
};