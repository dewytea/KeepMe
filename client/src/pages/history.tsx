import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import type { EmergencyAlert, EmergencyContact } from "@shared/schema";
import { Shield, MapPin, Clock, Users, AlertCircle, Loader2, Eye, EyeOff, Filter, ArrowUpDown, MousePointer, Mic, Smartphone, Zap, Hand } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

type FilterType = "all" | "button" | "voice" | "shake" | "rapidClick" | "stealth";
type SortOrder = "newest" | "oldest";

export default function History() {
  const [filter, setFilter] = useState<FilterType>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");

  const { data: alerts, isLoading: alertsLoading } = useQuery<EmergencyAlert[]>({
    queryKey: ["/api/alerts"],
  });

  const { data: contacts } = useQuery<EmergencyContact[]>({
    queryKey: ["/api/contacts"],
  });

  const getContactNames = (contactIds?: string[] | null) => {
    if (!contactIds || !contacts) return [];
    return contactIds
      .map(id => contacts.find(c => c.id === id)?.name)
      .filter(Boolean) as string[];
  };

  const getAlertTypeLabel = (alertType: string) => {
    switch (alertType) {
      case "button":
        return "버튼 클릭 / Button Click";
      case "stealth":
        return "은밀 모드 / Stealth Mode";
      case "voice":
        return "음성 활성화 / Voice Activated";
      case "shake":
        return "흔들기 감지 / Shake Detection";
      case "rapidClick":
        return "연속 클릭 / Rapid Click";
      case "emergency":
        return "긴급 상황 / Emergency";
      default:
        return alertType;
    }
  };

  const getAlertTypeIcon = (alertType: string) => {
    switch (alertType) {
      case "button":
        return MousePointer;
      case "voice":
        return Mic;
      case "shake":
        return Smartphone;
      case "rapidClick":
        return Zap;
      case "stealth":
        return EyeOff;
      default:
        return AlertCircle;
    }
  };

  const filteredAndSortedAlerts = useMemo(() => {
    if (!alerts) return [];

    let filtered = alerts;
    if (filter !== "all") {
      filtered = alerts.filter(alert => alert.alertType === filter);
    }

    const sorted = [...filtered].sort((a, b) => {
      const dateA = new Date(a.triggeredAt).getTime();
      const dateB = new Date(b.triggeredAt).getTime();
      return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
    });

    return sorted;
  }, [alerts, filter, sortOrder]);

  const filterOptions: { value: FilterType; label: string; count: number }[] = useMemo(() => {
    if (!alerts) return [];

    return [
      { value: "all", label: "전체 / All", count: alerts.length },
      { value: "button", label: "버튼 / Button", count: alerts.filter(a => a.alertType === "button").length },
      { value: "voice", label: "음성 / Voice", count: alerts.filter(a => a.alertType === "voice").length },
      { value: "shake", label: "흔들기 / Shake", count: alerts.filter(a => a.alertType === "shake").length },
      { value: "rapidClick", label: "연속 클릭 / Rapid", count: alerts.filter(a => a.alertType === "rapidClick").length },
      { value: "stealth", label: "은밀 / Stealth", count: alerts.filter(a => a.alertType === "stealth").length },
    ];
  }, [alerts]);

  return (
    <div className="min-h-screen pb-20">
      <header className="bg-white/95 px-5 py-6 shadow-md">
        <div className="container mx-auto max-w-6xl">
          <div className="flex items-center gap-3">
            <Shield className="h-7 w-7 text-[#667eea]" />
            <div>
              <h1 className="text-2xl font-bold text-[#667eea]">알림 기록</h1>
              <p className="text-sm text-gray-600">Alert History</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-6xl px-4 py-6">
        {alertsLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-[#667eea]" />
          </div>
        ) : !alerts || alerts.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-lg">
            <AlertCircle className="mx-auto mb-4 h-12 w-12 text-gray-400" />
            <h3 className="mb-2 text-lg font-semibold text-[#667eea]">
              알림 기록 없음 / No Alert History
            </h3>
            <p className="text-sm text-gray-600">
              긴급 알림을 보낸 기록이 없습니다
              <br />
              No emergency alerts have been sent yet
            </p>
          </div>
        ) : (
          <>
            {/* Filters and Sort */}
            <div className="mb-6 space-y-4">
              {/* Filter Buttons */}
              <div className="rounded-2xl bg-white p-4 shadow-lg">
                <div className="mb-3 flex items-center gap-2">
                  <Filter className="h-4 w-4 text-[#667eea]" />
                  <h3 className="text-sm font-semibold text-[#667eea]">
                    필터 / Filter
                  </h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {filterOptions.map((option) => (
                    <Button
                      key={option.value}
                      size="sm"
                      variant={filter === option.value ? "default" : "outline"}
                      onClick={() => setFilter(option.value)}
                      className={cn(
                        filter === option.value &&
                          "bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white hover:from-[#667eea]/90 hover:to-[#764ba2]/90"
                      )}
                      data-testid={`button-filter-${option.value}`}
                    >
                      {option.label} ({option.count})
                    </Button>
                  ))}
                </div>
              </div>

              {/* Sort Toggle */}
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSortOrder(prev => prev === "newest" ? "oldest" : "newest")}
                  className="gap-2"
                  data-testid="button-sort-toggle"
                >
                  <ArrowUpDown className="h-4 w-4" />
                  {sortOrder === "newest" ? "최신순 / Newest" : "오래된순 / Oldest"}
                </Button>
              </div>
            </div>

            {/* Alert List */}
            {filteredAndSortedAlerts.length === 0 ? (
              <div className="rounded-2xl bg-white p-12 text-center shadow-lg">
                <AlertCircle className="mx-auto mb-4 h-12 w-12 text-gray-400" />
                <h3 className="mb-2 text-lg font-semibold text-[#667eea]">
                  필터와 일치하는 알림 없음
                </h3>
                <p className="text-sm text-gray-600">
                  No alerts match the selected filter
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredAndSortedAlerts.map((alert, index) => {
              const contactNames = getContactNames(alert.contactIds);
              const hasLocation = alert.latitude && alert.longitude;

              return (
                <Card
                  key={alert.id}
                  className="relative overflow-hidden rounded-2xl bg-white p-6 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                  data-testid={`card-alert-${alert.id}`}
                >
                  {/* Timeline connector */}
                  {index < filteredAndSortedAlerts.length - 1 && (
                    <div className="absolute left-8 top-full h-full w-0.5 translate-y-6 bg-gray-200" style={{ height: '1rem' }} />
                  )}

                  <div className="flex gap-4">
                    {/* Timeline dot */}
                    <div className="relative flex-shrink-0">
                      <div
                        className={cn(
                          "flex h-12 w-12 items-center justify-center rounded-full",
                          alert.isStealth
                            ? "bg-[#667eea]/10 text-[#667eea]"
                            : "bg-red-50 text-red-600"
                        )}
                      >
                        {alert.isStealth ? (
                          <EyeOff className="h-5 w-5" />
                        ) : (
                          <Eye className="h-5 w-5" />
                        )}
                      </div>
                    </div>

                    {/* Alert content */}
                    <div className="flex-1 space-y-3">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3
                            className="text-lg font-semibold text-[#667eea]"
                            data-testid={`text-alert-type-${alert.id}`}
                          >
                            {getAlertTypeLabel(alert.alertType)}
                          </h3>
                          <div className="mt-1 flex items-center gap-2 text-sm text-gray-600">
                            <Clock className="h-4 w-4" />
                            <span data-testid={`text-alert-time-${alert.id}`}>
                              {format(new Date(alert.triggeredAt), "yyyy-MM-dd HH:mm:ss")}
                            </span>
                          </div>
                        </div>
                        <Badge
                          variant={alert.isStealth ? "secondary" : "destructive"}
                          className="shrink-0"
                        >
                          {alert.isStealth ? "은밀 / Stealth" : "긴급 / Emergency"}
                        </Badge>
                      </div>

                      {/* Location */}
                      {hasLocation && (
                        <div className="rounded-xl border border-green-200 bg-green-50 p-3">
                          <div className="flex items-start gap-2">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                            <div className="flex-1 text-sm">
                              <p className="font-medium text-green-900">
                                위치 공유됨 / Location Shared
                              </p>
                              <p className="text-green-700" data-testid={`text-alert-location-${alert.id}`}>
                                {alert.latitude}, {alert.longitude}
                              </p>
                              {alert.locationName && (
                                <p className="text-green-700">{alert.locationName}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Contacted people */}
                      {contactNames.length > 0 && (
                        <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
                          <div className="flex items-start gap-2">
                            <Users className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                            <div className="flex-1 text-sm">
                              <p className="font-medium text-blue-900">
                                연락한 사람 / Contacts Notified ({contactNames.length})
                              </p>
                              <div className="mt-1 flex flex-wrap gap-1">
                                {contactNames.map((name, i) => (
                                  <Badge
                                    key={i}
                                    variant="outline"
                                    className="border-blue-300 text-blue-700"
                                  >
                                    {name}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Notes */}
                      {alert.notes && (
                        <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                          <p className="text-sm text-gray-700">{alert.notes}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </>
        )}
      </main>
    </div>
  );
}
