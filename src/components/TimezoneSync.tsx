"use client";
import { useEffect } from "react";
import { saveTimezone } from "@/lib/timezone-action";

/** Keeps "today" correct by recording the device's timezone when it changes. */
export function TimezoneSync({ saved }: { saved: string }) {
  useEffect(() => {
    const current = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (current && current !== saved) void saveTimezone(current);
  }, [saved]);
  return null;
}
