import "./globals.css";

export const metadata = {
  title: "Pool Captain Inventory Management",
  description: "Pool Captain Inventory and Stock Management System",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}