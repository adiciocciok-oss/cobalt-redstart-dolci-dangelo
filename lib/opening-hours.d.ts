import type { Closure, DayHours, WeekHours } from '../src/types';

export const defaultHours: WeekHours;
export const specialHours: Record<string, DayHours>;
export function openingHoursFor(date: string, hours: WeekHours, closures: Closure[]): DayHours;
export function openingHoursLabel(day: DayHours): string;
