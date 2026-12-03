"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "1rem",
          padding: "2rem",
          textAlign: "center",
          fontFamily: "system-ui, sans-serif",
          backgroundColor: "#ffffff",
          color: "#0a0a0a",
        }}
      >
        <h1 style={{ fontSize: "1.125rem", fontWeight: 600, margin: 0 }}>Something went wrong</h1>
        <p
          style={{ fontSize: "0.875rem", margin: 0, maxWidth: "28rem", overflowWrap: "break-word" }}
        >
          {error.message || "An unexpected error occurred."}
        </p>
        {error.digest ? (
          <p style={{ fontSize: "0.75rem", margin: 0, opacity: 0.7 }}>
            Error reference: {error.digest}
          </p>
        ) : null}
        <button
          type="button"
          onClick={reset}
          style={{
            marginTop: "0.5rem",
            padding: "0.5rem 1rem",
            borderRadius: "0.375rem",
            border: "1px solid #d4d4d4",
            backgroundColor: "#ffffff",
            color: "#0a0a0a",
            fontSize: "0.875rem",
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
