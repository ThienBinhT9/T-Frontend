"use client";

export default function GlobalError({
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <html>
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "16px",
          textAlign: "center",
          padding: "24px",
          fontFamily: "system-ui, sans-serif",
          background: "#ffffff",
          color: "#18181b",
        }}
      >
        <span style={{ fontSize: "48px" }}>⚠️</span>
        <h1 style={{ fontSize: "20px", fontWeight: 700, margin: 0 }}>Đã xảy ra lỗi nghiêm trọng</h1>
        <p style={{ fontSize: "14px", color: "#71717a", margin: 0, maxWidth: "360px" }}>
          Ứng dụng gặp sự cố không thể khắc phục. Vui lòng thử lại.
        </p>
        <div style={{ display: "flex", gap: "12px" }}>
          <button
            onClick={() => unstable_retry()}
            style={{
              padding: "10px 20px",
              background: "#3f9b68",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: 500,
            }}
          >
            Thử lại
          </button>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: "10px 20px",
              background: "transparent",
              color: "#18181b",
              border: "1px solid #e4e4e7",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: 500,
            }}
          >
            Tải lại trang
          </button>
        </div>
      </body>
    </html>
  );
}
