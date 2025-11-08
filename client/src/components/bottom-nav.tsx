import { Link, useLocation } from "wouter";
import { Home, Users, Clock, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

export default function BottomNav() {
  const [location] = useLocation();

  const navItems = [
    { path: "/", icon: Home, label: "홈", labelEn: "Home", testId: "nav-home" },
    { path: "/contacts", icon: Users, label: "연락처", labelEn: "Contacts", testId: "nav-contacts" },
    { path: "/history", icon: Clock, label: "기록", labelEn: "History", testId: "nav-history" },
    { path: "/settings", icon: Settings, label: "설정", labelEn: "Settings", testId: "nav-settings" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 shadow-[0_-2px_10px_rgba(0,0,0,0.1)]">
      <div className="container mx-auto max-w-6xl">
        <div className="grid grid-cols-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path;
            
            return (
              <Link key={item.path} href={item.path}>
                <button
                  className={cn(
                    "flex w-full flex-col items-center gap-1 py-3 transition-colors",
                    isActive
                      ? "text-[#667eea]"
                      : "text-gray-600 hover:text-[#667eea]"
                  )}
                  data-testid={item.testId}
                >
                  <Icon className={cn("h-5 w-5", isActive && "fill-[#667eea]")} />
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
