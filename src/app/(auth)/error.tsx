"use client";

import { ErrorView, type ErrorBoundaryProps } from "@/components/error-view";

// Catches errors on the login and register pages.
export default function SegmentError(props: ErrorBoundaryProps) {
  return <ErrorView {...props} homeHref="/login" homeLabel="Back to log in" />;
}
