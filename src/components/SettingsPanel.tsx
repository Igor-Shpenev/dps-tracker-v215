"use client";

import { X, Sun, Moon, Monitor, User, MapPin, Bell, Info, Globe, Satellite, Map as MapIcon, Trees, Navigation, CheckCircle, XCircle, Clock, Timer, BarChart3, Activity, TrendingUp, AlertCircle, Shield, ChevronRight, Filter, Clock3, Calendar, Settings, Eye, EyeOff, Palette, RotateCcw, Search, ChevronDown, ChevronUp, Wifi, WifiOff, LogIn } from "lucide-react";
import { useTheme } from '../lib/theme-context';
import { useMapSettings } from '../lib/map-settings-context';
import { useNotifications, MONITORING_INTERVALS } from '../lib/notification-context';
import { useI18n, Language } from '../lib/i18n-context';
import { useMarkerColors } from '../lib/marker-colors-context';
import { useSSE } from '../hooks/useSSE';
import { SSEStatus } from './SSEStatus';
import { ColorPicker } from './ColorPicker';
import { CityStatsPanel } from './CityStatsPanel';
import { UserReliabilityCard } from './UserReliabilityCard';
import { MarkerReliabilityFilter, MarkerFilterSettings } from './MarkerReliabilityFilter';
import { LevelProgressBar } from './LevelProgressBar';
import { AchievementsPanel } from './AchievementsPanel';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Switch } from './ui/switch';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Input } from './ui/input';
import { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { useRouter } from 'next/navigation';

interface SettingsPanelProps {
  onClose: () => void;
  isAuthenticated: boolean;
}

type MapStyle = 'standard' | 'satellite' | 'dark' | 'outdoors' | 'streets';

// Список городов
const RUSSIAN_CITIES = [
  { name: "Москва", lat: 55.7558, lng: 37.6176 },
  { name: "Санкт-Петербург", lat: 59.9311, lng: 30.3609 },
  { name: "Новосибирск", lat: 55.0084, lng: 82.9357 },
  { name: "Екатеринбург", lat: 56.8431, lng: 60.6454 },
  { name: "Казань", lat: 55.8304, lng: 49.0661 },
  { name: "Нижний Новгород", lat: 56.2965, lng: 43.9361 },
  { name: "Челябинск", lat: 55.1644, lng: 61.4368 },
  { name: "Самара", lat: 53.2001, lng: 50.15 },
  { name: "Омск", lat: 54.9885, lng: 73.3242 },
  { name: "Ростов-на-Дону", lat: 47.2357, lng: 39.7015 },
  { name: "Уфа", lat: 54.7388, lng: 55.9721 },
  { name: "Красноярск", lat: 56.0153, lng: 92.8932 },
  { name: "Воронеж", lat: 51.6720, lng: 39.1843 },
  { name: "Пермь", lat: 58.0105, lng: 56.2502 },
  { name: "Волгоград", lat: 48.7080, lng: 44.5133 },
];

const CITIES_BY_REGION: Array<{
  region: string;
  cities: Array<{ name: string; lat: number; lng: number }>;
}> = [
  {
    region: "Московская область",
    cities: [
      { name: "Балашиха", lat: 55.8094, lng: 37.9580 },
      { name: "Химки", lat: 55.8970, lng: 37.4296 },
      { name: "Подольск", lat: 55.4242, lng: 37.5486 },
      { name: "Королёв", lat: 55.9233, lng: 37.8554 },
      { name: "Мытищи", lat: 55.9116, lng: 37.7307 },
      { name: "Люберцы", lat: 55.6758, lng: 37.8937 },
      { name: "Красногорск", lat: 55.8208, lng: 37.3308 },
      { name: "Электросталь", lat: 55.7896, lng: 38.4466 },
      { name: "Коломна", lat: 55.0794, lng: 38.7783 },
      { name: "Одинцово", lat: 55.6797, lng: 37.2669 },
      { name: "Серпухов", lat: 54.9156, lng: 37.4111 },
      { name: "Орехово-Зуево", lat: 55.8067, lng: 38.9617 },
    ]
  },
  {
    region: "Краснодарский край",
    cities: [
      { name: "Краснодар", lat: 45.0355, lng: 38.9753 },
      { name: "Сочи", lat: 43.6028, lng: 39.7342 },
      { name: "Новороссийск", lat: 44.7230, lng: 37.7687 },
      { name: "Армавир", lat: 44.9892, lng: 41.1234 },
      { name: "Ейск", lat: 46.7114, lng: 38.2739 },
      { name: "Анапа", lat: 44.8950, lng: 37.3162 },
      { name: "Туапсе", lat: 44.0975, lng: 39.0761 },
      { name: "Кропоткин", lat: 45.4375, lng: 40.5757 },
      { name: "Славянск-на-Кубани", lat: 45.2572, lng: 38.1250 },
    ]
  },
  {
    region: "Свердловская область",
    cities: [
      { name: "Нижний Тагил", lat: 57.9190, lng: 59.9650 },
      { name: "Каменск-Уральский", lat: 56.4151, lng: 61.9189 },
      { name: "Первоуральск", lat: 56.9085, lng: 59.9441 },
      { name: "Серов", lat: 59.6031, lng: 60.5783 },
      { name: "Новоуральск", lat: 57.2439, lng: 60.0831 },
      { name: "Асбест", lat: 57.0097, lng: 61.4586 },
      { name: "Ревда", lat: 56.7989, lng: 59.9289 },
      { name: "Полевской", lat: 56.4425, lng: 60.1894 },
    ]
  },
  {
    region: "Республика Татарстан",
    cities: [
      { name: "Набережные Челны", lat: 55.7430, lng: 52.4078 },
      { name: "Альметьевск", lat: 54.9003, lng: 52.2974 },
      { name: "Нижнекамск", lat: 55.6364, lng: 51.8206 },
      { name: "Зеленодольск", lat: 55.8467, lng: 48.5050 },
      { name: "Бугульма", lat: 54.5408, lng: 52.7972 },
      { name: "Елабуга", lat: 55.7575, lng: 52.0478 },
      { name: "Лениногорск", lat: 54.5972, lng: 52.4617 },
    ]
  },
  {
    region: "Челябинская область",
    cities: [
      { name: "Магнитогорск", lat: 53.4071, lng: 58.9794 },
      { name: "Златоуст", lat: 55.1714, lng: 59.6508 },
      { name: "Миасс", lat: 55.0450, lng: 60.1082 },
      { name: "Копейск", lat: 55.1169, lng: 61.6175 },
      { name: "Озёрск", lat: 55.7572, lng: 60.7028 },
      { name: "Троицк", lat: 54.0978, lng: 61.5781 },
      { name: "Снежинск", lat: 56.0850, lng: 60.7306 },
      { name: "Сатка", lat: 55.0428, lng: 59.0322 },
    ]
  },
  {
    region: "Самарская область",
    cities: [
      { name: "Тольятти", lat: 53.5303, lng: 49.3461 },
      { name: "Сызрань", lat: 53.1585, lng: 48.4681 },
      { name: "Новокуйбышевск", lat: 53.0975, lng: 49.9508 },
      { name: "Чапаевск", lat: 52.9833, lng: 49.7167 },
      { name: "Отрадный", lat: 53.3778, lng: 51.3478 },
      { name: "Жигулёвск", lat: 53.3969, lng: 49.4947 },
      { name: "Похвистнево", lat: 53.6569, lng: 52.1225 },
    ]
  },
  {
    region: "Ростовская область",
    cities: [
      { name: "Таганрог", lat: 47.2362, lng: 38.8969 },
      { name: "Шахты", lat: 47.7089, lng: 40.2145 },
      { name: "Новочеркасск", lat: 47.4213, lng: 40.0927 },
      { name: "Волгодонск", lat: 47.5132, lng: 42.1532 },
      { name: "Батайск", lat: 47.1422, lng: 39.7511 },
      { name: "Новошахтинск", lat: 47.7583, lng: 39.9361 },
      { name: "Каменск-Шахтинский", lat: 48.3178, lng: 40.2606 },
      { name: "Азов", lat: 47.1067, lng: 39.4167 },
      { name: "Гуково", lat: 48.0553, lng: 39.9389 },
    ]
  },
  {
    region: "Республика Башкортостан",
    cities: [
      { name: "Стерлитамак", lat: 53.6246, lng: 55.9506 },
      { name: "Салават", lat: 53.3612, lng: 55.9289 },
      { name: "Нефтекамск", lat: 56.0880, lng: 54.2667 },
      { name: "Октябрьский", lat: 54.4814, lng: 53.4719 },
      { name: "Белорецк", lat: 53.9628, lng: 58.3994 },
      { name: "Туймазы", lat: 54.6075, lng: 53.7000 },
      { name: "Ишимбай", lat: 53.4506, lng: 56.0428 },
      { name: "Кумертау", lat: 52.7642, lng: 55.7864 },
    ]
  },
  {
    region: "Красноярский край",
    cities: [
      { name: "Норильск", lat: 69.3558, lng: 88.1893 },
      { name: "Ачинск", lat: 56.2694, lng: 90.4993 },
      { name: "Канск", lat: 56.2014, lng: 95.7175 },
      { name: "Железногорск", lat: 56.2531, lng: 93.5325 },
      { name: "Минусинск", lat: 53.7067, lng: 91.6872 },
      { name: "Зеленогорск", lat: 56.1122, lng: 94.5969 },
      { name: "Лесосибирск", lat: 58.2344, lng: 92.4756 },
    ]
  },
  {
    region: "Пермский край",
    cities: [
      { name: "Березники", lat: 59.4091, lng: 56.8200 },
      { name: "Соликамск", lat: 59.6316, lng: 56.7681 },
      { name: "Чайковский", lat: 56.7664, lng: 54.1147 },
      { name: "Кунгур", lat: 57.4375, lng: 56.9456 },
      { name: "Лысьва", lat: 58.1083, lng: 57.8056 },
      { name: "Краснокамск", lat: 58.0825, lng: 55.7553 },
      { name: "Губаха", lat: 58.8372, lng: 57.5544 },
    ]
  },
  {
    region: "Волгоградская область",
    cities: [
      { name: "Волжский", lat: 48.7854, lng: 44.7750 },
      { name: "Камышин", lat: 50.0983, lng: 45.4166 },
      { name: "Михайловка", lat: 50.0606, lng: 43.2394 },
      { name: "Урюпинск", lat: 50.7947, lng: 42.0139 },
      { name: "Фролово", lat: 49.7658, lng: 43.6561 },
      { name: "Калач-на-Дону", lat: 48.6833, lng: 43.5333 },
      { name: "Котово", lat: 50.3200, lng: 44.8028 },
    ]
  },
  {
    region: "Нижегородская область",
    cities: [
      { name: "Дзержинск", lat: 56.2389, lng: 43.4585 },
      { name: "Арзамас", lat: 55.3953, lng: 43.8408 },
      { name: "Саров", lat: 54.9392, lng: 43.3406 },
      { name: "Бор", lat: 56.3583, lng: 44.0653 },
      { name: "Выкса", lat: 55.3178, lng: 42.1731 },
      { name: "Павлово", lat: 55.9669, lng: 43.0925 },
      { name: "Кстово", lat: 56.1500, lng: 44.2000 },
    ]
  },
  {
    region: "Новосибирская область",
    cities: [
      { name: "Бердск", lat: 54.7584, lng: 83.0964 },
      { name: "Искитим", lat: 54.6411, lng: 83.3076 },
      { name: "Куйбышев", lat: 55.4428, lng: 78.3225 },
      { name: "Татарск", lat: 55.2158, lng: 75.9742 },
      { name: "Барабинск", lat: 55.3500, lng: 78.3500 },
      { name: "Карасук", lat: 53.7333, lng: 78.0333 },
      { name: "Черепаново", lat: 54.2239, lng: 83.3758 },
    ]
  },
  {
    region: "Иркутская область",
    cities: [
      { name: "Иркутск", lat: 52.2978, lng: 104.2964 },
      { name: "Братск", lat: 56.1515, lng: 101.6343 },
      { name: "Ангарск", lat: 52.5403, lng: 103.8886 },
      { name: "Усть-Илимск", lat: 58.0006, lng: 102.6614 },
      { name: "Усолье-Сибирское", lat: 52.7511, lng: 103.6453 },
      { name: "Черемхово", lat: 53.1556, lng: 103.0658 },
      { name: "Шелехов", lat: 52.2114, lng: 104.0956 },
      { name: "Тулун", lat: 54.5631, lng: 100.5789 },
    ]
  },
  {
    region: "Кемеровская область",
    cities: [
      { name: "Кемерово", lat: 55.3547, lng: 86.0861 },
      { name: "Новокузнецк", lat: 53.7557, lng: 87.1099 },
      { name: "Прокопьевск", lat: 53.9061, lng: 86.7194 },
      { name: "Белово", lat: 54.4178, lng: 86.2978 },
      { name: "Ленинск-Кузнецкий", lat: 54.6569, lng: 86.1739 },
      { name: "Киселёвск", lat: 53.9908, lng: 86.6392 },
      { name: "Междуреченск", lat: 53.6942, lng: 88.0606 },
      { name: "Анжеро-Судженск", lat: 56.0808, lng: 86.0283 },
    ]
  },
  {
    region: "Тюменская область",
    cities: [
      { name: "Тюмень", lat: 57.1522, lng: 65.5272 },
      { name: "Тобольск", lat: 58.1985, lng: 68.2543 },
      { name: "Сургут", lat: 61.2500, lng: 73.3964 },
      { name: "Нижневартовск", lat: 60.9344, lng: 76.5531 },
      { name: "Ишим", lat: 56.1128, lng: 69.4886 },
      { name: "Ялуторовск", lat: 56.6528, lng: 66.3000 },
      { name: "Заводоуковск", lat: 56.5033, lng: 66.5539 },
      { name: "Ноябрьск", lat: 63.2000, lng: 75.4500 },
    ]
  },
  {
    region: "Алтайский край",
    cities: [
      { name: "Барнаул", lat: 53.3479, lng: 83.7798 },
      { name: "Бийск", lat: 52.5396, lng: 85.2071 },
      { name: "Рубцовск", lat: 51.5009, lng: 81.2073 },
      { name: "Новоалтайск", lat: 53.4117, lng: 83.9381 },
      { name: "Камень-на-Оби", lat: 53.7894, lng: 81.3478 },
      { name: "Славгород", lat: 52.9978, lng: 78.6450 },
      { name: "Заринск", lat: 53.7092, lng: 84.9356 },
    ]
  },
  {
    region: "Приморский край",
    cities: [
      { name: "Владивосток", lat: 43.1155, lng: 131.8855 },
      { name: "Уссурийск", lat: 43.7985, lng: 131.9484 },
      { name: "Находка", lat: 42.8133, lng: 132.8735 },
      { name: "Артём", lat: 43.3500, lng: 132.1900 },
      { name: "Большой Камень", lat: 43.1106, lng: 132.3481 },
      { name: "Арсеньев", lat: 44.1647, lng: 133.2756 },
      { name: "Спасск-Дальний", lat: 44.5992, lng: 132.8217 },
    ]
  },
  {
    region: "Хабаровский край",
    cities: [
      { name: "Хабаровск", lat: 48.4827, lng: 135.0838 },
      { name: "Комсомольск-на-Амуре", lat: 50.5497, lng: 137.0108 },
      { name: "Амурск", lat: 50.2244, lng: 136.8986 },
      { name: "Советская Гавань", lat: 48.9689, lng: 140.2842 },
      { name: "Бикин", lat: 46.8167, lng: 134.2500 },
      { name: "Николаевск-на-Амуре", lat: 53.1442, lng: 140.7314 },
    ]
  },
  {
    region: "Ставропольский край",
    cities: [
      { name: "Ставрополь", lat: 45.0428, lng: 41.9734 },
      { name: "Пятигорск", lat: 44.0486, lng: 43.0594 },
      { name: "Кисловодск", lat: 43.9087, lng: 42.7208 },
      { name: "Невинномысск", lat: 44.6314, lng: 41.9428 },
      { name: "Ессентуки", lat: 44.0444, lng: 42.8597 },
      { name: "Минеральные Воды", lat: 44.2089, lng: 43.1361 },
      { name: "Георгиевск", lat: 44.1497, lng: 43.4706 },
      { name: "Михайловск", lat: 45.1297, lng: 42.0272 },
    ]
  },
  {
    region: "Республика Дагестан",
    cities: [
      { name: "Махачкала", lat: 42.9849, lng: 47.5047 },
      { name: "Дербент", lat: 42.0679, lng: 48.2899 },
      { name: "Хасавюрт", lat: 43.2509, lng: 46.5877 },
      { name: "Каспийск", lat: 42.8817, lng: 47.6380 },
      { name: "Буйнакск", lat: 42.8208, lng: 47.1186 },
      { name: "Кизляр", lat: 43.8556, lng: 46.7161 },
      { name: "Избербаш", lat: 42.5678, lng: 47.8664 },
      { name: "Кизилюрт", lat: 43.2019, lng: 46.8731 },
    ]
  },
  {
    region: "Другие регионы",
    cities: [
      { name: "Владимир", lat: 56.1366, lng: 40.3966 },
      { name: "Калуга", lat: 54.5293, lng: 36.2754 },
      { name: "Тверь", lat: 56.8587, lng: 35.9176 },
      { name: "Тула", lat: 54.1961, lng: 37.6182 },
      { name: "Рязань", lat: 54.6269, lng: 39.6916 },
      { name: "Ярославль", lat: 57.6261, lng: 39.8845 },
      { name: "Оренбург", lat: 51.7727, lng: 55.0988 },
      { name: "Пенза", lat: 53.1950, lng: 45.0184 },
      { name: "Липецк", lat: 52.6103, lng: 39.5923 },
      { name: "Киров", lat: 58.6035, lng: 49.6679 },
      { name: "Чебоксары", lat: 56.1439, lng: 47.2486 },
      { name: "Курск", lat: 51.7373, lng: 36.1873 },
      { name: "Брянск", lat: 53.2521, lng: 34.3717 },
      { name: "Иваново", lat: 56.9970, lng: 40.9737 },
      { name: "Ульяновск", lat: 54.3142, lng: 48.4031 },
      { name: "Томск", lat: 56.4977, lng: 84.9744 },
      { name: "Астрахань", lat: 46.3497, lng: 48.0408 },
      { name: "Саратов", lat: 51.5336, lng: 46.0342 },
      { name: "Орёл", lat: 52.9651, lng: 36.0785 },
      { name: "Смоленск", lat: 54.7818, lng: 32.0401 },
      { name: "Калининград", lat: 54.7104, lng: 20.4522 },
      { name: "Мурманск", lat: 68.9585, lng: 33.0827 },
      { name: "Архангельск", lat: 64.5401, lng: 40.5433 },
      { name: "Вологда", lat: 59.2239, lng: 39.8843 },
      { name: "Череповец", lat: 59.1333, lng: 37.9000 },
      { name: "Петрозаводск", lat: 61.7849, lng: 34.3469 },
      { name: "Псков", lat: 57.8136, lng: 28.3496 },
      { name: "Великий Новгород", lat: 58.5218, lng: 31.2755 },
      { name: "Сыктывкар", lat: 61.6681, lng: 50.8372 },
      { name: "Йошкар-Ола", lat: 56.6343, lng: 47.8903 },
      { name: "Саранск", lat: 54.1838, lng: 45.1749 },
      { name: "Владикавказ", lat: 43.0231, lng: 44.6820 },
      { name: "Грозный", lat: 43.3175, lng: 45.6986 },
      { name: "Нальчик", lat: 43.4981, lng: 43.6189 },
      { name: "Майкоп", lat: 44.6098, lng: 40.1006 },
      { name: "Орск", lat: 51.2045, lng: 58.6067 },
      { name: "Северодвинск", lat: 64.5639, lng: 39.8303 },
      { name: "Стародуб", lat: 52.5833, lng: 32.7667 },
      { name: "Энгельс", lat: 51.4833, lng: 46.1167 },
      { name: "Балаково", lat: 52.0286, lng: 47.7975 },
    ]
  },
];

export function SettingsPanel({ onClose, isAuthenticated }: SettingsPanelProps) {
  const router = useRouter();
  const { theme, setTheme, actualTheme } = useTheme();
  const { mapStyle, setMapStyle } = useMapSettings();
  const { t, language, setLanguage } = useI18n();
  const { colors, updateMarkerColor, resetToDefaults } = useMarkerColors();
  const {
    user,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
    lastCheck,
    monitoringInterval,
    setMonitoringInterval,
    stats,
    pushPermission,
    requestPushPermission,
    pushNotificationsEnabled,
    setPushNotificationsEnabled,
    filters,
    setFilters,
    timeSettings,
    setTimeSettings,
    detectionRadius,
    setDetectionRadius,
    isInQuietHours,
    isActiveDay
  } = useNotifications();

  // SSE статус для real-time обновлений
  const { isConnected, reconnect } = useSSE({});

  // Настройки уведомлений
  const [notifications, setNotifications] = useState({
    push: false,
    telegram: true,
    sound: true
  });

  // Выбранный город
  const [selectedCity, setSelectedCity] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('selectedCity');
      return saved || 'Москва';
    }
    return 'Москва';
  });

  // State for analytics view
  const [showAnalytics, setShowAnalytics] = useState(false);

  // State for city search
  const [citySearchQuery, setCitySearchQuery] = useState("");
  const [showCityAutocomplete, setShowCityAutocomplete] = useState(false);
  const [autocompletePosition, setAutocompletePosition] = useState({ top: 0, left: 0, width: 0 });
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Обновляем позицию автодополнения
  useEffect(() => {
    if (showCityAutocomplete && searchInputRef.current) {
      const updatePosition = () => {
        if (searchInputRef.current) {
          const rect = searchInputRef.current.getBoundingClientRect();
          setAutocompletePosition({
            top: rect.bottom + window.scrollY + 4,
            left: rect.left + window.scrollX,
            width: rect.width
          });
        }
      };

      updatePosition();
      window.addEventListener('scroll', updatePosition, true);
      window.addEventListener('resize', updatePosition);

      return () => {
        window.removeEventListener('scroll', updatePosition, true);
        window.removeEventListener('resize', updatePosition);
      };
    }
  }, [showCityAutocomplete]);

  // State for city stats panel
  const [showCityStats, setShowCityStats] = useState(false);

  // State for collapsible marker colors section
  const [isMarkerColorsExpanded, setIsMarkerColorsExpanded] = useState(false);

  // State for user profile (for authentication display)
  const [userProfile, setUserProfile] = useState<any>(null);

  // Check authentication status on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/telegram', {
          method: 'GET',
          credentials: 'include',
        });

        if (response.ok) {
          const data = await response.json();
          setUserProfile(data.user);
        }
      } catch (error) {
        console.error('Error checking auth:', error);
      }
    };

    checkAuth();
  }, []);

  // Все города для автодополнения
  const allCities = useMemo(() => {
    return [
      ...RUSSIAN_CITIES,
      ...CITIES_BY_REGION.flatMap(region => region.cities)
    ];
  }, []);

  // Фильтрация городов для автодополнения
  const cityAutocompleteResults = useMemo(() => {
    if (!citySearchQuery || citySearchQuery.length < 2) return [];
    const query = citySearchQuery.toLowerCase();
    return allCities
      .filter(city => city.name.toLowerCase().includes(query))
      .slice(0, 10);
  }, [citySearchQuery, allCities]);

  // Фильтрация городов по поисковому запросу
  const filteredMillionCities = useMemo(() => {
    if (!citySearchQuery) return RUSSIAN_CITIES;
    const query = citySearchQuery.toLowerCase();
    return RUSSIAN_CITIES.filter(city =>
      city.name.toLowerCase().includes(query)
    );
  }, [citySearchQuery]);

  const filteredRegions = useMemo(() => {
    if (!citySearchQuery) return CITIES_BY_REGION;
    const query = citySearchQuery.toLowerCase();

    return CITIES_BY_REGION.map(region => ({
      ...region,
      cities: region.cities.filter(city =>
        city.name.toLowerCase().includes(query)
      )
    })).filter(region => region.cities.length > 0);
  }, [citySearchQuery]);

  // Сохранение выбранного города
  const handleCityChange = async (city: string) => {
    setSelectedCity(city);
    localStorage.setItem('selectedCity', city);

    let cityData = RUSSIAN_CITIES.find(c => c.name === city);

    if (!cityData) {
      for (const region of CITIES_BY_REGION) {
        cityData = region.cities.find(c => c.name === city);
        if (cityData) break;
      }
    }

    if (cityData && typeof window !== 'undefined') {
      try {
        await fetch('/api/city-stats', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ city: cityData.name })
        });
      } catch (error) {
        console.error('Failed to update city stats:', error);
      }

      window.dispatchEvent(new CustomEvent('cityChanged', {
        detail: {
          lat: cityData.lat,
          lng: cityData.lng,
          city: cityData.name
        }
      }));
    }
  };

  useEffect(() => {
    const savedNotifications = localStorage.getItem('notifications');
    if (savedNotifications) {
      setNotifications(JSON.parse(savedNotifications));
    }
  }, []);

  const updateNotifications = (key: keyof typeof notifications, value: boolean) => {
    const newNotifications = { ...notifications, [key]: value };
    setNotifications(newNotifications);
    localStorage.setItem('notifications', JSON.stringify(newNotifications));
  };

  const formatInterval = (seconds: number) => {
    if (seconds < 60) return `${seconds} ${t('time.seconds')}`;
    return `${seconds / 60} ${t('time.minutes')}`;
  };

  const formatTime = (date: Date) => {
    const locale = language === 'en' ? 'en-US' : 'ru-RU';
    return date.toLocaleString(locale, {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTypeLabel = (type: 'appeared' | 'disappeared') => {
    return type === 'appeared' ? t('marker.appeared') : t('marker.disappeared');
  };

  const getTypeColor = (type: 'appeared' | 'disappeared') => {
    return type === 'appeared' ? 'text-green-600' : 'text-red-600';
  };

  const getPermissionLabel = (permission: NotificationPermission) => {
    switch (permission) {
      case 'granted': return t('notifications.push_granted');
      case 'denied': return t('notifications.push_denied');
      case 'default': return t('notifications.push_default');
      default: return t('notifications.push_default');
    }
  };

  const getPermissionColor = (permission: NotificationPermission) => {
    switch (permission) {
      case 'granted': return 'text-green-600 dark:text-green-400';
      case 'denied': return 'text-red-600 dark:text-red-400';
      case 'default': return 'text-orange-600 dark:text-orange-400';
      default: return 'text-gray-600 dark:text-gray-400';
    }
  };

  const getThemeDisplayName = (themeValue: string) => {
    switch(themeValue) {
      case 'light': return t('settings.theme.light');
      case 'dark': return t('settings.theme.dark');
      case 'auto': return t('settings.theme.system');
      default: return themeValue;
    }
  };

  const getLanguageDisplayName = (langValue: string) => {
    switch(langValue) {
      case 'ru': return t('settings.language.ru');
      case 'en': return t('settings.language.en');
      default: return langValue;
    }
  };

  const isPushSupported = typeof window !== 'undefined' && 'Notification' in window;

  const handleRequestPushPermission = async () => {
    const permission = await requestPushPermission();
    if (permission === 'granted') {
      setPushNotificationsEnabled(true);
    }
  };

  const themeOptions = [
    { value: 'light', label: t('settings.theme.light'), icon: Sun },
    { value: 'dark', label: t('settings.theme.dark'), icon: Moon },
    { value: 'auto', label: t('settings.theme.system'), icon: Monitor },
  ];

  const mapStyleOptions = [
    { value: 'standard', label: t('settings.map.standard'), icon: MapIcon, description: t('settings.map.standard.description') },
    { value: 'streets', label: t('settings.map.streets'), icon: Navigation, description: t('settings.map.streets.description') },
    { value: 'outdoors', label: t('settings.map.outdoors'), icon: Trees, description: t('settings.map.outdoors.description') },
    { value: 'satellite', label: t('settings.map.satellite'), icon: Satellite, description: t('settings.map.satellite.description') },
    { value: 'dark', label: t('settings.map.dark'), icon: Moon, description: t('settings.map.dark.description') },
  ];

  const languageOptions = [
    { value: 'ru', label: t('settings.language.ru'), flag: '🇷🇺' },
    { value: 'en', label: t('settings.language.en'), flag: '🇺🇸' },
  ];

  const getMarkerTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      'dps': t('filter.dps'),
      'accident': t('filter.accidents'),
      'other': t('filter.other'),
      'cameras': t('filter.cameras')
    };
    return labels[type] || type;
  };

  const getMarkerTypeIcon = (type: string) => {
    const icons: { [key: string]: string } = {
      'dps': '👮',
      'accident': '🚗',
      'other': '⚠️',
      'cameras': '📹'
    };
    return icons[type] || '📍';
  };

  const getDayLabel = (day: string) => {
    const labels: { [key: string]: string } = {
      'monday': t('time.monday_short'),
      'tuesday': t('time.tuesday_short'),
      'wednesday': t('time.wednesday_short'),
      'thursday': t('time.thursday_short'),
      'friday': t('time.friday_short'),
      'saturday': t('time.saturday_short'),
      'sunday': t('time.sunday_short')
    };
    return labels[day] || day;
  };

  const formatHour = (hour: string) => {
    return `${hour.padStart(2, '0')}:00`;
  };

  // Analytics chart component
  const renderHourlyChart = () => {
    const hours = Array.from({ length: 24 }, (_, i) => i.toString());
    const maxCount = Math.max(...hours.map(h => stats.hourlyStats[h] || 0));

    return (
      <div className="space-y-2">
        <div className="text-sm font-medium text-green-700 dark:text-green-300">
          {t('notifications.analytics.hourly')}
        </div>
        <div className="flex items-end gap-1 h-20">
          {hours.map(hour => {
            const count = stats.hourlyStats[hour] || 0;
            const height = maxCount > 0 ? (count / maxCount) * 100 : 0;

            return (
              <div key={hour} className="flex-1 flex flex-col items-center">
                <div
                  className="w-full bg-green-500 dark:bg-green-400 rounded-t transition-all duration-300"
                  style={{ height: `${height}%`, minHeight: count > 0 ? '2px' : '0px' }}
                  title={`${formatHour(hour)}: ${count} уведомлений`}
                />
                {parseInt(hour) % 4 === 0 && (
                  <div className="text-xs text-green-600 dark:text-green-400 mt-1">
                    {hour.padStart(2, '0')}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderDailyChart = () => {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const maxCount = Math.max(...days.map(d => stats.dailyStats[d] || 0));

    return (
      <div className="space-y-2">
        <div className="text-sm font-medium text-green-700 dark:text-green-300">
          {t('notifications.analytics.daily')}
        </div>
        <div className="flex items-end gap-2 h-16">
          {days.map(day => {
            const count = stats.dailyStats[day] || 0;
            const height = maxCount > 0 ? (count / maxCount) * 100 : 0;

            return (
              <div key={day} className="flex-1 flex flex-col items-center">
                <div
                  className="w-full bg-blue-500 dark:bg-blue-400 rounded-t transition-all duration-300"
                  style={{ height: `${height}%`, minHeight: count > 0 ? '2px' : '0px' }}
                  title={`${getDayLabel(day)}: ${t('notifications.stats.count', { count })}`}
                />
                <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                  {getDayLabel(day)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderTypeChart = () => {
    const types = Object.keys(stats.typeStats);
    const maxCount = Math.max(...types.map(t => stats.typeStats[t] || 0));

    if (types.length === 0) {
      return (
        <div className="text-sm text-green-600 dark:text-green-400 text-center py-4">
          {t('notifications.no_type_data')}
        </div>
      );
    }

    return (
      <div className="space-y-2">
        <div className="text-sm font-medium text-green-700 dark:text-green-300">
          {t('notifications.analytics.by_type')}
        </div>
        <div className="space-y-1">
          {types.map(type => {
            const count = stats.typeStats[type] || 0;
            const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;

            return (
              <div key={type} className="flex items-center gap-2">
                <div className="flex items-center gap-1 w-20">
                  <span className="text-sm">{getMarkerTypeIcon(type)}</span>
                  <span className="text-xs text-green-700 dark:text-green-300">
                    {getMarkerTypeLabel(type)}
                  </span>
                </div>
                <div className="flex-1 bg-green-100 dark:bg-green-900/30 rounded-full h-2">
                  <div
                    className="bg-green-500 dark:bg-green-400 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <div className="text-xs text-green-600 dark:text-green-400 w-8 text-right">
                  {count}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
      <div className="bg-card rounded-t-xl sm:rounded-xl w-full sm:max-w-md h-[90vh] sm:max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-border flex-shrink-0">
          <h2 className="text-lg font-semibold text-card-foreground">{t('settings.title')}</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="overflow-y-auto flex-1 p-4 space-y-6">
          {/* Основные настройки */}
          <div>
            <h3 className="text-sm font-medium mb-3 text-muted-foreground">{t('settings.general')}</h3>
            <div className="space-y-4">
              {/* Тема */}
              <Card className="relative overflow-hidden p-5 bg-gradient-to-br from-slate-50 via-blue-50/50 to-indigo-50 dark:from-slate-900 dark:via-blue-950/50 dark:to-indigo-950 border-slate-200/60 dark:border-slate-700/60 shadow-sm hover:shadow-md transition-shadow duration-300">
                {/* Декоративный элемент */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-400/10 to-indigo-400/10 dark:from-blue-400/5 dark:to-indigo-400/5 rounded-full blur-2xl" />

                <div className="relative space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/30">
                      <Palette className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-50">{t('settings.theme')}</span>
                    <Badge variant="secondary" className="ml-auto text-xs bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800">
                      {getThemeDisplayName(theme)}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {themeOptions.map((option) => {
                      const Icon = option.icon;
                      const isSelected = theme === option.value;

                      return (
                        <button
                          key={option.value}
                          onClick={() => setTheme(option.value as 'light' | 'dark' | 'auto')}
                          className={`
                            group relative flex flex-col items-center gap-2 p-3.5 rounded-xl transition-all duration-300
                            ${isSelected
                              ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/40 scale-105'
                              : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-md'
                            }
                          `}
                        >
                          <div className={`p-2 rounded-lg transition-all duration-300 ${
                            isSelected
                              ? 'bg-white/20 shadow-inner'
                              : 'bg-slate-100 dark:bg-slate-700 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/30'
                          }`}>
                            <Icon className={`w-5 h-5 transition-transform duration-300 ${
                              isSelected ? 'scale-110' : 'group-hover:scale-110'
                            }`} />
                          </div>
                          <span className={`text-xs font-medium transition-all ${
                            isSelected ? 'font-semibold' : ''
                          }`}>{option.label}</span>

                          {isSelected && (
                            <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center shadow-lg">
                              <CheckCircle className="w-3 h-3 text-white" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </Card>

              {/* Язык */}
              <Card className="relative overflow-hidden p-5 bg-gradient-to-br from-emerald-50 via-teal-50/50 to-cyan-50 dark:from-emerald-950 dark:via-teal-950/50 dark:to-cyan-950 border-emerald-200/60 dark:border-emerald-700/60 shadow-sm hover:shadow-md transition-shadow duration-300">
                {/* Декоративный элемент */}
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-emerald-400/10 to-teal-400/10 dark:from-emerald-400/5 dark:to-teal-400/5 rounded-full blur-2xl" />

                <div className="relative space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/30">
                      <Globe className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-50">{t('settings.language')}</span>
                    <Badge variant="secondary" className="ml-auto text-xs bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800">
                      {getLanguageDisplayName(language)}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {languageOptions.map((option) => {
                      const isSelected = language === option.value;

                      return (
                        <button
                          key={option.value}
                          onClick={() => setLanguage(option.value as Language)}
                          className={`
                            group relative flex items-center justify-center gap-2.5 p-4 rounded-xl transition-all duration-300
                            ${isSelected
                              ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/40 scale-105'
                              : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-md'
                            }
                          `}
                        >
                          <div className={`flex items-center justify-center w-10 h-10 rounded-lg transition-all duration-300 ${
                            isSelected
                              ? 'bg-white/20 shadow-inner scale-110'
                              : 'bg-slate-100 dark:bg-slate-700 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/30 group-hover:scale-110'
                          }`}>
                            <span className="text-2xl leading-none">{option.flag}</span>
                          </div>
                          <span className={`text-sm font-medium transition-all ${
                            isSelected ? 'font-semibold' : ''
                          }`}>{option.label}</span>

                          {isSelected && (
                            <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center shadow-lg">
                              <CheckCircle className="w-3 h-3 text-white" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </Card>

              {/* Город */}
              <Card className="relative overflow-hidden p-5 bg-gradient-to-br from-amber-50 via-orange-50/50 to-red-50 dark:from-amber-950 dark:via-orange-950/50 dark:to-red-950 border-amber-200/60 dark:border-amber-700/60 shadow-sm hover:shadow-md transition-shadow duration-300">
                {/* Декоративный элемент */}
                <div className="absolute top-0 left-0 w-32 h-32 bg-gradient-to-br from-amber-400/10 to-orange-400/10 dark:from-amber-400/5 dark:to-orange-400/5 rounded-full blur-2xl" />

                <div className="relative space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 shadow-lg shadow-amber-500/30">
                      <MapPin className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-50">{t('settings.city')}</span>
                    <Badge variant="secondary" className="ml-auto text-xs bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800">
                      {selectedCity}
                    </Badge>
                  </div>

                  <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground z-10" />
                  <Input
                    ref={searchInputRef}
                    type="text"
                    placeholder={t('settings.city.search')}
                    value={citySearchQuery}
                    onChange={(e) => {
                      setCitySearchQuery(e.target.value);
                      setShowCityAutocomplete(e.target.value.length >= 2);
                    }}
                    onFocus={() => {
                      if (citySearchQuery.length >= 2) {
                        setShowCityAutocomplete(true);
                      }
                    }}
                    onBlur={(e) => {
                      // Задержка для обработки клика по элементу
                      setTimeout(() => {
                        if (!e.currentTarget.contains(document.activeElement)) {
                          setShowCityAutocomplete(false);
                        }
                      }, 200);
                    }}
                    className="pl-9 bg-background text-foreground"
                  />

                  {showCityAutocomplete && cityAutocompleteResults.length > 0 && typeof window !== 'undefined' && createPortal(
                    <div
                      className="fixed z-[999] bg-card border border-border rounded-lg shadow-2xl max-h-[50vh] overflow-y-auto animate-in fade-in-0 slide-in-from-top-2 duration-200"
                      style={{
                        top: `${autocompletePosition.top}px`,
                        left: `${autocompletePosition.left}px`,
                        width: `${autocompletePosition.width}px`
                      }}
                    >
                      {cityAutocompleteResults.map((city) => (
                        <button
                          key={city.name}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleCityChange(city.name);
                            setCitySearchQuery(city.name);
                            setShowCityAutocomplete(false);
                          }}
                          className="w-full px-4 py-2 text-left hover:bg-accent transition-colors flex items-center gap-2 text-sm"
                        >
                          <MapPin className="w-4 h-4 text-muted-foreground" />
                          <span className="font-medium">{city.name}</span>
                        </button>
                      ))}
                    </div>,
                    document.body
                  )}

                  {showCityAutocomplete && citySearchQuery.length >= 2 && cityAutocompleteResults.length === 0 && typeof window !== 'undefined' && createPortal(
                    <div
                      className="fixed z-[999] bg-card border border-border rounded-lg shadow-2xl p-3 text-sm text-muted-foreground text-center animate-in fade-in-0 slide-in-from-top-2 duration-200"
                      style={{
                        top: `${autocompletePosition.top}px`,
                        left: `${autocompletePosition.left}px`,
                        width: `${autocompletePosition.width}px`
                      }}
                    >
                      {t('settings.city.not_found')}
                    </div>,
                    document.body
                  )}
                </div>

                <Select value={selectedCity} onValueChange={handleCityChange}>
                  <SelectTrigger className="w-full bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 rounded-xl">
                    <span className="block truncate">
                      {selectedCity}
                    </span>
                  </SelectTrigger>
                  <SelectContent className="max-h-[60vh] overflow-y-auto z-[100] rounded-xl border-slate-200 dark:border-slate-700 shadow-2xl">
                    {filteredMillionCities.length > 0 && (
                      <>
                        <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">
                          {t('settings.city.million_cities')}
                        </div>
                        {filteredMillionCities.map((city) => (
                          <SelectItem key={city.name} value={city.name}>
                            {city.name}
                          </SelectItem>
                        ))}
                      </>
                    )}

                    {filteredRegions.map((region) => (
                      <div key={region.region}>
                        <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground border-t mt-2 pt-2">
                          {region.region}
                        </div>
                        {region.cities.map((city) => (
                          <SelectItem key={city.name} value={city.name}>
                            {city.name}
                          </SelectItem>
                        ))}
                      </div>
                    ))}

                    {filteredMillionCities.length === 0 && filteredRegions.length === 0 && (
                      <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                        {t('settings.city.not_found')}
                      </div>
                    )}
                  </SelectContent>
                </Select>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowCityStats(true)}
                    className="w-full flex items-center gap-2 mt-2 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50"
                  >
                    <TrendingUp className="w-4 h-4" />
                    Популярность городов
                  </Button>
                </div>
              </Card>
            </div>
          </div>

          <Card className="relative overflow-hidden p-5 bg-gradient-to-br from-violet-50 via-purple-50/50 to-fuchsia-50 dark:from-violet-950 dark:via-purple-950/50 dark:to-fuchsia-950 border-violet-200/60 dark:border-violet-700/60 shadow-sm hover:shadow-md transition-shadow duration-300">
            {/* Декоративный элемент */}
            <div className="absolute bottom-0 right-0 w-32 h-32 bg-gradient-to-tl from-violet-400/10 to-purple-400/10 dark:from-violet-400/5 dark:to-purple-400/5 rounded-full blur-2xl" />

            <div className="relative space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/30">
                  <MapIcon className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-50">{t('settings.map.style')}</span>
                <Badge variant="secondary" className="ml-auto text-xs bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800">
                  {mapStyleOptions.find(s => s.value === mapStyle)?.label}
                </Badge>
              </div>

              <div className="space-y-2">
                {mapStyleOptions.map((style) => {
                  const Icon = style.icon;
                  const isSelected = mapStyle === style.value;

                  return (
                    <button
                      key={style.value}
                      onClick={() => setMapStyle(style.value as MapStyle)}
                      className={`group w-full p-3 rounded-xl transition-all duration-300 text-left ${
                        isSelected
                          ? 'bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-500/40'
                          : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-700 hover:border-violet-300 dark:hover:border-violet-700 hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg transition-all duration-300 ${
                          isSelected
                            ? 'bg-white/20 shadow-inner'
                            : 'bg-violet-100 dark:bg-violet-900/30 group-hover:bg-violet-200 dark:group-hover:bg-violet-800/30'
                        }`}>
                          <Icon className={`w-4 h-4 transition-transform duration-300 ${
                            isSelected
                              ? 'text-white'
                              : 'text-violet-600 dark:text-violet-400 group-hover:scale-110'
                          }`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className={`text-sm font-semibold ${
                            isSelected ? 'text-white' : 'text-slate-900 dark:text-slate-100'
                          }`}>
                            {style.label}
                          </div>
                          <div className={`text-xs ${
                            isSelected ? 'text-white/80' : 'text-slate-600 dark:text-slate-400'
                          }`}>
                            {style.description}
                          </div>
                        </div>
                        {isSelected && (
                          <div className="flex-shrink-0">
                            <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                              <CheckCircle className="w-4 h-4 text-white" />
                            </div>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          {isAuthenticated && (
            <Card className="p-0">
              <AchievementsPanel />
            </Card>
          )}

          <Card className="p-4 bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950/30 dark:to-pink-950/30 border-rose-200 dark:border-rose-800">
            <MarkerReliabilityFilter
              onFilterChange={(settings: MarkerFilterSettings) => {
                window.dispatchEvent(new CustomEvent('markerFilterChanged', { detail: settings }));
              }}
            />
          </Card>

          <Card className="p-4 bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-950/30 dark:to-purple-950/30 border-violet-200 dark:border-violet-800">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setIsMarkerColorsExpanded(!isMarkerColorsExpanded)}
                  className="flex items-center gap-2 text-lg font-semibold text-violet-950 dark:text-violet-50 hover:opacity-80 transition-opacity"
                >
                  <Palette size={20} className="text-violet-700" />
                  {t('colors.title')}
                  {isMarkerColorsExpanded ? (
                    <ChevronUp size={20} className="text-violet-700" />
                  ) : (
                    <ChevronDown size={20} className="text-violet-700" />
                  )}
                </button>
                {isMarkerColorsExpanded && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (confirm(t('colors.reset_confirmation'))) {
                        resetToDefaults();
                      }
                    }}
                    className="flex items-center gap-1 border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50"
                  >
                    <RotateCcw size={14} />
                    {t('colors.reset')}
                  </Button>
                )}
              </div>

              {isMarkerColorsExpanded && (
                <>
                  <p className="text-sm text-violet-800 dark:text-violet-200 font-medium">
                    {t('colors.description')}
                  </p>

                  <div className="space-y-4">
                    <div className="space-y-3">
                      <h4 className="text-sm font-semibold text-violet-950 dark:text-violet-50">{t('colors.dps')}</h4>
                      <div className="space-y-2 pl-2">
                        <ColorPicker
                          label={t('colors.post')}
                          currentColor={colors.dps.post}
                          onColorChange={(color) => updateMarkerColor('dps', 'post', color)}
                          icon="🏢"
                        />
                        <ColorPicker
                          label={t('colors.patrol')}
                          currentColor={colors.dps.patrol}
                          onColorChange={(color) => updateMarkerColor('dps', 'patrol', color)}
                          icon="👮"
                        />
                        <ColorPicker
                          label={t('colors.camera')}
                          currentColor={colors.dps.camera}
                          onColorChange={(color) => updateMarkerColor('dps', 'camera', color)}
                          icon="📹"
                        />
                        <ColorPicker
                          label={t('colors.radar')}
                          currentColor={colors.dps.radar}
                          onColorChange={(color) => updateMarkerColor('dps', 'radar', color)}
                          icon="📡"
                        />
                        <ColorPicker
                          label={t('colors.checkpoint')}
                          currentColor={colors.dps.checkpoint}
                          onColorChange={(color) => updateMarkerColor('dps', 'checkpoint', color)}
                          icon="🚧"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-violet-950 dark:text-violet-50">{t('colors.accident')}</h4>
                      <div className="pl-2">
                        <ColorPicker
                          label={t('marker.accident')}
                          currentColor={colors.accident}
                          onColorChange={(color) => updateMarkerColor('accident', undefined, color)}
                          icon="🚗"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-violet-950 dark:text-violet-50">🍺 Пиво 24/7</h4>
                      <div className="pl-2">
                        <ColorPicker
                          label={t('marker.beer_store')}
                          currentColor={colors.beer_store}
                          onColorChange={(color) => updateMarkerColor('beer_store', undefined, color)}
                          icon="🍺"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-violet-950 dark:text-violet-50">{t('colors.other')}</h4>
                      <div className="pl-2">
                        <ColorPicker
                          label={t('marker.other')}
                          currentColor={colors.other}
                          onColorChange={(color) => updateMarkerColor('other', undefined, color)}
                          icon="⚠️"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </Card>

          <Card className="p-4">
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-foreground flex items-center gap-2">
                <Bell size={20} />
                {t('notifications.title')}
              </h3>

              {(user || (pushNotificationsEnabled && pushPermission === 'granted')) && (
                <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="font-medium text-blue-900 dark:text-blue-100">
                        {t('notifications.monitoring')}
                      </div>
                      <Badge variant={isMonitoring ? "default" : "secondary"}>
                        {isMonitoring ? (
                          <><CheckCircle className="w-3 h-3 mr-1" />{t('notifications.monitoring.active')}</>
                        ) : (
                          <><XCircle className="w-3 h-3 mr-1" />{t('notifications.monitoring.inactive')}</>
                        )}
                      </Badge>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={isMonitoring ? stopMonitoring : startMonitoring}
                    >
                      {isMonitoring ? t('notifications.monitoring.stop') : t('notifications.monitoring.start')}
                    </Button>
                  </div>

                  {user && (
                    <div className="text-sm text-blue-700 dark:text-blue-300">
                      {t('notifications.telegram')}: {user.firstName} ({user.userId})
                    </div>
                  )}

                  {pushNotificationsEnabled && pushPermission === 'granted' && (
                    <div className="text-sm text-blue-700 dark:text-blue-300">
                      {t('notifications.push')}: {t('common.enabled')}
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Timer className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                        {t('notifications.interval')}:
                      </span>
                    </div>
                    <Select
                      value={monitoringInterval.toString()}
                      onValueChange={(value) => setMonitoringInterval(parseInt(value))}
                    >
                      <SelectTrigger className="w-full bg-white dark:bg-blue-950/50 border-blue-200 dark:border-blue-700">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MONITORING_INTERVALS.map((interval) => (
                          <SelectItem key={interval} value={interval.toString()}>
                            {formatInterval(interval)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                        {t('notifications.detection_radius')}:
                      </span>
                    </div>
                    <Select
                      value={detectionRadius.toString()}
                      onValueChange={(value) => setDetectionRadius(parseInt(value))}
                    >
                      <SelectTrigger className="w-full bg-white dark:bg-blue-950/50 border-blue-200 dark:border-blue-700">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="100">{t('distance.radius.100')}</SelectItem>
                        <SelectItem value="200">{t('distance.radius.200')}</SelectItem>
                        <SelectItem value="300">{t('distance.radius.300')}</SelectItem>
                        <SelectItem value="500">{t('distance.radius.500')}</SelectItem>
                        <SelectItem value="700">{t('distance.radius.700')}</SelectItem>
                        <SelectItem value="1000">{t('distance.radius.1000')}</SelectItem>
                        <SelectItem value="1500">{t('distance.radius.1500')}</SelectItem>
                        <SelectItem value="2000">{t('distance.radius.2000')}</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-blue-600 dark:text-blue-400">
                      {t('notifications.radius_description')}
                    </p>
                  </div>

                  {lastCheck && (
                    <div className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400">
                      <Clock className="w-3 h-3" />
                      Последняя проверка: {lastCheck.toLocaleTimeString('ru-RU')}
                    </div>
                  )}
                </div>
              )}

              <div className={`p-3 border rounded-lg space-y-2 ${
                isConnected
                  ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800'
                  : 'bg-gray-50 dark:bg-gray-950/30 border-gray-200 dark:border-gray-800'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {isConnected ? (
                      <Wifi className="w-4 h-4 text-green-600 dark:text-green-400" />
                    ) : (
                      <WifiOff className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                    )}
                    <span className="font-medium text-foreground">
                      {t('realtime.connection')}
                    </span>
                  </div>
                  <Badge variant={isConnected ? "default" : "secondary"} className={
                    isConnected
                      ? 'bg-green-600 dark:bg-green-700 text-white'
                      : 'bg-gray-400 dark:bg-gray-700 text-white'
                  }>
                    {isConnected ? (
                      <><CheckCircle className="w-3 h-3 mr-1" />{t('websocket.online')}</>
                    ) : (
                      <><XCircle className="w-3 h-3 mr-1" />{t('websocket.offline')}</>
                    )}
                  </Badge>
                </div>

                {!isConnected && (
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    {t('websocket.connection_error')}. {t('notifications.works_without_telegram')}
                  </div>
                )}

                {isConnected && (
                  <div className="flex items-center gap-2 text-xs text-green-600 dark:text-green-400">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                    <span>{t('realtime.auto_update')}</span>
                  </div>
                )}
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg space-y-3">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span className="font-medium text-amber-900 dark:text-amber-100">
                    {t('notifications.filters.by_type')}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">👮</span>
                      <span className="text-sm text-amber-700 dark:text-amber-300">{t('filter.dps')}</span>
                    </div>
                    <Switch
                      checked={filters.dps}
                      onCheckedChange={(checked) => setFilters({ ...filters, dps: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">🚗</span>
                      <span className="text-sm text-amber-700 dark:text-amber-300">{t('filter.accidents')}</span>
                    </div>
                    <Switch
                      checked={filters.accident}
                      onCheckedChange={(checked) => setFilters({ ...filters, accident: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">📹</span>
                      <span className="text-sm text-amber-700 dark:text-amber-300">{t('filter.cameras')}</span>
                    </div>
                    <Switch
                      checked={filters.cameras}
                      onCheckedChange={(checked) => setFilters({ ...filters, cameras: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">⚠️</span>
                      <span className="text-sm text-amber-700 dark:text-amber-300">{t('filter.other')}</span>
                    </div>
                    <Switch
                      checked={filters.other}
                      onCheckedChange={(checked) => setFilters({ ...filters, other: checked })}
                    />
                  </div>
                </div>

                <div className="text-xs text-amber-600 dark:text-amber-400">
                  💡 {t('notifications.filters_description')}
                </div>
              </div>

              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span className="font-medium text-indigo-900 dark:text-indigo-100">
                      {t('notifications.time_schedule')}
                    </span>
                  </div>
                  <Switch
                    checked={timeSettings.enabled}
                    onCheckedChange={(checked) => setTimeSettings({ ...timeSettings, enabled: checked })}
                  />
                </div>

                {timeSettings.enabled && (
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <div className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
                        {t('notifications.quiet_hours_description')}
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1">
                          <label className="text-xs text-indigo-600 dark:text-indigo-400">{t('common.from')}</label>
                          <input
                            type="time"
                            value={timeSettings.quietHours.start}
                            onChange={(e) => setTimeSettings({
                              ...timeSettings,
                              quietHours: { ...timeSettings.quietHours, start: e.target.value }
                            })}
                            className="w-full mt-1 px-2 py-1 bg-white dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-700 rounded text-sm"
                          />
                        </div>
                        <div className="flex-1">
                          <label className="text-xs text-indigo-600 dark:text-indigo-400">{t('common.to')}</label>
                          <input
                            type="time"
                            value={timeSettings.quietHours.end}
                            onChange={(e) => setTimeSettings({
                              ...timeSettings,
                              quietHours: { ...timeSettings.quietHours, end: e.target.value }
                            })}
                            className="w-full mt-1 px-2 py-1 bg-white dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-700 rounded text-sm"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
                        {t('notifications.active_days_description')}
                      </div>
                      <div className="grid grid-cols-7 gap-1">
                        {Object.entries(timeSettings.activeDays).map(([day, enabled]) => (
                          <button
                            key={day}
                            onClick={() => setTimeSettings({
                              ...timeSettings,
                              activeDays: { ...timeSettings.activeDays, [day]: !enabled }
                            })}
                            className={`p-2 rounded text-xs font-medium transition-colors ${
                              enabled
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300'
                            }`}
                          >
                            {getDayLabel(day)}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <div className={`px-2 py-1 rounded ${
                        isActiveDay() ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {t('monitoring.today')}: {isActiveDay() ? t('monitoring.active') : t('monitoring.inactive')}
                      </div>
                      <div className={`px-2 py-1 rounded ${
                        isInQuietHours() ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                      }`}>
                        {t('monitoring.now')}: {isInQuietHours() ? t('monitoring.quiet_time') : t('monitoring.active_time')}
                      </div>
                    </div>
                  </div>
                )}

                <div className="text-xs text-indigo-600 dark:text-indigo-400">
                  💡 {t('notifications.time_description')}
                </div>
              </div>

              <div className="p-3 bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 rounded-lg space-y-3">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span className="font-medium text-purple-900 dark:text-purple-100">
                    {t('notifications.push')}
                  </span>
                </div>

                {!isPushSupported ? (
                  <div className="flex items-center gap-2 text-sm text-red-700 dark:text-red-300">
                    <XCircle className="w-4 h-4" />
                    {t('notifications.browser_not_supported')}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-purple-700 dark:text-purple-300">
                          {t('notifications.push_status')}:
                        </span>
                        <span className={`text-sm font-medium ${getPermissionColor(pushPermission)}`}>
                          {getPermissionLabel(pushPermission)}
                        </span>
                      </div>

                      {pushPermission === 'default' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleRequestPushPermission}
                          className="text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700"
                        >
                          {t('common.allow')}
                        </Button>
                      )}
                    </div>

                    {pushPermission === 'granted' && (
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-medium text-purple-900 dark:text-purple-100">
                            {t('notifications.enable_notifications')}
                          </div>
                          <div className="text-xs text-purple-700 dark:text-purple-300">
                            {t('notifications.works_without_telegram')}
                          </div>
                        </div>
                        <Switch
                          checked={pushNotificationsEnabled}
                          onCheckedChange={setPushNotificationsEnabled}
                        />
                      </div>
                    )}

                    {pushPermission === 'denied' && (
                      <div className="p-2 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded text-xs text-red-700 dark:text-red-300">
                        💡 {t('notifications.enable_in_browser')}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {stats.totalSent > 0 && (
                <div className="p-3 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-green-600 dark:text-green-400" />
                      <span className="font-medium text-green-900 dark:text-green-100">
                        {t('notifications.stats.title')}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowAnalytics(!showAnalytics)}
                      className="text-green-700 dark:text-green-300 border-green-300 dark:border-green-700"
                    >
                      {showAnalytics ? <EyeOff className="w-3 h-3 mr-1" /> : <Eye className="w-3 h-3 mr-1" />}
                      {showAnalytics ? t('common.hide') : t('notifications.analytics.charts')}
                    </Button>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="space-y-1">
                      <div className="text-lg font-bold text-green-700 dark:text-green-300">
                        {stats.totalSent}
                      </div>
                      <div className="text-xs text-green-600 dark:text-green-400">
                        {t('common.total')}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-lg font-bold text-green-700 dark:text-green-300">
                        {stats.notificationsToday}
                      </div>
                      <div className="text-xs text-green-600 dark:text-green-400">
                        {t('common.today')}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-lg font-bold text-green-700 dark:text-green-300">
                        {stats.notificationsThisWeek}
                      </div>
                      <div className="text-xs text-green-600 dark:text-green-400">
                        {t('common.week')}
                      </div>
                    </div>
                  </div>

                  {stats.lastNotification && (
                    <div className="text-xs text-green-600 dark:text-green-400 text-center">
                      {t('notifications.stats.last')}: {formatTime(stats.lastNotification)}
                    </div>
                  )}

                  {showAnalytics && (
                    <div className="space-y-4 pt-2 border-t border-green-200 dark:border-green-800">
                      {renderHourlyChart()}
                      {renderDailyChart()}
                      {renderTypeChart()}
                    </div>
                  )}

                  {stats.recentNotifications.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1 text-sm font-medium text-green-700 dark:text-green-300">
                        <Activity className="w-3 h-3" />
                        {t('notifications.stats.recent_list')}:
                      </div>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {stats.recentNotifications.slice(0, 5).map((notification) => (
                          <div key={notification.id} className="text-xs bg-white/50 dark:bg-green-950/50 p-2 rounded border border-green-200 dark:border-green-700">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1">
                                <span className="text-sm">{getMarkerTypeIcon(notification.markerType)}</span>
                                <span className={`font-medium ${getTypeColor(notification.type)}`}>
                                  {getTypeLabel(notification.type)}
                                </span>
                                <span className="text-green-700 dark:text-green-300">
                                  {getMarkerTypeLabel(notification.markerType)}
                                </span>
                              </div>
                              <span className="text-green-600 dark:text-green-400">
                                {formatTime(notification.timestamp)}
                              </span>
                            </div>
                            <div className="text-green-600 dark:text-green-400 truncate">
                              {notification.location} • {notification.routeName}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-foreground">{t('notifications.telegram')} {t('notifications.title').toLowerCase()}</div>
                    <div className="text-sm text-muted-foreground">
                      {user ? t('notifications.telegram_description') : t('notifications.telegram_required')}
                    </div>
                  </div>
                  <Switch
                    checked={notifications.telegram && !!user}
                    onCheckedChange={(checked) => updateNotifications('telegram', checked)}
                    disabled={!user}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-foreground">{t('notifications.sound')} {t('notifications.title').toLowerCase()}</div>
                    <div className="text-sm text-muted-foreground">{t('notifications.sound_description')}</div>
                  </div>
                  <Switch
                    checked={notifications.sound}
                    onCheckedChange={(checked) => updateNotifications('sound', checked)}
                  />
                </div>
              </div>

              {!user && !pushNotificationsEnabled && (
                <div className="p-3 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-lg">
                  <div className="text-sm text-orange-800 dark:text-orange-200">
                    💡 {t('notifications.auth_required')}
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* User Profile Section - show correct auth state */}
          <Card className="p-4 space-y-3 bg-card">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h3 className="font-medium text-card-foreground">{t('settings.profile')}</h3>
            </div>
            {isAuthenticated && userProfile ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{t('settings.profile')}</span>
                  <span className="text-sm font-medium text-card-foreground">
                    {userProfile.firstName || userProfile.username || 'User'}
                  </span>
                </div>
                {userProfile.telegramId && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Telegram ID</span>
                    <span className="text-sm font-medium text-card-foreground">
                      {userProfile.telegramId}
                    </span>
                  </div>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-2"
                  onClick={() => router.push('/profile')}
                >
                  {t('settings.viewProfile')}
                </Button>
              </div>
            ) : (
              <Button
                variant="default"
                size="sm"
                className="w-full"
                onClick={() => {
                  // Dispatch event to open auth modal
                  window.dispatchEvent(new CustomEvent('openAuthModal'));
                  onClose(); // Close settings panel
                }}
              >
                <LogIn className="w-4 h-4 mr-2" />
                {t('auth.login')}
              </Button>
            )}
          </Card>

          <Card className="p-4">
            <div className="space-y-3">
              <h3 className="text-lg font-medium text-foreground flex items-center gap-2">
                <Info size={20} />
                {t('settings.about')}
              </h3>
              <div className="space-y-2 text-sm text-muted-foreground">
                <div className="flex items-center justify-between">
                  <span>{t('common.version')}</span>
                  <span>{t('app.version')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>{t('profile.telegram_bot')}</span>
                  <span>{t('app.telegram_bot')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>{t('app.map_source')}</span>
                  <span>OpenStreetMap</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>{t('notifications.push')}</span>
                  <span>{isPushSupported ? t('app.push_supported') : t('app.push_not_supported')}</span>
                </div>
              </div>
            </div>
          </Card>

          <div className="space-y-3">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
            >
              {t('settings.clear_data')}
            </Button>
          </div>
        </div>
      </div>

      {showCityStats && (
        <CityStatsPanel onClose={() => setShowCityStats(false)} />
      )}
    </div>
  );
}
