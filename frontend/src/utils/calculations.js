// Interest calculation utilities

/**
 * Calculate simple interest
 * Formula: A = P × (1 + r × t)
 */
export function calculateSimpleInterest(principal, annualRate, timeInSeconds) {
  const SECONDS_PER_YEAR = 365 * 24 * 60 * 60;
  const timeInYears = timeInSeconds / SECONDS_PER_YEAR;
  const rateDecimal = annualRate / 10000; // Convert basis points to decimal
  
  const interest = principal * rateDecimal * timeInYears;
  const totalAmount = principal + interest;
  
  return {
    interest,
    totalAmount,
    principal
  };
}

/**
 * Calculate compound interest
 * Formula: A = P × (1 + r/n)^(n×t)
 */
export function calculateCompoundInterest(
  principal, 
  annualRate, 
  timeInSeconds, 
  compoundsPerYear
) {
  const SECONDS_PER_YEAR = 365 * 24 * 60 * 60;
  const timeInYears = timeInSeconds / SECONDS_PER_YEAR;
  const rateDecimal = annualRate / 10000;
  
  const n = compoundsPerYear || 1;
  const amount = principal * Math.pow((1 + rateDecimal / n), n * timeInYears);
  
  return {
    interest: amount - principal,
    totalAmount: amount,
    principal
  };
}

/**
 * Calculate time elapsed in seconds
 */
export function getTimeElapsed(startDate) {
  const now = Math.floor(Date.now() / 1000);
  return now - startDate;
}

/**
 * Format time remaining
 */
export function formatTimeRemaining(expiryDate) {
  const now = Math.floor(Date.now() / 1000);
  const remaining = expiryDate - now;
  
  if (remaining <= 0) return 'Expired';
  
  const days = Math.floor(remaining / (24 * 60 * 60));
  const hours = Math.floor((remaining % (24 * 60 * 60)) / (60 * 60));
  
  if (days > 0) {
    return `${days} day${days !== 1 ? 's' : ''} ${hours}h remaining`;
  }
  return `${hours} hour${hours !== 1 ? 's' : ''} remaining`;
}

/**
 * Format date
 */
export function formatDate(timestamp) {
  const date = new Date(timestamp * 1000);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Convert date to timestamp
 */
export function dateToTimestamp(dateString) {
  return Math.floor(new Date(dateString).getTime() / 1000);
}

/**
 * Get compound frequency name
 */
export function getCompoundFrequencyName(frequency) {
  const names = {
    1: 'Yearly',
    2: 'Semi-Annually',
    4: 'Quarterly',
    12: 'Monthly',
    52: 'Weekly',
    365: 'Daily'
  };
  return names[frequency] || `${frequency}x per year`;
}

/**
 * Calculate amount at expiry (for preview)
 */
export function calculateAmountAtExpiry(
  principal,
  annualRate,
  startDate,
  expiryDate,
  interestType,
  compoundFrequency
) {
  const timeInSeconds = expiryDate - startDate;
  
  if (interestType === 0) {
    // Simple interest
    return calculateSimpleInterest(principal, annualRate, timeInSeconds);
  } else {
    // Compound interest
    return calculateCompoundInterest(
      principal,
      annualRate,
      timeInSeconds,
      compoundFrequency
    );
  }
}
