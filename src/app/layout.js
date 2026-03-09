import "./globals.css";
import AppViewWrapper from "./components/AppViewWrapper";

export const metadata = {
  title: "BA Hire — Brand Ambassador Hiring Platform",
  description: "Find and hire top brand ambassadors. Sign up, complete your onboarding, and get matched with the best opportunities.",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </head>
      <body>
        <AppViewWrapper>
          {children}
        </AppViewWrapper>
      </body>
    </html>
  );
}
