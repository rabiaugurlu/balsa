import type { ReactNode } from "react";
import { Footer } from "./footer";
import { Header } from "./header";
import { MessageProvider } from "./message-drawer";

/** Header, footer and the message panel around every public page. The staff pages have their own shell. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <MessageProvider>
      <Header />
      <main id="main">{children}</main>
      <Footer />
    </MessageProvider>
  );
}
