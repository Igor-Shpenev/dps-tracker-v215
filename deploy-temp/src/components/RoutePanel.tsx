"use client";

import { useState, useEffect } from "react";
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { X, Plus, Route, Bell, Trash2, Navigation, Eye } from "lucide-react";
import { UserLocation, RoutePoint, SavedRoute } from '../app/page';
import { toast } from "sonner";
import { useI18n } from '../lib/i18n-context';

interface RouteData {
  id: string;
  name: string;
  points: { lat: number; lng: number }[];
  notifications: boolean;
  created: number;
  color?: string;
}

interface RoutePanelProps {
  onClose: () => void;
  userLocation: UserLocation | null;
  onStartCreatingRoute?: () => void;
  isCreatingRoute?: boolean;
  routePoints?: RoutePoint[];
  onSaveRoute?: (name: string) => void;
  onViewRoute?: (route: SavedRoute) => void;
}

export function RoutePanel({
  onClose,
  userLocation,
  onStartCreatingRoute,
  isCreatingRoute = false,
  routePoints = [],
  onSaveRoute,
  onViewRoute
}: RoutePanelProps) {
  const { t } = useI18n();
  const [routes, setRoutes] = useState<RouteData[]>([]);
  const [newRouteName, setNewRouteName] = useState("");
  const [showNameInput, setShowNameInput] = useState(false);

  useEffect(() => {
    const savedRoutes = localStorage.getItem("userRoutes");
    if (savedRoutes) {
      setRoutes(JSON.parse(savedRoutes));
    }
  }, []);

  // Если мы вернулись с создания маршрута и есть точки
  useEffect(() => {
    if (isCreatingRoute && routePoints.length >= 2) {
      setShowNameInput(true);
    }
  }, [isCreatingRoute, routePoints]);

  const saveRoutes = (newRoutes: RouteData[]) => {
    setRoutes(newRoutes);
    localStorage.setItem("userRoutes", JSON.stringify(newRoutes));
  };

  const handleStartCreatingRoute = () => {
    if (onStartCreatingRoute) {
      onStartCreatingRoute();
    }
  };

  const handleSaveRoute = () => {
    if (!newRouteName.trim()) {
      toast.error(t('route.enter_name_error'));
      return;
    }

    if (onSaveRoute) {
      onSaveRoute(newRouteName.trim());

      // Обновляем локальный список маршрутов
      const savedRoutes = localStorage.getItem("userRoutes");
      if (savedRoutes) {
        setRoutes(JSON.parse(savedRoutes));
      }

      // Сбрасываем состояние
      setNewRouteName("");
      setShowNameInput(false);
    }
  };

  const deleteRoute = (routeId: string) => {
    const updatedRoutes = routes.filter(route => route.id !== routeId);
    saveRoutes(updatedRoutes);
    toast.success(t('route.deleted'));
  };

  const toggleNotifications = (routeId: string) => {
    const updatedRoutes = routes.map(route => {
      if (route.id === routeId) {
        return { ...route, notifications: !route.notifications };
      }
      return route;
    });
    saveRoutes(updatedRoutes);

    const route = updatedRoutes.find(r => r.id === routeId);
    if (route) {
      toast.success(
        route.notifications
          ? t('route.notifications_enabled_for', { name: route.name })
          : t('route.notifications_disabled_for', { name: route.name })
      );
    }
  };

  const handleViewRoute = (route: RouteData) => {
    if (onViewRoute) {
      onViewRoute(route as SavedRoute);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 pb-20 sm:pb-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <Card className="w-full sm:max-w-md rounded-t-lg sm:rounded-lg rounded-b-none sm:rounded-b-lg m-0 h-[85vh] sm:max-h-[85vh] overflow-hidden flex flex-col">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 flex-shrink-0">
          <CardTitle className="flex items-center gap-2">
            <Route className="w-5 h-5" />
            {t('route.my_routes')}
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-4 overflow-y-auto flex-grow">
          {/* Если показываем ввод имени после создания маршрута */}
          {showNameInput && isCreatingRoute && routePoints.length >= 2 ? (
            <div className="space-y-4 p-4 bg-blue-50 rounded-lg">
              <h4 className="font-medium">{t('route.saving_route')}</h4>

              <div className="text-sm text-gray-600">
                <p>{t('route.route_created', { count: routePoints.length })}</p>
              </div>

              <Input
                value={newRouteName}
                onChange={(e) => setNewRouteName(e.target.value)}
                placeholder={t('route.route_name_placeholder')}
                autoFocus
              />

              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    setShowNameInput(false);
                    setNewRouteName("");
                  }}
                  variant="outline"
                  size="sm"
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  onClick={handleSaveRoute}
                  size="sm"
                  disabled={!newRouteName.trim()}
                >
                  {t('route.save_route')}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              onClick={handleStartCreatingRoute}
              className="w-full flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {t('route.create_route')}
            </Button>
          )}

          {routes.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-medium text-sm">{t('route.saved')}</h4>

              {routes.map((route) => (
                <div key={route.id} className="p-3 border rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {route.color && (
                        <div
                          className="w-4 h-4 rounded-full border-2 border-white shadow-sm"
                          style={{ backgroundColor: route.color }}
                        />
                      )}
                      <h5 className="font-medium">{route.name}</h5>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        onClick={() => handleViewRoute(route)}
                        variant="ghost"
                        size="sm"
                        className="text-blue-600 hover:text-blue-700"
                        title={t('route.show_on_map')}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        onClick={() => deleteRoute(route.id)}
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Navigation className="w-4 h-4" />
                    <span>{t('route.points_count', { count: route.points.length })}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <Badge variant={route.notifications ? "default" : "secondary"}>
                      {route.notifications ? t('route.notifications_enabled') : t('route.notifications_disabled')}
                    </Badge>

                    <Button
                      onClick={() => toggleNotifications(route.id)}
                      variant="ghost"
                      size="sm"
                      className="flex items-center gap-1"
                    >
                      <Bell className={`w-4 h-4 ${route.notifications ? "text-blue-600" : "text-gray-400"}`} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {routes.length === 0 && !showNameInput && (
            <div className="text-center py-8 text-gray-500">
              <Route className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">{t('route.no_saved_routes')}</p>
              <p className="text-xs mt-1">
                {t('route.create_route_description')}
              </p>
            </div>
          )}

          <div className="pt-4 border-t">
            <div className="text-xs text-gray-500 space-y-1">
              <p>{t('route.telegram_notifications_info')}</p>
              <p>{t('route.auto_delete_info')}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
