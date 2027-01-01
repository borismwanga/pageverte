import { DEFAULTS, gradeFor } from './config.js';

export function computeCo2({
  totalBytes,
  requestCount,
  carbonIntensity = DEFAULTS.carbonIntensity,
  kwhPerGb = DEFAULTS.kwhPerGb,
  kwhPerRequest = DEFAULTS.kwhPerRequest,
}) {
  const transferKwh = (totalBytes / 1e9) * kwhPerGb;
  const requestKwh = requestCount * kwhPerRequest;
  const kwh = transferKwh + requestKwh;
  const grams = kwh * carbonIntensity;
  return { kwh, transferKwh, requestKwh, grams };
}

export { gradeFor };
