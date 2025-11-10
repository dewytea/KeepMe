import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { EmergencyContact, InsertEmergencyContact } from "@shared/schema";
import { insertEmergencyContactSchema } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Shield, Phone, MapPin, Volume2, VolumeX, Loader2, CheckCircle2, Mic, AlertTriangle, UserPlus, X, Trash2, Save, RotateCw, Bell, BellOff, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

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
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
    timestamp: string;
    mapUrl: string;
  } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [emergencyStep, setEmergencyStep] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const [showContactForm, setShowContactForm] = useState(false);
  const [newContact, setNewContact] = useState({
    name: "",
    phone: "",
    email: "",
    relationship: "",
    priority: "normal" as "high" | "normal" | "low",
  });
  const [shakeEnabled, setShakeEnabled] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const [clickCount, setClickCount] = useState(0);
  const [lastClickTime, setLastClickTime] = useState(0);
  const [activationSource, setActivationSource] = useState<'button' | 'voice' | 'shake' | 'rapidClick' | 'stealth'>('button');
  const [autoResendActive, setAutoResendActive] = useState(false);
  const [resendCount, setResendCount] = useState(0);
  const [showAutoResendModal, setShowAutoResendModal] = useState(false);
  const [autoResendInterval, setAutoResendInterval] = useState<5 | 10 | 15>(10);
  const [autoResendMaxCount, setAutoResendMaxCount] = useState<3 | 4>(3);
  const [nextResendTime, setNextResendTime] = useState<number | null>(null);
  
  const recognitionRef = useRef<any>(null);
  const countdownActiveRef = useRef(false);
  const activationSourceRef = useRef<'button' | 'voice' | 'shake' | 'rapidClick' | 'stealth'>('button');
  const emergencyTimeoutsRef = useRef<NodeJS.Timeout[]>([]);
  const isEmergencyActiveRef = useRef(false);
  const resendIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const warningTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastAlertDataRef = useRef<{
    latitude?: string;
    longitude?: string;
    locationName?: string;
    contactIds: string[];
    contactNames: string[];
    isStealth: boolean;
  } | null>(null);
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

  const createContactMutation = useMutation({
    mutationFn: async (data: InsertEmergencyContact) => {
      return await apiRequest("POST", "/api/contacts", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      setShowContactForm(false);
      setNewContact({
        name: "",
        phone: "",
        email: "",
        relationship: "",
        priority: "normal",
      });
      toast({
        title: "연락처 추가됨 / Contact Added",
        description: "긴급 연락처가 추가되었습니다 / Emergency contact has been added",
      });
    },
  });

  const deleteContactMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/contacts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({
        title: "연락처 삭제됨 / Contact Deleted",
        description: "긴급 연락처가 삭제되었습니다 / Emergency contact has been deleted",
      });
    },
  });

  const getCurrentLocation = () => {
    setIsLoadingLocation(true);
    setLocationError(null);

    if (!navigator.geolocation) {
      setLocationError("이 브라우저는 위치 서비스를 지원하지 않습니다 / Geolocation is not supported");
      setIsLoadingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        setLocation({
          latitude,
          longitude,
          accuracy,
          timestamp: new Date().toLocaleString("ko-KR"),
          mapUrl: `https://www.google.com/maps?q=${latitude},${longitude}`,
        });
        setIsLoadingLocation(false);
      },
      (error) => {
        let errorMessage = "위치를 가져올 수 없습니다 / Unable to get location";
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "위치 권한이 거부되었습니다. 브라우저 설정에서 위치 권한을 허용해주세요 / Location permission denied. Please allow location access in browser settings.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "위치 정보를 사용할 수 없습니다 / Location information unavailable";
            break;
          case error.TIMEOUT:
            errorMessage = "위치 요청 시간이 초과되었습니다 / Location request timed out";
            break;
        }
        setLocationError(errorMessage);
        setIsLoadingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  useEffect(() => {
    getCurrentLocation();
  }, []);

  useEffect(() => {
    if (!shakeEnabled) return;

    let lastX = 0, lastY = 0, lastZ = 0;
    const shakeThreshold = 15;

    const handleMotion = (event: DeviceMotionEvent) => {
      const accel = event.accelerationIncludingGravity;
      if (!accel || !accel.x || !accel.y || !accel.z) return;

      const { x, y, z } = accel;
      
      if (lastX !== 0 || lastY !== 0 || lastZ !== 0) {
        const deltaX = Math.abs(x - lastX);
        const deltaY = Math.abs(y - lastY);
        const deltaZ = Math.abs(z - lastZ);
        
        if (deltaX + deltaY + deltaZ > shakeThreshold) {
          setShakeCount(prev => {
            const newCount = prev + 1;
            if (newCount >= 3 && !isEmergencyActive && contacts && contacts.length > 0) {
              startEmergencyCountdown('shake');
              return 0;
            }
            return newCount;
          });
        }
      }
      
      lastX = x;
      lastY = y;
      lastZ = z;
    };

    window.addEventListener('devicemotion', handleMotion);
    
    return () => {
      window.removeEventListener('devicemotion', handleMotion);
    };
  }, [shakeEnabled, isEmergencyActive, contacts]);

  useEffect(() => {
    if (shakeCount > 0) {
      const timer = setTimeout(() => {
        setShakeCount(0);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [shakeCount]);

  useEffect(() => {
    if (clickCount > 0) {
      const timer = setTimeout(() => {
        setClickCount(0);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [clickCount]);

  useEffect(() => {
    if (countdown !== null && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      triggerEmergency(activationSourceRef.current);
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
          startEmergencyCountdown('voice');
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

  const playAlertSound = () => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      console.error('Failed to play alert sound:', error);
    }
  };

  const playVibration = () => {
    try {
      if (navigator.vibrate) {
        navigator.vibrate([200, 100, 200, 100, 200]);
      }
    } catch (error) {
      console.error('Failed to play vibration:', error);
    }
  };

  const stopAutoResend = () => {
    const wasStealth = lastAlertDataRef.current?.isStealth;
    
    if (resendIntervalRef.current) {
      clearInterval(resendIntervalRef.current);
      resendIntervalRef.current = null;
    }
    if (warningTimeoutRef.current) {
      clearTimeout(warningTimeoutRef.current);
      warningTimeoutRef.current = null;
    }
    setAutoResendActive(false);
    setResendCount(0);
    setNextResendTime(null);
    lastAlertDataRef.current = null;
    
    if (!wasStealth) {
      toast({
        title: "자동 재알림 중지됨 / Auto-Resend Stopped",
        description: "자동 재알림이 중지되었습니다 / Auto-resend has been stopped",
        variant: "default",
      });
    }
  };

  const sendResendAlert = async (isManual: boolean = false) => {
    if (!lastAlertDataRef.current) return;

    const { latitude, longitude, locationName, contactIds, isStealth } = lastAlertDataRef.current;

    try {
      await createAlertMutation.mutateAsync({
        latitude,
        longitude,
        locationName,
        alertType: 'resend',
        isStealth,
        contactIds,
      });

      const newCount = resendCount + 1;
      setResendCount(newCount);

      if (!isStealth) {
        toast({
          title: isManual ? "수동 재알림 전송됨 / Manual Resend Sent" : `자동 재알림 #${newCount} 전송됨 / Auto-Resend #${newCount} Sent`,
          description: `${contactIds.length}명에게 재알림이 전송되었습니다 / Resent to ${contactIds.length} contacts`,
          variant: "default",
        });
      }

      if (!isManual && newCount >= autoResendMaxCount) {
        const wasStealth = isStealth;
        stopAutoResend();
        if (!wasStealth) {
          toast({
            title: "자동 재알림 완료 / Auto-Resend Complete",
            description: `최대 재알림 횟수(${autoResendMaxCount}회)에 도달했습니다 / Maximum resend limit (${autoResendMaxCount}) reached`,
            variant: "default",
          });
        }
      } else if (!isManual && autoResendActive) {
        const nextTime = Date.now() + (autoResendInterval * 60 * 1000);
        setNextResendTime(nextTime);
        scheduleResendWarning(autoResendInterval * 60 * 1000);
      } else if (isManual && autoResendActive) {
        const nextTime = Date.now() + (autoResendInterval * 60 * 1000);
        setNextResendTime(nextTime);
        scheduleResendWarning(autoResendInterval * 60 * 1000);
      }
    } catch (error) {
      console.error('Failed to send resend alert:', error);
      const wasStealth = isStealth;
      if (!isManual) {
        stopAutoResend();
      }
      if (!wasStealth) {
        toast({
          title: "재알림 실패 / Resend Failed",
          description: "재알림 전송에 실패했습니다 / Failed to send resend alert",
          variant: "destructive",
        });
      }
    }
  };

  const scheduleResendWarning = (intervalMs: number) => {
    if (warningTimeoutRef.current) {
      clearTimeout(warningTimeoutRef.current);
    }
    
    const WARNING_DELAY = intervalMs - 15000;
    
    warningTimeoutRef.current = setTimeout(() => {
      if (!autoResendActive || !lastAlertDataRef.current) return;
      
      const isStealth = lastAlertDataRef.current.isStealth;
      
      if (!isStealth) {
        toast({
          title: "재알림 예정 / Resend Scheduled",
          description: "15초 후 자동 재알림이 전송됩니다 / Auto-resend in 15 seconds",
          variant: "default",
          duration: 15000,
        });
      }
      
      warningTimeoutRef.current = null;
    }, WARNING_DELAY);
  };

  const startAutoResend = () => {
    if (!lastAlertDataRef.current) return;

    const isStealth = lastAlertDataRef.current.isStealth;

    setAutoResendActive(true);
    setResendCount(0);
    setShowAutoResendModal(false);

    const intervalMs = autoResendInterval * 60 * 1000;
    const firstResendTime = Date.now() + intervalMs;
    setNextResendTime(firstResendTime);
    
    scheduleResendWarning(intervalMs);
    
    resendIntervalRef.current = setInterval(() => {
      sendResendAlert(false);
    }, intervalMs);

    if (!isStealth) {
      toast({
        title: "자동 재알림 활성화 / Auto-Resend Activated",
        description: `${autoResendInterval}분마다 자동으로 재알림이 전송됩니다 (최대 ${autoResendMaxCount}회) / Auto-resend every ${autoResendInterval} min (max ${autoResendMaxCount} times)`,
        variant: "default",
      });
    }
  };

  const handleManualResend = () => {
    sendResendAlert(true);
  };

  const finalizeEmergency = () => {
    emergencyTimeoutsRef.current.forEach(timeout => clearTimeout(timeout));
    emergencyTimeoutsRef.current = [];
    isEmergencyActiveRef.current = false;
    countdownActiveRef.current = false;
    activationSourceRef.current = 'button';
    setIsEmergencyActive(false);
    setCountdown(null);
    setEmergencyStep(0);
    setStatusMessage('');
    setShakeCount(0);
    setClickCount(0);
  };

  const startEmergencyCountdown = (source: 'button' | 'voice' | 'shake' | 'rapidClick' | 'stealth' = 'button') => {
    if (countdownActiveRef.current || isEmergencyActive || !contacts?.length) return;
    
    countdownActiveRef.current = true;
    activationSourceRef.current = source;
    setActivationSource(source);
    setCountdown(3);
    getCurrentLocation();
  };

  const cancelCountdown = () => {
    finalizeEmergency();
    if (!isStealthMode) {
      toast({
        title: "긴급 알림 취소됨 / Emergency Cancelled",
        description: "긴급 연락이 취소되었습니다 / Emergency alert has been cancelled",
      });
    }
  };

  const cancelEmergency = () => {
    finalizeEmergency();
    if (!isStealthMode) {
      toast({
        title: "비상 신호 취소됨 / Emergency Cancelled",
        description: "비상 연락이 취소되었습니다 / Emergency alert has been cancelled",
        variant: "default",
      });
    }
  };

  const triggerEmergency = async (source: 'button' | 'voice' | 'shake' | 'rapidClick' | 'stealth' = 'button') => {
    activationSourceRef.current = source;
    setActivationSource(source);
    setIsEmergencyActive(true);
    isEmergencyActiveRef.current = true;
    countdownActiveRef.current = false;
    setCountdown(null);
    emergencyTimeoutsRef.current = [];

    const contactIds = contacts?.map(c => c.id) || [];
    const contactNames = contacts?.map(c => c.name) || [];
    const isSilent = source === 'stealth' || isStealthMode;

    if (!isSilent) {
      playAlertSound();
      playVibration();
    }

    setEmergencyStep(1);
    if (!isSilent) {
      const sourceText = {
        'button': '버튼으로',
        'voice': '음성으로',
        'shake': '흔들기로',
        'rapidClick': '연속 클릭으로',
        'stealth': '은밀 모드로'
      };
      setStatusMessage(
        contactNames.length > 0
          ? `🚨 ${sourceText[source]} ${contactNames[0]}님에게 비상 신호 준비 중... / Preparing emergency signal to ${contactNames[0]}`
          : `🚨 ${sourceText[source]} 비상 신호 준비 중... / Preparing emergency signal`
      );
    }

    const timeout1 = setTimeout(() => {
      setEmergencyStep(2);
      if (!isSilent) {
        setStatusMessage(
          `📞 ${contactIds.length}명에게 비상 연락 발송 중... / Sending alert to ${contactIds.length} contacts`
        );
      }
    }, 1000);
    emergencyTimeoutsRef.current.push(timeout1);

    const timeout2 = setTimeout(async () => {
      try {
        await createAlertMutation.mutateAsync({
          latitude: location?.latitude.toString(),
          longitude: location?.longitude.toString(),
          locationName: location ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}` : undefined,
          alertType: isSilent ? "stealth" : source,
          isStealth: isSilent,
          contactIds,
        });

        if (!isEmergencyActiveRef.current) {
          return;
        }

        setEmergencyStep(3);
        if (!isSilent) {
          const names = contactNames.join(', ') || '연락처';
          setStatusMessage(
            names !== '연락처'
              ? `✅ ${names}님에게 비상 연락이 발송되었습니다! / Emergency alert sent to ${names}!`
              : `✅ 비상 연락이 발송되었습니다! / Emergency alert sent!`
          );

          toast({
            title: "긴급 연락 전송됨 / Emergency Alert Sent",
            description: `등록된 ${contactIds.length}명의 연락처에 긴급 알림이 전송되었습니다 / Alert sent to ${contactIds.length} emergency contacts`,
            variant: "default",
          });
        }

        lastAlertDataRef.current = {
          latitude: location?.latitude.toString(),
          longitude: location?.longitude.toString(),
          locationName: location ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}` : undefined,
          contactIds,
          contactNames,
          isStealth: isSilent,
        };
        
        const timeout3 = setTimeout(() => {
          finalizeEmergency();
          setShowAutoResendModal(true);
        }, 3000);
        emergencyTimeoutsRef.current.push(timeout3);
      } catch (error) {
        console.error("Error sending alert:", error);
        if (!isSilent) {
          toast({
            title: "오류 / Error",
            description: "긴급 알림 전송에 실패했습니다 / Failed to send emergency alert",
            variant: "destructive",
          });
        }
        finalizeEmergency();
      }
    }, 3000);
    emergencyTimeoutsRef.current.push(timeout2);
  };

  const handleAddContact = () => {
    if (!newContact.name.trim()) {
      toast({
        title: "오류 / Error",
        description: "이름을 입력해주세요 / Please enter a name",
        variant: "destructive",
      });
      return;
    }
    if (!newContact.phone.trim()) {
      toast({
        title: "오류 / Error",
        description: "전화번호를 입력해주세요 / Please enter a phone number",
        variant: "destructive",
      });
      return;
    }

    createContactMutation.mutate(newContact);
  };

  const handleDeleteContact = (id: string, name: string) => {
    if (confirm(`${name}님을 삭제하시겠습니까? / Delete ${name}?`)) {
      deleteContactMutation.mutate(id);
    }
  };

  const handleRapidClick = () => {
    if (isEmergencyActive || !contacts || contacts.length === 0) return;

    const now = Date.now();
    
    if (now - lastClickTime < 1000) {
      setClickCount(prev => {
        const newCount = prev + 1;
        if (newCount >= 5) {
          startEmergencyCountdown('rapidClick');
          return 0;
        }
        return newCount;
      });
    } else {
      setClickCount(1);
    }
    
    setLastClickTime(now);
  };

  const handleStealthMode = () => {
    if (!contacts || contacts.length === 0) {
      toast({
        title: "연락처 없음 / No Contacts",
        description: "먼저 비상 연락처를 추가해주세요 / Please add emergency contacts first",
        variant: "destructive",
      });
      return;
    }

    if (confirm('은밀 모드를 활성화하시겠습니까?\n(소리/진동 없이 비상 신호 발송) / Activate stealth mode?\n(Silent emergency signal)')) {
      setIsStealthMode(true);
      startEmergencyCountdown('stealth');
      setTimeout(() => setIsStealthMode(false), 7000);
    }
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
            onClick={() => startEmergencyCountdown('button')}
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

          {isEmergencyActive && (
            <Button
              variant="destructive"
              size="lg"
              onClick={cancelEmergency}
              className="mt-6"
              data-testid="button-cancel-emergency"
            >
              <X className="mr-2 h-5 w-5" />
              비상 신호 취소 / Cancel Emergency
            </Button>
          )}

        </div>

        {/* 비상 활성화 방법 카드 */}
        <div className="mb-10 rounded-2xl bg-white p-8 shadow-xl">
          <h2 className="mb-6 text-center text-2xl font-bold text-[#667eea]">
            🚨 비상 신호 활성화 방법 / Emergency Activation Methods
          </h2>
          
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {/* 버튼 클릭 */}
            <Card className="p-6 text-center">
              <div className="mb-4 text-5xl">👆</div>
              <h3 className="mb-2 text-lg font-bold">버튼 클릭</h3>
              <p className="mb-4 text-sm text-gray-600">
                비상 연락하기 버튼을 눌러주세요
              </p>
              <Badge variant="default" className="bg-green-500">활성화 / Active</Badge>
            </Card>

            {/* 흔들기 감지 */}
            <Card className={cn("p-6 text-center", shakeEnabled && "border-2 border-[#667eea]")}>
              <div className="mb-4 text-5xl">📱</div>
              <h3 className="mb-2 text-lg font-bold">흔들기 감지</h3>
              <p className="mb-4 text-sm text-gray-600">
                휴대폰을 3번 빠르게 흔들기
              </p>
              <Button
                variant={shakeEnabled ? "default" : "outline"}
                onClick={() => setShakeEnabled(!shakeEnabled)}
                className="w-full"
                data-testid="button-toggle-shake"
              >
                {shakeEnabled ? "ON" : "OFF"}
              </Button>
              {shakeEnabled && shakeCount > 0 && (
                <Badge variant="secondary" className="mt-3">
                  흔들기: {shakeCount}/3
                </Badge>
              )}
            </Card>

            {/* 연속 클릭 */}
            <Card className="p-6 text-center">
              <div className="mb-4 text-5xl">👇</div>
              <h3 className="mb-2 text-lg font-bold">연속 클릭</h3>
              <p className="mb-4 text-sm text-gray-600">
                화면을 빠르게 5번 클릭
              </p>
              <Button
                variant="outline"
                onClick={handleRapidClick}
                className="w-full"
                data-testid="button-rapid-click"
              >
                여기를 빠르게 클릭
              </Button>
              {clickCount > 0 && (
                <Badge variant="secondary" className="mt-3">
                  클릭: {clickCount}/5
                </Badge>
              )}
            </Card>

            {/* 은밀 모드 */}
            <Card className={cn("p-6 text-center", isStealthMode && "border-2 border-purple-500")}>
              <div className="mb-4 text-5xl">🤫</div>
              <h3 className="mb-2 text-lg font-bold">은밀 모드</h3>
              <p className="mb-4 text-sm text-gray-600">
                조용히 비상 신호 발송
              </p>
              <Button
                variant={isStealthMode ? "default" : "outline"}
                onClick={handleStealthMode}
                className="w-full bg-purple-600 hover:bg-purple-700"
                data-testid="button-stealth-mode"
              >
                은밀 모드 활성화
              </Button>
              {isStealthMode && (
                <Badge variant="secondary" className="mt-3 bg-purple-100">
                  활성 중...
                </Badge>
              )}
            </Card>
          </div>
        </div>

        <div className="mb-10 rounded-2xl bg-white p-8 shadow-xl">
          <div className="mb-6 flex items-center justify-between">
            <h3 className="text-2xl font-bold text-[#667eea]">📍 현재 위치</h3>
            <button
              onClick={getCurrentLocation}
              disabled={isLoadingLocation}
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              }}
              className="flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50"
              data-testid="button-refresh-location"
            >
              {isLoadingLocation ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>로딩 중...</span>
                </>
              ) : (
                <>
                  <MapPin className="h-4 w-4" />
                  <span>새로고침</span>
                </>
              )}
            </button>
          </div>

          {locationError ? (
            <div className="rounded-xl bg-red-50 p-6 text-center">
              <AlertTriangle className="mx-auto mb-3 h-12 w-12 text-red-500" />
              <p className="mb-4 text-lg font-semibold text-red-900">{locationError}</p>
              <button
                onClick={getCurrentLocation}
                className="rounded-lg bg-red-500 px-6 py-2 font-semibold text-white transition-all hover:bg-red-600"
                data-testid="button-retry-location"
              >
                다시 시도
              </button>
            </div>
          ) : location ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-blue-50 to-purple-50 p-4">
                <span className="font-semibold text-gray-700">위도:</span>
                <span className="font-mono text-lg font-bold text-gray-900">
                  {location.latitude.toFixed(6)}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-blue-50 to-purple-50 p-4">
                <span className="font-semibold text-gray-700">경도:</span>
                <span className="font-mono text-lg font-bold text-gray-900">
                  {location.longitude.toFixed(6)}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-blue-50 to-purple-50 p-4">
                <span className="font-semibold text-gray-700">정확도:</span>
                <span className="font-mono text-lg font-bold text-gray-900">
                  {Math.round(location.accuracy)}m
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-blue-50 to-purple-50 p-4">
                <span className="font-semibold text-gray-700">시간:</span>
                <span className="text-sm font-medium text-gray-900">{location.timestamp}</span>
              </div>
              <a
                href={location.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                }}
                className="mt-4 flex items-center justify-center gap-2 rounded-xl py-4 font-semibold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl"
                data-testid="link-google-maps"
              >
                <MapPin className="h-5 w-5" />
                <span>🗺️ Google Maps에서 보기</span>
              </a>
            </div>
          ) : (
            <div className="py-12 text-center">
              <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-[#667eea]" />
              <p className="text-lg text-gray-600">위치 정보를 가져오는 중...</p>
            </div>
          )}
        </div>

        <div className="mb-10 rounded-2xl bg-white p-8 shadow-xl">
          <div className="mb-6 flex items-center justify-between border-b-2 border-gray-100 pb-5">
            <h2 className="text-3xl font-bold text-[#667eea]">
              비상 연락처 ({contacts?.length || 0}명)
            </h2>
            <button
              onClick={() => setShowContactForm(!showContactForm)}
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              }}
              className="flex items-center gap-2 rounded-full px-7 py-3 text-lg font-semibold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl"
              data-testid="button-toggle-contact-form"
            >
              {showContactForm ? (
                <>
                  <X className="h-5 w-5" />
                  <span>취소</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-5 w-5" />
                  <span>추가</span>
                </>
              )}
            </button>
          </div>

          {showContactForm && (
            <div
              style={{
                background: 'linear-gradient(135deg, #f8f9ff 0%, #f0f2ff 100%)',
              }}
              className="mb-6 rounded-2xl border-2 border-[#e8eaff] p-8"
              data-testid="contact-form"
            >
              <h3 className="mb-5 text-2xl font-semibold text-[#667eea]">새 연락처 추가</h3>
              
              <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-lg font-semibold text-gray-800">이름 *</label>
                  <Input
                    placeholder="예: 엄마, 아빠, 친구"
                    value={newContact.name}
                    onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                    className="border-2 border-gray-300 text-lg focus:border-[#667eea] focus:ring-4 focus:ring-[#667eea]/10"
                    data-testid="input-contact-name"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-lg font-semibold text-gray-800">전화번호 *</label>
                  <Input
                    type="tel"
                    placeholder="01012345678"
                    value={newContact.phone}
                    onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
                    className="border-2 border-gray-300 text-lg focus:border-[#667eea] focus:ring-4 focus:ring-[#667eea]/10"
                    data-testid="input-contact-phone"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-lg font-semibold text-gray-800">관계</label>
                  <Select
                    value={newContact.relationship}
                    onValueChange={(value) => setNewContact({ ...newContact, relationship: value })}
                  >
                    <SelectTrigger className="border-2 border-gray-300 text-lg focus:border-[#667eea] focus:ring-4 focus:ring-[#667eea]/10" data-testid="select-contact-relationship">
                      <SelectValue placeholder="선택하세요" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="가족">가족</SelectItem>
                      <SelectItem value="친구">친구</SelectItem>
                      <SelectItem value="직장동료">직장동료</SelectItem>
                      <SelectItem value="이웃">이웃</SelectItem>
                      <SelectItem value="기타">기타</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <button
                  onClick={handleAddContact}
                  disabled={createContactMutation.isPending}
                  style={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl py-4 text-xl font-semibold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-50"
                  data-testid="button-save-contact"
                >
                  {createContactMutation.isPending ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Save className="h-5 w-5" />
                  )}
                  <span>저장하기</span>
                </button>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {!contacts || contacts.length === 0 ? (
              <div className="py-16 text-center">
                <div className="mb-5 text-6xl">📝</div>
                <p className="mb-3 text-xl font-semibold text-gray-600">아직 비상 연락처가 없습니다</p>
                <p className="text-lg text-gray-400">➕ 추가 버튼을 눌러 연락처를 추가해주세요</p>
              </div>
            ) : (
              contacts.map((contact, index) => (
                <div
                  key={contact.id}
                  style={{
                    background: 'linear-gradient(135deg, #f8f9ff 0%, #ffffff 100%)',
                  }}
                  className="flex items-center gap-5 rounded-2xl border-2 border-[#e8eaff] p-6 transition-all hover:translate-x-2 hover:border-[#667eea] hover:shadow-lg"
                  data-testid={`contact-card-${contact.id}`}
                >
                  <div
                    style={{
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white shadow-md"
                  >
                    #{index + 1}
                  </div>

                  <div className="flex-1">
                    <div className="mb-2 flex items-center gap-3">
                      <span className="text-xl font-bold text-gray-900">{contact.name}</span>
                      {contact.relationship && (
                        <Badge className="bg-[#667eea] text-sm">
                          {contact.relationship}
                        </Badge>
                      )}
                    </div>
                    <div className="text-lg font-medium text-gray-600">📱 {contact.phone}</div>
                    {contact.email && (
                      <div className="text-sm text-gray-500">✉️ {contact.email}</div>
                    )}
                  </div>

                  <button
                    onClick={() => handleDeleteContact(contact.id, contact.name)}
                    disabled={deleteContactMutation.isPending}
                    style={{
                      background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)',
                    }}
                    className="flex items-center gap-2 rounded-2xl px-5 py-2.5 font-semibold text-white shadow-md transition-all hover:scale-105 hover:shadow-lg disabled:opacity-50"
                    data-testid={`button-delete-${contact.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>삭제</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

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

      <Dialog open={showAutoResendModal} onOpenChange={setShowAutoResendModal}>
        <DialogContent className="sm:max-w-[500px]" data-testid="dialog-auto-resend">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-2xl">
              <RotateCw className="h-6 w-6 text-[#667eea]" />
              자동 재알림 설정 / Auto-Resend Setup
            </DialogTitle>
            <DialogDescription className="pt-2 text-base">
              비상 연락이 전송되었습니다. 자동으로 재알림을 보내시겠습니까?
              <br />
              Emergency alert sent. Would you like to enable automatic resend?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-3">
              <Label className="text-base font-semibold">재알림 간격 / Resend Interval</Label>
              <RadioGroup
                value={autoResendInterval.toString()}
                onValueChange={(value) => setAutoResendInterval(parseInt(value) as 5 | 10 | 15)}
                className="space-y-2"
              >
                <div className="flex items-center space-x-3 rounded-lg border p-3 hover:bg-gray-50">
                  <RadioGroupItem value="5" id="interval-5" />
                  <Label htmlFor="interval-5" className="flex-1 cursor-pointer font-normal">
                    5분마다 / Every 5 minutes
                  </Label>
                </div>
                <div className="flex items-center space-x-3 rounded-lg border p-3 hover:bg-gray-50">
                  <RadioGroupItem value="10" id="interval-10" />
                  <Label htmlFor="interval-10" className="flex-1 cursor-pointer font-normal">
                    10분마다 / Every 10 minutes (권장 / Recommended)
                  </Label>
                </div>
                <div className="flex items-center space-x-3 rounded-lg border p-3 hover:bg-gray-50">
                  <RadioGroupItem value="15" id="interval-15" />
                  <Label htmlFor="interval-15" className="flex-1 cursor-pointer font-normal">
                    15분마다 / Every 15 minutes
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label className="text-base font-semibold">최대 재알림 횟수 / Maximum Resends</Label>
              <RadioGroup
                value={autoResendMaxCount.toString()}
                onValueChange={(value) => setAutoResendMaxCount(parseInt(value) as 3 | 4)}
                className="space-y-2"
              >
                <div className="flex items-center space-x-3 rounded-lg border p-3 hover:bg-gray-50">
                  <RadioGroupItem value="3" id="count-3" />
                  <Label htmlFor="count-3" className="flex-1 cursor-pointer font-normal">
                    최대 3회 / Up to 3 times (권장 / Recommended)
                  </Label>
                </div>
                <div className="flex items-center space-x-3 rounded-lg border p-3 hover:bg-gray-50">
                  <RadioGroupItem value="4" id="count-4" />
                  <Label htmlFor="count-4" className="flex-1 cursor-pointer font-normal">
                    최대 4회 / Up to 4 times
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="rounded-lg bg-yellow-50 p-4 text-sm text-yellow-800">
              <p className="font-semibold">⚠️ 주의 / Note:</p>
              <p className="mt-1">
                재알림 발송 15초 전에 알림을 받게 됩니다. 원하지 않으면 취소하실 수 있습니다.
                <br />
                You will be notified 15 seconds before each resend. You can cancel anytime.
              </p>
            </div>
          </div>

          <DialogFooter className="flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              onClick={() => setShowAutoResendModal(false)}
              className="w-full sm:w-auto"
              data-testid="button-auto-resend-later"
            >
              나중에 / Later
            </Button>
            <Button
              onClick={startAutoResend}
              className="w-full bg-gradient-to-r from-[#84fab0] to-[#8fd3f4] hover:opacity-90 sm:w-auto"
              data-testid="button-auto-resend-activate"
            >
              <Bell className="mr-2 h-4 w-4" />
              자동 재알림 활성화 / Activate Auto-Resend
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {autoResendActive && (
        <div className="fixed left-0 right-0 top-0 z-50 mx-auto max-w-md p-4" data-testid="banner-auto-resend">
          <div className="animate-slide-down rounded-2xl bg-gradient-to-r from-[#84fab0] to-[#8fd3f4] p-4 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="animate-spin-slow">
                  <RotateCw className="h-8 w-8 text-white" />
                </div>
                <div className="flex-1 text-white">
                  <p className="font-bold">자동 재알림 활성화 / Auto-Resend Active</p>
                  <p className="mt-1 text-sm opacity-90">
                    재알림 {resendCount}/{autoResendMaxCount}회 전송됨 / {resendCount}/{autoResendMaxCount} resends sent
                  </p>
                  {nextResendTime && (
                    <p className="mt-1 flex items-center gap-1 text-sm opacity-90">
                      <Clock className="h-3 w-3" />
                      다음: {new Date(nextResendTime).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} / Next: {new Date(nextResendTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={stopAutoResend}
                  className="whitespace-nowrap"
                  data-testid="button-stop-auto-resend"
                >
                  <BellOff className="mr-1 h-3 w-3" />
                  중지 / Stop
                </Button>
                {lastAlertDataRef.current && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleManualResend}
                    className="whitespace-nowrap bg-white/20 text-white hover:bg-white/30"
                    data-testid="button-manual-resend"
                  >
                    <Bell className="mr-1 h-3 w-3" />
                    지금 발송 / Send Now
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="fixed bottom-0 left-0 right-0 bg-white/95 py-5 text-center text-gray-600 shadow-[0_-2px_10px_rgba(0,0,0,0.1)]">
        <p>© 2025 KeepMe - Always Keeping You Safe</p>
      </footer>
    </div>
  );
}
