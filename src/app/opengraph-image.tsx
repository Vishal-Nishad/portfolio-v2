import { ImageResponse } from "next/og";
import { IMPACT_STATS, PROFILE } from "@/data/portfolio";

export const alt = `${PROFILE.name} – ${PROFILE.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "radial-gradient(circle at 15% 0%, #2e1065 0%, #07060d 55%)",
          color: "#f4f3ff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 26, color: "#a3a1b8" }}>
          {"<"}
          <span style={{ color: "#f4f3ff" }}>{PROFILE.name}</span>
          {" />"}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 800, letterSpacing: -2 }}>{PROFILE.name}</div>
          <div style={{ fontSize: 38, color: "#a78bfa", marginTop: 8 }}>
            {`${PROFILE.role} · Python · FastAPI · AWS Serverless`}
          </div>
        </div>
        <div style={{ display: "flex", gap: 48 }}>
          {IMPACT_STATS.slice(0, 3).map((s) => (
            <div key={s.label} style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 44, fontWeight: 700, color: "#22d3ee" }}>{s.value}</div>
              <div style={{ fontSize: 22, color: "#a3a1b8" }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
