"use client";

import { ErrorView, type ErrorBoundaryProps } from "@/components/error-view";

// Catches errors on the home page and in the help centre.
export default function SegmentError(props: ErrorBoundaryProps) {
  return <ErrorView {...props} />;
}
