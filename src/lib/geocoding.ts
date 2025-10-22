// Reverse Geocoding для получения адресов из координат

interface NominatimResponse {
  display_name: string;
  address?: {
    road?: string;
    pedestrian?: string;
    footway?: string;
    street?: string;
    house_number?: string;
    building?: string;
    suburb?: string;
    district?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
}

interface AddressDescription {
  full: string;          // Полный адрес
  short: string;         // Краткий адрес
  location: string;      // Описание местоположения для уведомлений
  streets: string[];     // Список улиц
}

/**
 * Получить адрес по координатам используя Nominatim API
 */
export async function reverseGeocode(lat: number, lng: number, language: 'ru' | 'en' = 'ru'): Promise<AddressDescription | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=${language}`;

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'DPS-Tracker/1.0'
      }
    });

    if (!response.ok) {
      console.error('Nominatim API error:', response.status);
      return null;
    }

    const data: NominatimResponse = await response.json();

    return formatAddress(data, language);
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return null;
  }
}

/**
 * Форматировать адрес из ответа Nominatim
 */
function formatAddress(data: NominatimResponse, language: 'ru' | 'en'): AddressDescription {
  const addr = data.address || {};

  // Получаем название улицы
  const mainStreet = addr.road || addr.pedestrian || addr.footway || addr.street || '';

  // Получаем район/город
  const area = addr.suburb || addr.district || '';
  const city = addr.city || addr.town || addr.village || '';

  // Список улиц для пересечений
  const streets: string[] = [];
  if (mainStreet) streets.push(mainStreet);

  // Краткий адрес (улица или район)
  let short = mainStreet || area || city;

  // Полный адрес
  const full = data.display_name;

  // Описание местоположения для уведомлений
  let location = '';

  if (language === 'ru') {
    if (mainStreet) {
      // Проверяем наличие номера дома
      if (addr.house_number) {
        location = `${mainStreet}, ${addr.house_number}`;
      } else if (area) {
        location = `на ${mainStreet}, район ${area}`;
      } else {
        location = `на ${mainStreet}`;
      }
    } else if (area) {
      location = `в районе ${area}`;
    } else if (city) {
      location = `в ${city}`;
    } else {
      location = 'неизвестное местоположение';
    }
  } else {
    if (mainStreet) {
      if (addr.house_number) {
        location = `${addr.house_number} ${mainStreet}`;
      } else if (area) {
        location = `on ${mainStreet}, ${area} area`;
      } else {
        location = `on ${mainStreet}`;
      }
    } else if (area) {
      location = `in ${area} area`;
    } else if (city) {
      location = `in ${city}`;
    } else {
      location = 'unknown location';
    }
  }

  return {
    full,
    short,
    location,
    streets
  };
}

/**
 * Получить адрес для пересечения улиц
 */
export async function getIntersectionAddress(
  lat: number,
  lng: number,
  language: 'ru' | 'en' = 'ru'
): Promise<string> {
  try {
    // Получаем адрес основной точки
    const mainAddr = await reverseGeocode(lat, lng, language);
    if (!mainAddr) return getDefaultLocation(language);

    // Проверяем близлежащие точки для поиска пересечений
    const offsets = [
      { lat: 0.0002, lng: 0 },      // ~20м на север
      { lat: -0.0002, lng: 0 },     // ~20м на юг
      { lat: 0, lng: 0.0002 },      // ~20м на восток
      { lat: 0, lng: -0.0002 },     // ~20м на запад
    ];

    const nearbyStreets = new Set<string>();
    if (mainAddr.streets[0]) {
      nearbyStreets.add(mainAddr.streets[0]);
    }

    // Получаем адреса близлежащих точек
    for (const offset of offsets) {
      const nearAddr = await reverseGeocode(lat + offset.lat, lng + offset.lng, language);
      if (nearAddr && nearAddr.streets[0]) {
        nearbyStreets.add(nearAddr.streets[0]);
      }
    }

    const streetsArray = Array.from(nearbyStreets);

    // Форматируем в зависимости от количества найденных улиц
    if (streetsArray.length >= 2) {
      // Пересечение улиц
      if (language === 'ru') {
        return `на перекрёстке ${streetsArray[0]} и ${streetsArray[1]}`;
      } else {
        return `at the intersection of ${streetsArray[0]} and ${streetsArray[1]}`;
      }
    } else if (streetsArray.length === 1) {
      // Одна улица
      if (language === 'ru') {
        return `на ${streetsArray[0]}`;
      } else {
        return `on ${streetsArray[0]}`;
      }
    } else {
      // Используем описание местоположения
      return mainAddr.location;
    }
  } catch (error) {
    console.error('Error getting intersection address:', error);
    return getDefaultLocation(language);
  }
}

/**
 * Получить местоположение по умолчанию
 */
function getDefaultLocation(language: 'ru' | 'en'): string {
  return language === 'ru' ? 'неизвестное местоположение' : 'unknown location';
}

/**
 * Форматировать уведомление о метке с адресом
 */
export async function formatMarkerNotification(
  marker: {
    lat: number;
    lng: number;
    type: string;
    subtype?: string;
    description?: string;
  },
  routeName: string,
  language: 'ru' | 'en' = 'ru'
): Promise<string> {
  // Получаем адрес
  const address = await getIntersectionAddress(marker.lat, marker.lng, language);

  // Получаем тип маркера
  const markerType = getMarkerTypeLabel(marker.type, marker.subtype, language);

  // Ссылка на карту
  const mapUrl = `https://dpstracker.ru?lat=${marker.lat}&lng=${marker.lng}&zoom=16`;

