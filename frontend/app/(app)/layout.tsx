import { SidebarToggle } from "@/app/_components/sidebar-toggle";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { SelectTheme } from "@/components/ui/theme-toggler";
import { UIStructure } from "@/components/ui/ui-structure";
import { ThemeProvider } from "@/components/theme-provider";
import { UpgradeCTA } from "@/components/ui/upgrade-cta";

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SidebarProvider>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <UIStructure />
          <SidebarInset className="min-!h-svh p-2">
            <div className="bg-muted relative h-full min-h-[calc(100vh-16px)] w-full rounded-2xl p-2">
              <div className="sticky top-0 z-[50] flex h-12 w-full items-center justify-between bg-gradient-to-b from-muted via-muted/85 to-muted/0 px-2">
                <SidebarToggle />
                <div className="flex items-center gap-2">
                  <UpgradeCTA variant="topbar" />
                  <SelectTheme />
                </div>
              </div>
              <div className="mx-auto flex h-auto w-full max-w-3xl flex-col">
                <div className="flex-1 relative">{children}</div>
              </div>
            </div>
          </SidebarInset>
        </ThemeProvider>
      </SidebarProvider>
    </>
  );
}
