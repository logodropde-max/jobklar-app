import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Klassen zusammenführen (clsx + tailwind-merge). */
export function cn(...eingaben: ClassValue[]) {
  return twMerge(clsx(eingaben));
}
