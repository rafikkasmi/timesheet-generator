import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GitLab Timesheet Generator",
  description: "Generate AI-powered timesheets from your GitLab activity",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
