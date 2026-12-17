"use client";

// Records one "court viewed" event each time a court page is opened.
// Client Component because it uses useEffect, which only runs in the browser.
// The _components folder is private: Next.js never turns it into a route.
import { useEffect } from "react";

export function CourtViewTracker() {
  useEffect(() => {
    // The court id is the last URL segment (/courts/<id>).
    const courtId = window.location.pathname.split("/").pop();
    // Step 14 sends this to the structured logger; owners will see view
    // counts on their dashboard.
    console.info(JSON.stringify({ event: "court_view", courtId, at: new Date().toISOString() }));
  }, []);

  return null;
}
