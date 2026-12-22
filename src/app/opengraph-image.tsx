import { ImageResponse } from "next/og";

export const alt = "Courtly: book padel, futsal, cricket and badminton courts";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Default share image, generated at build time. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 90, background: "#065f46", color: "white" }}>
        <div style={{ fontSize: 110, fontWeight: 700 }}>Courtly</div>
        <div style={{ fontSize: 44, marginTop: 16, color: "#d1fae5" }}>Book padel, futsal, cricket and badminton courts</div>
      </div>
    ),
    size,
  );
}
