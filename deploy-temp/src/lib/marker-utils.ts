/**
 * Calculate opacity gradient parameters based on marker age, confirmations and cancellations
 */
export interface OpacityGradientParams {
  topOpacity: number;    // Opacity at the top (0-1)
  bottomOpacity: number; // Opacity at the bottom (0-1)
  baseOpacity: number;   // Base opacity for the whole marker (0-1)
}

/**
 * Calculate opacity gradient for DPS markers
 * Метка становится прозрачной сверху вниз с течением времени и под влиянием подтверждений/отмен
 * @param timestamp - Marker creation timestamp
 * @param confirmations - Number of confirmations
 * @param cancellations - Number of cancellations
 * @returns Opacity gradient parameters
 */
export function calculateDpsOpacity(
  timestamp: number,
  confirmations: number = 0,
  cancellations: number = 0
): OpacityGradientParams {
  const now = Date.now();
  const ageInMinutes = (now - timestamp) / (1000 * 60);
  const ageInHours = ageInMinutes / 60;

  // Базовая прозрачность зависит от времени
  let baseOpacity = 1.0;

  if (ageInMinutes < 30) {
    baseOpacity = 1.0; // Первые 30 минут - полностью непрозрачная
  } else if (ageInHours < 1) {
    baseOpacity = 0.95; // 30-60 минут
  } else if (ageInHours < 2) {
    baseOpacity = 0.85; // 1-2 часа
  } else if (ageInHours < 3) {
    baseOpacity = 0.70; // 2-3 часа
  } else if (ageInHours < 4) {
    baseOpacity = 0.55; // 3-4 часа
  } else {
    baseOpacity = 0.40; // Старше 4 часов
  }

  // Подтверждения увеличивают прозрачность (метка более надежная)
  baseOpacity = Math.min(1.0, baseOpacity + (confirmations * 0.08));

  // Отмены уменьшают прозрачность (метка менее надежная)
  baseOpacity = Math.max(0.2, baseOpacity - (cancellations * 0.12));

  // Градиент сверху вниз: верх более прозрачный, низ менее прозрачный
  // Разница между верхом и низом зависит от возраста метки
  const gradientStrength = Math.min(0.4, ageInHours * 0.1); // Максимум 40% разницы

  const topOpacity = Math.max(0.1, baseOpacity - gradientStrength);
  const bottomOpacity = Math.min(1.0, baseOpacity + gradientStrength * 0.5);

  return {
    topOpacity,
    bottomOpacity,
    baseOpacity
  };
}

/**
 * Generate SVG gradient definition for opacity
 * @param id - Unique ID for the gradient
 * @param params - Opacity gradient parameters
 * @returns SVG gradient definition
 */
export function generateOpacityGradient(id: string, params: OpacityGradientParams): string {
  return `
    <linearGradient id="${id}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-opacity:${params.topOpacity}" />
      <stop offset="50%" style="stop-opacity:${params.baseOpacity}" />
      <stop offset="100%" style="stop-opacity:${params.bottomOpacity}" />
    </linearGradient>
  `;
}

/**
 * Get marker age description
 */
export function getMarkerAgeDescription(timestamp: number): string {
  const now = Date.now();
  const ageInMinutes = (now - timestamp) / (1000 * 60);
  const ageInHours = ageInMinutes / 60;
  const ageInDays = ageInHours / 24;

  if (ageInMinutes < 1) {
    return 'Только что';
  } else if (ageInMinutes < 60) {
    return `${Math.floor(ageInMinutes)} мин. назад`;
  } else if (ageInHours < 24) {
    return `${Math.floor(ageInHours)} ч. назад`;
  } else {
    return `${Math.floor(ageInDays)} дн. назад`;
  }
}
