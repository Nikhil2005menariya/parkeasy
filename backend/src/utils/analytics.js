exports.getHourBucket = (date) => date.getHours();

exports.getDayBucket = (date) => {
  // 0=Sun ... 6=Sat
  return date.getDay();
};
