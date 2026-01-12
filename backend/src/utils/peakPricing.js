exports.getPeakHourMultiplier = (date, peakHours = []) => {
  const hour = date.getHours();

  for (const rule of peakHours) {
    if (hour >= rule.start && hour < rule.end) {
      return rule.multiplier;
    }
  }
  return 1.0;
};
