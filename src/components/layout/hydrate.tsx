"use client";
import { useEffect } from "react";
import { hydrate } from "@/lib/store";
export function Hydrate() { useEffect(hydrate, []); return null; }
