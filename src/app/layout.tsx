import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "할 일과 목표",
  description: "할 일을 주간 목표와 1년 목표에 연결해 관리합니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
