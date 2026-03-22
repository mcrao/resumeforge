import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { createHash } from "crypto";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function md5Hash(text: string): string {
  return createHash("md5").update(text).digest("hex");
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function getScoreColor(score: number): string {
  if (score >= 80) return "text-green-600";
  if (score >= 60) return "text-amber-600";
  return "text-red-600";
}

export function getScoreBadgeColor(score: number): string {
  if (score >= 80) return "bg-green-100 text-green-800 border-green-200";
  if (score >= 60) return "bg-amber-100 text-amber-800 border-amber-200";
  return "bg-red-100 text-red-800 border-red-200";
}

export function getCompetitionColor(applicants: number): string {
  if (applicants < 25) return "bg-green-100 text-green-800";
  if (applicants <= 100) return "bg-amber-100 text-amber-800";
  return "bg-red-100 text-red-800";
}

// File validation
// PDF and Word documents only — TXT excluded for better UX
export const ACCEPTED_RESUME_TYPES = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "application/msword": [".doc"],
};

export const MAX_FILE_SIZE_MB = 10;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export function validateResumeFile(file: File): string | null {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File too large. Maximum size is ${MAX_FILE_SIZE_MB}MB.`;
  }
  const acceptedTypes = Object.keys(ACCEPTED_RESUME_TYPES);
  if (!acceptedTypes.includes(file.type)) {
    return "Invalid file type. Please upload a PDF or Word document (.docx, .doc).";
  }
  return null;
}
