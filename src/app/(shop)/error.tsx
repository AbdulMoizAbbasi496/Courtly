"use client";

import { ErrorView, type ErrorBoundaryProps } from "@/components/error-view";

// Catches errors in courts, venues and explore. The shop header stays visible.
export default function SegmentError(props: ErrorBoundaryProps) {
  return <ErrorView {...props} />;
}
