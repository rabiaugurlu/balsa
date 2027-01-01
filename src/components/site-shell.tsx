import type { ReactNode } from "react";
import { Footer } from "./footer";
import { StudioStrip } from "./behind/studio-strip";
import { Header } from "./header";
import { MessageProvider } from "./message-drawer";

/** Header, footer and the message panel around every public page. The staff pages have their own shell. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <MessageProvider>
      <StudioStrip />
      <Header />
      <main id="main">{children}</main>
      <Footer />
    </MessageProvider>
  );
}
