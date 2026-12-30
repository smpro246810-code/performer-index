import { ImageResponse } from "next/og";

export const size = {
  width: 64,
  height: 64,
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        alignItems: "center",
        background: "#173c34",
        borderRadius: "50%",
        color: "#d7ed9f",
        display: "flex",
        fontFamily: "Georgia, serif",
        fontSize: 29,
        height: 64,
        justifyContent: "center",
        letterSpacing: -2,
        width: 64,
      }}
    >
      pi
    </div>,
    size,
  );
}
