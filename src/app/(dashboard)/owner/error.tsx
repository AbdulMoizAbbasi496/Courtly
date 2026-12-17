"use client";

import { ErrorView, type ErrorBoundaryProps } from "@/components/error-view";

// Catches errors in the owner area. The sidebar stays visible.
export default function SegmentError(props: ErrorBoundaryProps) {
  return <ErrorView {...props} homeHref="/owner/dashboard" homeLabel="Back to dashboard" />;
}
