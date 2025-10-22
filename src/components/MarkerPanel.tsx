"use client";

import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { X, AlertTriangle, Clock, Flag } from "lucide-react";
import { MarkerData } from '../app/page';
import { formatDistanceToNow } from "date-fns";
import { ru } from "date-fns/locale";

interface MarkerPanelProps {
  marker: MarkerData;
  onClose: () => void;
  onReport: () => void;
  canReport: boolean;
}

export function MarkerPanel({ marker, onClose, onReport, canReport }: MarkerPanelProps) {
  const getMarkerInfo = (type: MarkerData["type"]) => {
    switch (type) {
      case "dps":
        return {
          title: "ДПС",
          description: "Пост дорожно-патрульной службы",
          icon: "🚔",
          color: "bg-blue-100 text-blue-800",
        };
      case "accident":
        return {
          title: "ДТП",
          description: "Дорожно-транспортное происшествие",
          icon: "🚗",
          color: "bg-red-100 text-red-800",
        };
      case "sos":
        return {
          title: "SOS",
          description: "Требуется помощь",
          icon: "🆘",
          color: "bg-red-500 text-white",
        };
      default:
        return {
          title: "Другое",
          description: "Другое событие на дороге",
          icon: "⚠️",
          color: "bg-orange-100 text-orange-800",
        };
    }
  };

  const markerInfo = getMarkerInfo(marker.type);
  const timeAgo = formatDistanceToNow(new Date(marker.timestamp), {
    addSuffix: true,
    locale: ru,
  });

  const handleReport = () => {
    onReport();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end justify-center z-50">
      <Card className="w-full max-w-md rounded-t-lg rounded-b-none m-0">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <span className="text-2xl">{markerInfo.icon}</span>
            {markerInfo.title}
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Badge className={markerInfo.color}>
              {markerInfo.description}
            </Badge>
          </div>

          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Clock className="w-4 h-4" />
            <span>Добавлено {timeAgo}</span>
          </div>

          {marker.description && (
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm">{marker.description}</p>
            </div>
          )}

          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Координаты:</span>
            <span className="font-mono">
              {marker.lat.toFixed(6)}, {marker.lng.toFixed(6)}
            </span>
          </div>

          {marker.reports > 0 && (
            <div className="flex items-center gap-2 p-2 bg-yellow-50 rounded-lg">
              <AlertTriangle className="w-4 h-4 text-yellow-600" />
              <span className="text-sm text-yellow-800">
                {marker.reports} жалоб на отсутствие
              </span>
            </div>
          )}

          {canReport ? (
            <Button
              onClick={handleReport}
              variant="outline"
              className="w-full flex items-center gap-2"
            >
              <Flag className="w-4 h-4" />
              Сообщить об отсутствии
            </Button>
          ) : (
            <div className="p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                Войдите в систему, чтобы сообщить об отсутствии метки
              </p>
            </div>
          )}

          <div className="pt-2 border-t">
            <Button onClick={onClose} className="w-full">
              Закрыть
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
