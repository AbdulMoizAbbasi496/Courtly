"use client";

// Records one "court viewed" event each time a court page is opened.
// Client Component because it uses useEffect, which only runs in the browser.
// The _components folder is private: Next.js never turns it into a route.
import { useEffect } from "react";

export function CourtViewTracker() {
  useEffect(() => {
    // The court id is the last URL segment (/courts/<id>).
    const courtId = window.location.pathname.split("/").pop();
    // sendBeacon never delays the page and survives navigating away.
    navigator.sendBeacon(`/api/courts/${courtId}/view`);
  }, []);

  return null;
}
