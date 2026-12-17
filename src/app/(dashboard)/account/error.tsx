"use client";

import { ErrorView, type ErrorBoundaryProps } from "@/components/error-view";

// Catches errors in the player area. The sidebar stays visible.
export default function SegmentError(props: ErrorBoundaryProps) {
  return <ErrorView {...props} homeHref="/account" homeLabel="Back to my account" />;
}
