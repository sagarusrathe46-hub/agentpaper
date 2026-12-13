import type { PricingModel } from './constants';

export const DEFAULT_CURRENCY = 'INR' as const;

export function formatINR(
  amount: number | null | undefined,
  options?: { showDecimals?: boolean }
): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '₹0';
  }
  const showDecimals = options?.showDecimals ?? false;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(amount);
}

export function formatAgentPrice(
  pricingModel: PricingModel | string,
  startingPrice: number | null | undefined
): string {
  if (pricingModel === 'custom' || startingPrice === null || startingPrice === undefined) {
    return 'Custom quote';
  }
  const formatted = formatINR(startingPrice);
  if (pricingModel === 'hourly') {
    return `From ${formatted}/hr`;
  }
  if (pricingModel === 'subscription') {
    return `From ${formatted}/mo`;
  }
  return `From ${formatted}`;
}
