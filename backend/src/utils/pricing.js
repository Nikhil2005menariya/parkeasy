exports.getOccupancyMultiplier = (totalSlots, availableSlots) => {
  const occupied = totalSlots - availableSlots;
  const occupancyPercent = (occupied / totalSlots) * 100;

  if (occupancyPercent <= 50) return 1.0;
  if (occupancyPercent <= 70) return 1.2;
  if (occupancyPercent <= 90) return 1.5;
  return 2.0;
};
