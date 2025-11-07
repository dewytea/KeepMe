import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { EmergencyContact } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, Phone, MapPin, Volume2, VolumeX, Loader2, CheckCircle2, Mic, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function Home() {
  const [isStealthMode, setIsStealthMode] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isEmergencyActive, setIsEmergencyActive] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number; name?: string } | null>(null);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const recognitionRef = useRef<any>(null);
  const { toast } = useToast();

  const { data: contacts } = useQuery<EmergencyContact[]>({
    queryKey: ["/api/contacts"],
  });

  const createAlertMutation = useMutation({
    mutationFn: async (data: {
      latitude?: string;
      longitude?: string;
      locationName?: string;
      alertType: string;
      isStealth: boolean;
      contactIds?: string[];
    }) => {
      return await apiRequest("POST", "/api/alerts", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
    },
  });

  useEffect(() => {
    if (countdown !== null && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      triggerEmergency();
    }
  }, [countdown]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'ko-KR';

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript.toLowerCase();
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        }
      }

      if (finalTranscript) {
        setVoiceTranscript(finalTranscript);
        
        if (
          finalTranscript.includes('도와줘') ||
          finalTranscript.includes('도와') ||
          finalTranscript.includes('help') ||
          finalTranscript.includes('emergency') ||
          finalTranscript.includes('비상')
        ) {
          startEmergencyCountdown();
          setIsListening(false);
          recognition.stop();
        }
      }
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      if (isListening) {
        recognition.start();
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [isListening]);

  const startEmergencyCountdown = () => {
    setCountdown(3);
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error("Location error:", error);
          toast({
            title: "위치 오류 / Location Error",
            description: "위치 정보를 가져올 수 없습니다 / Unable to get location",
            variant: "destructive",
          });
        }
      );
    }
  };

  const cancelCountdown = () => {
    setCountdown(null);
    toast({
      title: isStealthMode ? "취소됨 / Cancelled" : "긴급 알림 취소됨 / Emergency Cancelled",
      description: "긴급 연락이 취소되었습니다 / Emergency alert has been cancelled",
    });
  };

  const triggerEmergency = async () => {
    setIsEmergencyActive(true);
    setCountdown(null);

    const contactIds = contacts?.map(c => c.id) || [];

    try {
      await createAlertMutation.mutateAsync({
        latitude: location?.lat.toString(),
        longitude: location?.lng.toString(),
        locationName: location?.name,
        alertType: isStealthMode ? "stealth" : "emergency",
        isStealth: isStealthMode,
        contactIds,
      });

      toast({
        title: isStealthMode ? "알림 전송됨 / Sent" : "긴급 연락 전송됨 / Emergency Alert Sent",
        description: `등록된 ${contactIds.length}명의 연락처에 긴급 알림이 전송되었습니다 / Alert sent to ${contactIds.length} emergency contacts`,
        variant: "default",
      });
    } catch (error) {
      console.error("Error sending alert:", error);
      toast({
        title: "오류 / Error",
        description: "긴급 알림 전송에 실패했습니다 / Failed to send emergency alert",
        variant: "destructive",
      });
    }

    setTimeout(() => {
      setIsEmergencyActive(false);
    }, 3000);
  };

  const toggleVoiceActivation = () => {
    const newListening = !isListening;
    setIsListening(newListening);
    
    if (newListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
          toast({
            title: "음성 활성화 / Voice Activated",
            description: '"도와줘" 또는 "Help me"라고 말해보세요 / Say "Help me" to activate',
          });
        } catch (error) {
          console.error("Speech recognition error:", error);
          toast({
            title: "음성 인식 오류 / Voice Recognition Error",
            description: "브라우저가 음성 인식을 지원하지 않습니다 / Browser doesn't support speech recognition",
            variant: "destructive",
          });
          setIsListening(false);
        }
      } else {
        toast({
          title: "음성 인식 미지원 / Not Supported",
          description: "이 브라우저는 음성 인식을 지원하지 않습니다 / Speech recognition not supported in this browser",
          variant: "destructive",
        });
        setIsListening(false);
      }
    } else {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      toast({
        title: "음성 비활성화 / Voice Deactivated",
      });
    }
  };

  const hasContacts = contacts && contacts.length > 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto max-w-md px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold tracking-tight">KeepMe</h1>
                <p className="text-sm text-muted-foreground">나를 지켜주는 앱</p>
              </div>
            </div>
            <Button
              variant={isStealthMode ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setIsStealthMode(!isStealthMode);
                toast({
                  title: isStealthMode ? "일반 모드 / Normal Mode" : "은밀 모드 활성화 / Stealth Mode Active",
                  description: isStealthMode 
                    ? "일반 모드로 전환되었습니다 / Switched to normal mode"
                    : "조용히 도움을 요청할 수 있습니다 / Silent emergency alerts enabled",
                });
              }}
              className="gap-2"
              data-testid="button-stealth-toggle"
            >
              {isStealthMode ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span className="hidden sm:inline">{isStealthMode ? "은밀" : "일반"}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-md px-4 py-8">
        {!hasContacts && (
          <Card className="mb-6 border-warning bg-warning/5 p-4">
            <div className="flex gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
              <div className="space-y-1">
                <p className="font-semibold text-warning-foreground">연락처를 추가하세요 / Add Contacts</p>
                <p className="text-sm text-muted-foreground">
                  긴급 상황에 연락할 사람을 추가해야 합니다 / You need to add emergency contacts first
                </p>
              </div>
            </div>
          </Card>
        )}

        {countdown !== null && (
          <Card className="mb-8 border-emergency bg-emergency/5 p-6">
            <div className="text-center">
              <div className="mb-4 text-6xl font-bold text-emergency">{countdown}</div>
              <p className="mb-4 text-lg font-semibold">
                긴급 연락 전송 중... / Sending Emergency Alert...
              </p>
              <Button
                variant="outline"
                onClick={cancelCountdown}
                className="w-full"
                data-testid="button-cancel-emergency"
              >
                취소 / Cancel
              </Button>
            </div>
          </Card>
        )}

        <div className="mb-12 space-y-6">
          <div className="text-center">
            <h2 className="mb-2 text-3xl font-bold">환영합니다!</h2>
            <p className="text-muted-foreground">
              KeepMe는 위급 상황에서 당신을 지켜줍니다
            </p>
          </div>

          <div className="relative">
            <Button
              onClick={startEmergencyCountdown}
              disabled={countdown !== null || isEmergencyActive || !hasContacts}
              className={cn(
                "group relative h-32 w-full text-2xl font-bold shadow-lg transition-all duration-300 hover:scale-[1.02] hover:shadow-xl active:scale-[0.98]",
                isStealthMode 
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "bg-emergency text-emergency-foreground hover:bg-emergency/90",
                isEmergencyActive && "animate-pulse"
              )}
              data-testid="button-emergency"
            >
              {isEmergencyActive ? (
                <div className="flex items-center gap-3">
                  <Loader2 className="h-8 w-8 animate-spin" />
                  <span>전송 중... / Sending...</span>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <Phone className="h-8 w-8" />
                  <span>{isStealthMode ? "도움 요청 / Request Help" : "비상 연락하기"}</span>
                </div>
              )}
            </Button>
            {!isStealthMode && !countdown && !isEmergencyActive && hasContacts && (
              <div className="absolute -inset-1 -z-10 animate-pulse rounded-lg bg-emergency/20 blur-xl" />
            )}
          </div>

          {location && (
            <Card className="border-success bg-success/5 p-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-success" />
                <div className="flex-1">
                  <p className="font-semibold">위치 공유됨 / Location Shared</p>
                  <p className="text-sm text-muted-foreground">
                    {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                  </p>
                </div>
              </div>
            </Card>
          )}
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <Card className="group p-6 text-center transition-all hover-elevate">
            <button
              onClick={toggleVoiceActivation}
              className="w-full space-y-3"
              disabled={!hasContacts}
              data-testid="button-voice-toggle"
            >
              <div className={cn(
                "mx-auto flex h-12 w-12 items-center justify-center rounded-full transition-colors",
                isListening ? "bg-primary text-primary-foreground" : "bg-muted"
              )}>
                {isListening ? (
                  <Mic className="h-6 w-6 animate-pulse" />
                ) : (
                  <Volume2 className="h-6 w-6" />
                )}
              </div>
              <div>
                <h3 className="font-semibold">음성 활성화</h3>
                <p className="text-sm text-muted-foreground">
                  {isListening ? "듣는 중..." : "손을 못 쓸 때"}
                </p>
              </div>
              {isListening && (
                <Badge variant="default" className="mt-2">활성화됨 / Active</Badge>
              )}
              {isListening && voiceTranscript && (
                <p className="mt-2 text-xs text-muted-foreground">"{voiceTranscript}"</p>
              )}
            </button>
          </Card>

          <Card className="p-6 text-center transition-all hover-elevate">
            <div className="space-y-3">
              <div className={cn(
                "mx-auto flex h-12 w-12 items-center justify-center rounded-full transition-colors",
                location ? "bg-success text-success-foreground" : "bg-muted"
              )}>
                <MapPin className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-semibold">위치 공유</h3>
                <p className="text-sm text-muted-foreground">
                  {location ? "위치 활성화됨" : "실시간 내 위치"}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6 text-center transition-all hover-elevate">
            <div className="space-y-3">
              <div className={cn(
                "mx-auto flex h-12 w-12 items-center justify-center rounded-full transition-colors",
                isStealthMode ? "bg-primary text-primary-foreground" : "bg-muted"
              )}>
                <VolumeX className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-semibold">은밀 모드</h3>
                <p className="text-sm text-muted-foreground">
                  {isStealthMode ? "활성화됨" : "조용히 요청"}
                </p>
              </div>
            </div>
          </Card>
        </div>

        <Card className="border-primary/20 bg-primary/5 p-6">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">사용 방법 / How to Use</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex gap-2">
                <span>1.</span>
                <span>긴급 연락처를 추가하세요 / Add emergency contacts</span>
              </li>
              <li className="flex gap-2">
                <span>2.</span>
                <span>위급 시 빨간 버튼을 누르세요 / Press the red button in emergencies</span>
              </li>
              <li className="flex gap-2">
                <span>3.</span>
                <span>3초 안에 취소할 수 있습니다 / You have 3 seconds to cancel</span>
              </li>
              <li className="flex gap-2">
                <span>4.</span>
                <span>은밀 모드로 조용히 도움을 요청하세요 / Use stealth mode for silent alerts</span>
              </li>
            </ul>
          </div>
        </Card>
      </main>
    </div>
  );
}
