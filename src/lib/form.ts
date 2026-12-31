"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type DefaultValues, type FieldValues } from "react-hook-form";
import { z } from "zod";

export function useZodForm<S extends z.ZodType<FieldValues, FieldValues>>(schema: S, defaultValues: DefaultValues<z.input<S>>) {
  return useForm<z.input<S>, unknown, z.output<S>>({ resolver: zodResolver(schema), defaultValues, mode: "onTouched" });
}
/** Indian mobile: ten digits starting 6 to 9, with or without +91 or a leading 0. */
export const cleanPhone = (s: string) => s.replace(/[\s\-()]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, "");
export const zPhone = z.string().refine((s) => /^[6-9]\d{9}$/.test(cleanPhone(s)), "Enter a 10-digit Indian mobile number");
export const zPhoneOpt = z.string().refine((s) => !s || /^[6-9]\d{9}$/.test(cleanPhone(s)), "Enter a 10-digit Indian mobile number");
export const zEmailOpt = z.string().refine((s) => !s || z.email().safeParse(s).success, "Enter a valid email address");
export const zText = (what: string, min = 1) => z.string().trim().min(min, `Enter ${what}`);
export const zNum = (min = 0, msg = "Enter a valid number") => z.number({ error: msg }).min(min, min === 0 ? "Cannot be negative" : `Must be at least ${min}`);
export const zDate = z.string().min(10, "Choose a date");
