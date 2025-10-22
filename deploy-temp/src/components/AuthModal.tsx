"use client";

import { useState, useEffect } from "react";
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { X, MessageCircle, ExternalLink, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { useNotifications } from '../lib/notification-context';
import { useI18n } from '../lib/i18n-context';

interface AuthModalProps {
  onClose: () => void;
  onAuthSuccess?: () => void;
  onAuthenticated?: () => void; // Keep for backward compatibility
}

export function AuthModal({ onClose, onAuthSuccess, onAuthenticated }: AuthModalProps) {
  const [isCheckingAuth, setIsCheckingAuth] = useState(false);
  const { setUser } = useNotifications();
  const { t } = useI18n();

  // Use onAuthSuccess if provided, otherwise fall back to onAuthenticated
  const handleAuthSuccess = () => {
    if (onAuthSuccess) {
      onAuthSuccess();
    } else if (onAuthenticated) {
      onAuthenticated();
    }
  };

  const handleOpenBot = () => {
    window.open('https://t.me/YourDPSBot', '_blank');
  };

  // Check for successful auth from Telegram bot
  useEffect(() => {
    const checkInterval = setInterval(async () => {
      if (isCheckingAuth) {
        try {
          const response = await fetch('/api/auth/telegram', {
            method: 'GET',
            credentials: 'include',
          });

          if (response.ok) {
            const data = await response.json();
            if (data.user) {
              // User is authenticated
              localStorage.setItem('user', JSON.stringify(data.user));
              setUser({
                userId: data.user.id,
                username: data.user.username,
                firstName: data.user.firstName,
                authenticated: true
              });
              toast.success(t('auth.success_telegram'));
              setIsCheckingAuth(false);
              handleAuthSuccess();
            }
          }
        } catch (error) {
          console.error('Error checking auth:', error);
        }
      }
    }, 2000); // Check every 2 seconds

    return () => clearInterval(checkInterval);
  }, [isCheckingAuth, setUser]);

  const startAuthCheck = () => {
    setIsCheckingAuth(true);
    handleOpenBot();
    toast.info(t('auth.bot_opened'));
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <Card className="w-full max-w-md my-auto max-h-[90vh] flex flex-col">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 flex-shrink-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-primary" />
              {t('auth.telegram_login')}
            </CardTitle>
            <CardDescription className="mt-2">
              {t('auth.description')}
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-4 overflow-y-auto flex-grow">
          {isCheckingAuth ? (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-center space-y-2">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-sm text-blue-700">{t('auth.checking')}</p>
            </div>
          ) : (
            <>
              <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg space-y-3">
                <div className="flex items-start gap-2">
                  <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium flex-shrink-0">
                    1
                  </div>
                  <p className="text-sm text-gray-700">
                    {t('auth.step1')} <span className="font-medium">@YourDPSBot</span>
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium flex-shrink-0">
                    2
                  </div>
                  <p className="text-sm text-gray-700">
                    {t('auth.step2')}
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium flex-shrink-0">
                    3
                  </div>
                  <p className="text-sm text-gray-700">
                    {t('auth.step3')}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Button
                  onClick={startAuthCheck}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  size="lg"
                >
                  <MessageCircle className="mr-2 h-5 w-5" />
                  {t('auth.open_bot')}
                  <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              </div>

              <div className="pt-3 border-t space-y-2">
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-medium text-green-800">{t('auth.after_auth')}</span>
                  </div>
                  <ul className="text-xs text-green-700 space-y-1 ml-6">
                    <li>• {t('auth.benefits.markers')}</li>
                    <li>• {t('auth.benefits.routes')}</li>
                    <li>• {t('auth.benefits.notifications')}</li>
                  </ul>
                </div>
                <p className="text-xs text-gray-500 text-center">
                  {t('auth.after_auth_info')}
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
