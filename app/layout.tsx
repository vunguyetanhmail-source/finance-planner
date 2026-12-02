import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Finance Planner", // đặt tên tab trình duyệt
  description: "Quản lý thu chi và theo dõi mục tiêu tiết kiệm cá nhân.", // cung cấp mô tả cho công cụ tìm kiếm (không tự xuất hiện thành đoạn văn trên giao diện)
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi" // Thuộc tính này cho trình duyệt và trình đọc màn hình biết ngôn ngữ chính của trang. Nó không tự dịch nội dung.
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}<Toaster richColors closeButton position="top-right" visibleToasts={3} /></body>
    </html>
  );
}
