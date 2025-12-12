// "use client";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import "./globals.css";
// import { Provider } from "react-redux";
// import { store } from "./state/store";
import { Providers } from "./Providers";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-gray-700">
        {/* <Provider store={store}></Provider> */}
        <Providers>
          {children}
          <ReactQueryDevtools initialIsOpen={true} />
        </Providers>
      </body>
    </html>
  );
}