  if (language === 'ru') {
    let message = `🚨 *Новое событие на маршруте "${routeName}"*\n\n`;
    message += `📍 *Тип:* ${markerType}\n`;
    message += `📍 *Местоположение:* ${address}\n`;
    if (marker.description) {
      message += `💬 *Описание:* ${marker.description}\n`;
    }
    message += `\n🗺️ [Смотреть на карте](${mapUrl})`;
    return message;
  } else {
    let message = `🚨 *New event on route "${routeName}"*\n\n`;
    message += `📍 *Type:* ${markerType}\n`;
    message += `📍 *Location:* ${address}\n`;
    if (marker.description) {
      message += `💬 *Description:* ${marker.description}\n`;
    }
    message += `\n🗺️ [View on map](${mapUrl})`;
    return message;
  }
}

/**
 * Получить название типа маркера
 */
function getMarkerTypeLabel(type: string, subtype: string | undefined, language: 'ru' | 'en'): string {
  const labels = {
    ru: {
      dps: {
        post: 'Стационарный пост ДПС',
        patrol: 'Патруль ДПС',
        camera: 'Камера видеофиксации',
        radar: 'Радар контроля скорости',
        checkpoint: 'Блокпост',
        default: 'ДПС'
      },
      accident: 'ДТП/Авария',
      sos: 'SOS - Требуется помощь',
      beer_store: '🍺 Магазин пива 24/7',
      other: 'Другое событие'
    },
    en: {
      dps: {
        post: 'Stationary police post',
        patrol: 'Police patrol',
        camera: 'Speed camera',
        radar: 'Speed radar',
        checkpoint: 'Checkpoint',
        default: 'Police'
      },
      accident: 'Accident',
      sos: 'SOS - Help needed',
      beer_store: '🍺 Beer Store 24/7',
      other: 'Other event'
    }
  };

  const lang = labels[language] || labels.ru;

  if (type === 'dps' && subtype) {
    return lang.dps[subtype as keyof typeof lang.dps] || lang.dps.default;
  }

  // Проверяем каждый тип отдельно
  if (type === 'accident') return lang.accident;
  if (type === 'sos') return lang.sos;
  if (type === 'beer_store') return lang.beer_store;
  if (type === 'other') return lang.other;

  return type;
}
