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

export interface RippleParams {
  radius1: number;
  radius2: number;
  radius3: number;
  opacity1: number;
  opacity2: number;
  opacity3: number;
  duration1: number;
  duration2: number;
  duration3: number;
}

/**
 * Calculate ripple effect parameters based on marker age and reliability
 * @param timestamp - Marker creation timestamp
 * @param confirmations - Number of confirmations
 * @param cancellations - Number of cancellations
 * @returns Ripple effect parameters
 */
export function calculateRippleEffect(
  timestamp: number,
  confirmations: number = 0,
  cancellations: number = 0
): RippleParams {
  const now = Date.now();
  const ageInHours = (now - timestamp) / (1000 * 60 * 60);

  // Base radius calculation - smaller values for tighter ripples
  // New markers (0-1 hour): 25-30px
  // 1-2 hours: 20-25px
  // 2-4 hours: 15-20px
  // 4+ hours: 10-15px
  let baseRadius = 28;
  if (ageInHours < 1) {
    baseRadius = 28 - (ageInHours * 3);
  } else if (ageInHours < 2) {
    baseRadius = 25 - ((ageInHours - 1) * 5);
  } else if (ageInHours < 4) {
    baseRadius = 20 - ((ageInHours - 2) * 2.5);
  } else {
    baseRadius = Math.max(10, 15 - ((ageInHours - 4) * 1));
  }

  // Adjust based on confirmations and cancellations
  const netReliability = confirmations - cancellations;
  const reliabilityAdjustment = netReliability * 2; // +2px per net confirmation

  const adjustedRadius = Math.max(10, Math.min(35, baseRadius + reliabilityAdjustment));

  // Calculate three ripple radii - closer together
  const radius1 = adjustedRadius;
  const radius2 = adjustedRadius * 1.15;
  const radius3 = adjustedRadius * 1.3;

  // Higher opacity for better visibility
  const baseOpacity = Math.max(0.3, Math.min(0.6, 0.7 - (ageInHours * 0.08)));
  const opacity1 = baseOpacity;
  const opacity2 = baseOpacity * 0.75;
  const opacity3 = baseOpacity * 0.5;

  // Faster animation for more noticeable effect
  const baseDuration = 2.0 + (ageInHours * 0.15);
  const duration1 = Math.min(4, baseDuration);
  const duration2 = Math.min(4.5, baseDuration + 0.3);
  const duration3 = Math.min(5, baseDuration + 0.6);

  return {
    radius1,
    radius2,
    radius3,
    opacity1,
    opacity2,
    opacity3,
    duration1,
    duration2,
    duration3
  };
}
