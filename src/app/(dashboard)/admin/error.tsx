"use client";

import { ErrorView, type ErrorBoundaryProps } from "@/components/error-view";

// Catches errors in the admin area. The sidebar stays visible.
export default function SegmentError(props: ErrorBoundaryProps) {
  return <ErrorView {...props} homeHref="/admin" homeLabel="Back to admin" />;
}
