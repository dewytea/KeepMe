import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Settings as SettingsIcon, Moon, Sun, Volume2, VolumeX, Bell, BellOff, Shield, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Settings() {
  const [darkMode, setDarkMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setDarkMode(isDark);
  }, []);

  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    
    if (newDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }

    toast({
      title: newDarkMode ? "다크 모드 / Dark Mode" : "라이트 모드 / Light Mode",
      description: newDarkMode 
        ? "다크 모드가 활성화되었습니다 / Dark mode enabled"
        : "라이트 모드가 활성화되었습니다 / Light mode enabled",
    });
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto max-w-md px-4 py-4">
          <div className="flex items-center gap-3">
            <SettingsIcon className="h-7 w-7 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">설정</h1>
              <p className="text-sm text-muted-foreground">Settings</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-md px-4 py-6">
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">모양 / Appearance</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {darkMode ? (
                    <Moon className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <Sun className="h-5 w-5 text-muted-foreground" />
                  )}
                  <div>
                    <Label htmlFor="dark-mode" className="font-medium">
                      다크 모드 / Dark Mode
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      어두운 테마 사용 / Use dark theme
                    </p>
                  </div>
                </div>
                <Switch
                  id="dark-mode"
                  checked={darkMode}
                  onCheckedChange={toggleDarkMode}
                  data-testid="switch-dark-mode"
                />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">알림 / Notifications</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {soundEnabled ? (
                    <Volume2 className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <VolumeX className="h-5 w-5 text-muted-foreground" />
                  )}
                  <div>
                    <Label htmlFor="sound" className="font-medium">
                      사운드 / Sound
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      알림 소리 활성화 / Enable notification sounds
                    </p>
                  </div>
                </div>
                <Switch
                  id="sound"
                  checked={soundEnabled}
                  onCheckedChange={(checked) => {
                    setSoundEnabled(checked);
                    toast({
                      title: checked ? "사운드 켜짐 / Sound On" : "사운드 꺼짐 / Sound Off",
                    });
                  }}
                  data-testid="switch-sound"
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {notificationsEnabled ? (
                    <Bell className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <BellOff className="h-5 w-5 text-muted-foreground" />
                  )}
                  <div>
                    <Label htmlFor="notifications" className="font-medium">
                      푸시 알림 / Push Notifications
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      앱 알림 받기 / Receive app notifications
                    </p>
                  </div>
                </div>
                <Switch
                  id="notifications"
                  checked={notificationsEnabled}
                  onCheckedChange={(checked) => {
                    setNotificationsEnabled(checked);
                    toast({
                      title: checked ? "알림 켜짐 / Notifications On" : "알림 꺼짐 / Notifications Off",
                    });
                  }}
                  data-testid="switch-notifications"
                />
              </div>
            </div>
          </Card>

          <Card className="border-primary/20 bg-primary/5 p-6">
            <div className="flex gap-4">
              <Shield className="h-6 w-6 shrink-0 text-primary" />
              <div className="space-y-2">
                <h3 className="font-semibold">개인정보 보호 / Privacy</h3>
                <p className="text-sm text-muted-foreground">
                  모든 데이터는 기기에 안전하게 저장됩니다. 긴급 상황시에만 선택한 연락처에 위치 정보가 공유됩니다.
                </p>
                <p className="text-sm text-muted-foreground">
                  All data is securely stored on your device. Location is only shared with selected contacts during emergencies.
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex gap-4">
              <Info className="h-6 w-6 shrink-0 text-muted-foreground" />
              <div className="space-y-3">
                <div>
                  <h3 className="font-semibold">앱 정보 / App Info</h3>
                  <p className="text-sm text-muted-foreground">KeepMe v1.0.0</p>
                </div>
                <div className="space-y-1 text-sm text-muted-foreground">
                  <p>© 2025 KeepMe</p>
                  <p>Always Keeping You Safe</p>
                  <p className="pt-2">위급 상황에서 당신을 지켜주는 비상 연락 앱</p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
