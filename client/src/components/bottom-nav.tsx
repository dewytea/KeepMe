import { Link, useLocation } from "wouter";
import { Home, Users, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

export default function BottomNav() {
  const [location] = useLocation();

  const navItems = [
    { path: "/", icon: Home, label: "홈", labelEn: "Home", testId: "nav-home" },
    { path: "/contacts", icon: Users, label: "연락처", labelEn: "Contacts", testId: "nav-contacts" },
    { path: "/settings", icon: Settings, label: "설정", labelEn: "Settings", testId: "nav-settings" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto max-w-md">
        <div className="grid grid-cols-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path;
            
            return (
              <Link key={item.path} href={item.path}>
                <button
                  className={cn(
                    "flex w-full flex-col items-center gap-1 py-3 transition-colors active-elevate-2",
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  data-testid={item.testId}
                >
                  <Icon className={cn("h-5 w-5", isActive && "fill-primary")} />
                  <span className="text-xs font-medium">
                    {item.label}
                  </span>
                </button>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
