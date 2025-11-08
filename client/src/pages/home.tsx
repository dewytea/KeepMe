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
  const [emergencyStep, setEmergencyStep] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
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
    const contactNames = contacts?.map(c => c.name) || [];

    setEmergencyStep(1);
    setStatusMessage(
      contactNames.length > 0
        ? `🚨 ${contactNames[0]}님에게 비상 신호 준비 중... / Preparing emergency signal to ${contactNames[0]}`
        : '🚨 비상 신호 준비 중... / Preparing emergency signal'
    );

    setTimeout(() => {
      setEmergencyStep(2);
      setStatusMessage(
        `📞 ${contactIds.length}명에게 비상 연락 발송 중... / Sending alert to ${contactIds.length} contacts`
      );
    }, 1000);

    setTimeout(async () => {
      try {
        await createAlertMutation.mutateAsync({
          latitude: location?.lat.toString(),
          longitude: location?.lng.toString(),
          locationName: location?.name,
          alertType: isStealthMode ? "stealth" : "emergency",
          isStealth: isStealthMode,
          contactIds,
        });

        setEmergencyStep(3);
        const names = contactNames.join(', ') || '연락처';
        setStatusMessage(
          names !== '연락처'
            ? `✅ ${names}님에게 비상 연락이 발송되었습니다! / Emergency alert sent to ${names}!`
            : `✅ 비상 연락이 발송되었습니다! / Emergency alert sent!`
        );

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
        setEmergencyStep(0);
        setStatusMessage("");
      }
    }, 3000);

    setTimeout(() => {
      setIsEmergencyActive(false);
      setEmergencyStep(0);
      setStatusMessage("");
    }, 6000);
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
    <div className="min-h-screen">
      <header className="bg-white/95 px-5 py-8 text-center shadow-md">
        <div className="container mx-auto max-w-6xl">
          <div className="mb-4 flex items-center justify-center gap-2">
            <Shield className="h-10 w-10 text-[#667eea]" />
            <h1 className="text-4xl font-bold text-[#667eea]">KeepMe</h1>
          </div>
          <p className="text-lg text-gray-600">나를 지켜주는 비상 연락 앱</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 py-10 pb-24">
        {!hasContacts && (
          <div className="mb-6 rounded-2xl bg-white p-6 shadow-lg">
            <div className="flex gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
              <div className="space-y-1">
                <p className="font-semibold text-warning-foreground">연락처를 추가하세요 / Add Contacts</p>
                <p className="text-sm text-gray-600">
                  긴급 상황에 연락할 사람을 추가해야 합니다 / You need to add emergency contacts first
                </p>
              </div>
            </div>
          </div>
        )}

        {countdown !== null && (
          <div className="mb-8 rounded-2xl bg-white p-8 text-center shadow-xl">
            <div className="mb-4 text-6xl font-bold text-[#f5576c]">{countdown}</div>
            <p className="mb-4 text-lg font-semibold text-gray-700">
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
        )}

        <div className="mb-10 rounded-2xl bg-white p-10 text-center shadow-xl">
          <h2 className="mb-4 text-3xl font-bold text-[#667eea]">환영합니다!</h2>
          <p className="mb-8 text-lg text-gray-600">
            KeepMe는 위급 상황에서 당신을 지켜줍니다
          </p>

          <button
            onClick={startEmergencyCountdown}
            disabled={countdown !== null || isEmergencyActive || !hasContacts}
            style={{
              background: isStealthMode 
                ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                : 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
              boxShadow: '0 5px 20px rgba(245, 87, 108, 0.4)'
            }}
            className={cn(
              "rounded-full border-none px-12 py-5 text-2xl font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl active:translate-y-0 disabled:opacity-50 disabled:hover:translate-y-0",
              isEmergencyActive && "animate-pulse"
            )}
            data-testid="button-emergency"
          >
            {isEmergencyActive ? (
              <span className="flex items-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin" />
                <span>전송 중... / Sending...</span>
              </span>
            ) : (
              <span className="flex items-center gap-3">
                <Phone className="h-8 w-8" />
                <span>{isStealthMode ? "도움 요청 / Request Help" : "비상 연락하기"}</span>
              </span>
            )}
          </button>

          {statusMessage && (
            <div 
              className={cn(
                "mt-6 rounded-xl p-5 text-lg font-semibold transition-all duration-300",
                emergencyStep === 1 && "bg-gradient-to-r from-orange-100 to-yellow-100 text-orange-900",
                emergencyStep === 2 && "bg-gradient-to-r from-blue-100 to-purple-100 text-blue-900 animate-pulse",
                emergencyStep === 3 && "bg-gradient-to-r from-green-100 to-teal-100 text-green-900"
              )}
              data-testid="text-status-message"
            >
              {statusMessage}
            </div>
          )}

          {location && (
            <div className="mt-6 rounded-xl border-2 border-green-200 bg-green-50 p-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <div className="flex-1 text-left">
                  <p className="font-semibold text-green-900">위치 공유됨 / Location Shared</p>
                  <p className="text-sm text-green-700">
                    {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {hasContacts && (
          <div className="mb-10 rounded-2xl bg-white p-8 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-2xl font-bold text-[#667eea]">비상 연락처 / Emergency Contacts</h3>
              <Badge variant="outline" className="text-lg px-4 py-1">
                {contacts?.length || 0}명
              </Badge>
            </div>
            <div className="space-y-3">
              {contacts?.slice(0, 3).map((contact, index) => (
                <div 
                  key={contact.id}
                  className="flex items-center gap-4 rounded-xl bg-gray-50 p-4 transition-all hover:bg-gray-100"
                  data-testid={`contact-preview-${contact.id}`}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#667eea] text-lg font-bold text-white">
                    #{index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">{contact.name}</p>
                    <p className="text-sm text-gray-600">{contact.phone}</p>
                  </div>
                  {contact.priority === 'high' && (
                    <Badge className="bg-red-500 text-white">High</Badge>
                  )}
                </div>
              ))}
              {contacts && contacts.length > 3 && (
                <p className="text-center text-sm text-gray-500">
                  +{contacts.length - 3}명 더 / +{contacts.length - 3} more
                </p>
              )}
            </div>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-3">
          <div 
            className="rounded-2xl bg-white p-8 text-center shadow-lg transition-all duration-300 hover:-translate-y-2 hover:shadow-xl"
          >
            <button
              onClick={toggleVoiceActivation}
              className="w-full space-y-4"
              disabled={!hasContacts}
              data-testid="button-voice-toggle"
            >
              <div className={cn(
                "mx-auto flex h-16 w-16 items-center justify-center rounded-full transition-colors",
                isListening ? "bg-[#667eea] text-white" : "bg-gray-100"
              )}>
                {isListening ? (
                  <Mic className="h-8 w-8 animate-pulse" />
                ) : (
                  <Volume2 className="h-8 w-8 text-gray-600" />
                )}
              </div>
              <div>
                <h3 className="mb-2 text-xl font-bold text-[#667eea]">음성 활성화</h3>
                <p className="leading-relaxed text-gray-600">
                  {isListening ? "듣는 중..." : "손을 못 쓸 때 목소리로 활성화"}
                </p>
              </div>
              {isListening && (
                <Badge variant="default" className="mt-2 bg-[#667eea]">활성화됨 / Active</Badge>
              )}
            </button>
          </div>

          <div className="rounded-2xl bg-white p-8 text-center shadow-lg transition-all duration-300 hover:-translate-y-2 hover:shadow-xl">
            <div className="space-y-4">
              <div className={cn(
                "mx-auto flex h-16 w-16 items-center justify-center rounded-full transition-colors",
                location ? "bg-green-500 text-white" : "bg-gray-100"
              )}>
                <MapPin className={cn("h-8 w-8", location ? "text-white" : "text-gray-600")} />
              </div>
              <div>
                <h3 className="mb-2 text-xl font-bold text-[#667eea]">위치 공유</h3>
                <p className="leading-relaxed text-gray-600">
                  {location ? "위치 활성화됨" : "실시간으로 내 위치 전송"}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-8 text-center shadow-lg transition-all duration-300 hover:-translate-y-2 hover:shadow-xl">
            <button
              onClick={() => {
                setIsStealthMode(!isStealthMode);
                toast({
                  title: isStealthMode ? "일반 모드 / Normal Mode" : "은밀 모드 활성화 / Stealth Mode Active",
                  description: isStealthMode 
                    ? "일반 모드로 전환되었습니다 / Switched to normal mode"
                    : "조용히 도움을 요청할 수 있습니다 / Silent emergency alerts enabled",
                });
              }}
              className="w-full space-y-4"
              data-testid="button-stealth-toggle"
            >
              <div className={cn(
                "mx-auto flex h-16 w-16 items-center justify-center rounded-full transition-colors",
                isStealthMode ? "bg-[#667eea] text-white" : "bg-gray-100"
              )}>
                <VolumeX className={cn("h-8 w-8", isStealthMode ? "text-white" : "text-gray-600")} />
              </div>
              <div>
                <h3 className="mb-2 text-xl font-bold text-[#667eea]">은밀 모드</h3>
                <p className="leading-relaxed text-gray-600">
                  {isStealthMode ? "활성화됨" : "조용히 도움 요청"}
                </p>
              </div>
            </button>
          </div>
        </div>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 bg-white/95 py-5 text-center text-gray-600 shadow-[0_-2px_10px_rgba(0,0,0,0.1)]">
        <p>© 2025 KeepMe - Always Keeping You Safe</p>
      </footer>
    </div>
  );
}
