"use client";

import { useState, useMemo } from "react";
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { MapPin, Navigation, Loader2, Search, Crosshair } from "lucide-react";
import { UserLocation } from '../app/page';

interface LocationSelectorProps {
  initialLocation: UserLocation | null;
  onLocationSave: (location: UserLocation) => void;
  onClose: () => void;
}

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

const CITIES_BY_REGION = [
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

// Функция для вычисления расстояния между двумя точками (формула Haversine)
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Радиус Земли в км
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Функция для поиска ближайшего города
function findNearestCity(lat: number, lng: number): { name: string; lat: number; lng: number; distance: number } | null {
  const allCities = [
    ...RUSSIAN_CITIES,
    ...CITIES_BY_REGION.flatMap(region => region.cities)
  ];

  let nearest = null;
  let minDistance = Infinity;

  for (const city of allCities) {
    const distance = calculateDistance(lat, lng, city.lat, city.lng);
    if (distance < minDistance) {
      minDistance = distance;
      nearest = { ...city, distance };
    }
  }

  return nearest;
}

export function LocationSelector({
  initialLocation,
  onLocationSave,
  onClose
}: LocationSelectorProps) {
  const [selectedCity, setSelectedCity] = useState<string>("");
  const [customLat, setCustomLat] = useState(initialLocation?.lat?.toString() || "");
  const [customLng, setCustomLng] = useState(initialLocation?.lng?.toString() || "");
  const [useCustom, setUseCustom] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [nearestCity, setNearestCity] = useState<string>("");
  const [showAutocomplete, setShowAutocomplete] = useState(false);

  // Все города для автодополнения
  const allCities = useMemo(() => {
    return [
      ...RUSSIAN_CITIES,
      ...CITIES_BY_REGION.flatMap(region => region.cities)
    ];
  }, []);

  // Фильтрация городов для автодополнения
  const autocompleteResults = useMemo(() => {
    if (!searchQuery || searchQuery.length < 2) return [];
    const query = searchQuery.toLowerCase();
    return allCities
      .filter(city => city.name.toLowerCase().includes(query))
      .slice(0, 10); // Показываем только топ-10 результатов
  }, [searchQuery, allCities]);

  // Фильтрация городов по поисковому запросу
  const filteredMillionCities = useMemo(() => {
    if (!searchQuery) return RUSSIAN_CITIES;
    const query = searchQuery.toLowerCase();
    return RUSSIAN_CITIES.filter(city =>
      city.name.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const filteredRegions = useMemo(() => {
    if (!searchQuery) return CITIES_BY_REGION;
    const query = searchQuery.toLowerCase();

    return CITIES_BY_REGION.map(region => ({
      ...region,
      cities: region.cities.filter(city =>
        city.name.toLowerCase().includes(query)
      )
    })).filter(region => region.cities.length > 0);
  }, [searchQuery]);

  const handleSave = async () => {
    if (useCustom) {
      const lat = parseFloat(customLat);
      const lng = parseFloat(customLng);
      if (!isNaN(lat) && !isNaN(lng)) {
        onLocationSave({ lat, lng });
      }
    } else if (selectedCity) {
      // Поиск города в списке миллионников
      let city = RUSSIAN_CITIES.find(c => c.name === selectedCity);

      // Если не найден, ищем в региональных списках
      if (!city) {
        for (const region of CITIES_BY_REGION) {
          city = region.cities.find(c => c.name === selectedCity);
          if (city) break;
        }
      }

      if (city) {
        // Отправляем статистику выбора города
        try {
          await fetch('/api/city-stats', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ city: city.name })
          });
        } catch (error) {
          console.error('Failed to update city stats:', error);
        }

        onLocationSave({
          lat: city.lat,
          lng: city.lng,
          city: city.name
        });
      }
    }
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Ваш браузер не поддерживает геолокацию");
      return;
    }

    setGettingLocation(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGettingLocation(false);
        onLocationSave({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        setGettingLocation(false);
        console.error("Ошибка получения геолокации:", error);
        let errorMessage = "Не удалось получить местоположение";

        switch(error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "Доступ к геолокации запрещен. Разрешите доступ в настройках браузера.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "Информация о местоположении недоступна.";
            break;
          case error.TIMEOUT:
            errorMessage = "Превышено время ожидания запроса геолокации.";
            break;
        }

        alert(errorMessage);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  const findAndSelectNearestCity = () => {
    if (!navigator.geolocation) {
      alert("Ваш браузер не поддерживает геолокацию");
      return;
    }

    setGettingLocation(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGettingLocation(false);
        const nearest = findNearestCity(position.coords.latitude, position.coords.longitude);

        if (nearest) {
          setSelectedCity(nearest.name);
          setNearestCity(`${nearest.name} (~${Math.round(nearest.distance)} км)`);

          // Автоматически сохраняем ближайший город
          setTimeout(() => {
            setNearestCity("");
          }, 3000);
        }
      },
      (error) => {
        setGettingLocation(false);
        console.error("Ошибка получения геолокации:", error);
        alert("Не удалось определить ближайший город");
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Выберите ваш город
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={useCurrentLocation}
              variant="outline"
              className="flex items-center gap-2"
              disabled={gettingLocation}
            >
              {gettingLocation ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Получение...
                </>
              ) : (
                <>
                  <Navigation className="w-4 h-4" />
                  Моё местоположение
                </>
              )}
            </Button>

            <Button
              onClick={findAndSelectNearestCity}
              variant="outline"
              className="flex items-center gap-2"
              disabled={gettingLocation}
            >
              {gettingLocation ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Поиск...
                </>
              ) : (
                <>
                  <Crosshair className="w-4 h-4" />
                  Ближайший город
                </>
              )}
            </Button>
          </div>

          {nearestCity && (
            <div className="p-2 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg text-sm text-green-700 dark:text-green-300">
              ✓ Найден: {nearestCity}
            </div>
          )}

          {!useCustom ? (
            <>
              {/* Поиск по городам с автодополнением */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground z-10" />
                <Input
                  type="text"
                  placeholder="Поиск города..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowAutocomplete(e.target.value.length >= 2);
                  }}
                  onFocus={() => {
                    if (searchQuery.length >= 2) {
                      setShowAutocomplete(true);
                    }
                  }}
                  className="pl-9"
                />

                {/* Выпадающий список автодополнения */}
                {showAutocomplete && autocompleteResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
                    {autocompleteResults.map((city) => (
                      <button
                        key={city.name}
                        onClick={() => {
                          setSelectedCity(city.name);
                          setSearchQuery(city.name);
                          setShowAutocomplete(false);
                        }}
                        className="w-full px-4 py-2 text-left hover:bg-accent transition-colors flex items-center gap-2 text-sm"
                      >
                        <MapPin className="w-4 h-4 text-muted-foreground" />
                        <span className="font-medium">{city.name}</span>
                      </button>
                    ))}
                  </div>
                )}

                {showAutocomplete && searchQuery.length >= 2 && autocompleteResults.length === 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-lg z-50 p-3 text-sm text-muted-foreground text-center">
                    Город не найден
                  </div>
                )}
              </div>

              <Select value={selectedCity} onValueChange={setSelectedCity}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите город" />
                </SelectTrigger>
                <SelectContent className="max-h-[400px] overflow-y-auto">
                  {filteredMillionCities.length > 0 && (
                    <>
                      <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">
                        Города-миллионники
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
                      Город не найден
                    </div>
                  )}
                </SelectContent>
              </Select>

              <Button
                onClick={() => setUseCustom(true)}
                variant="ghost"
                className="w-full text-sm"
              >
                Ввести координаты вручную
              </Button>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-sm font-medium">Широта</label>
                  <Input
                    type="number"
                    step="any"
                    value={customLat}
                    onChange={(e) => setCustomLat(e.target.value)}
                    placeholder="55.1644"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Долгота</label>
                  <Input
                    type="number"
                    step="any"
                    value={customLng}
                    onChange={(e) => setCustomLng(e.target.value)}
                    placeholder="61.4368"
                  />
                </div>
              </div>

              <Button
                onClick={() => setUseCustom(false)}
                variant="ghost"
                className="w-full text-sm"
              >
                Выбрать из списка городов
              </Button>
            </>
          )}

          <div className="flex gap-2">
            <Button onClick={onClose} variant="outline" className="flex-1">
              Отмена
            </Button>
            <Button
              onClick={handleSave}
              className="flex-1"
              disabled={!selectedCity && (!customLat || !customLng)}
            >
              Сохранить
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
