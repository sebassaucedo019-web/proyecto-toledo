const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const minutes = value => {
  const [hour, minute] = value.split(':').map(Number);
  return hour * 60 + minute;
};

export function nextClass(classes, now = new Date()) {
  if (!classes?.length) return null;
  const jsDay = now.getDay();
  const today = jsDay === 0 ? 6 : jsDay - 1;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  for (let offset = 0; offset < 8; offset++) {
    const day = (today + offset) % 7;
    if (day === 6) continue;
    const options = classes.filter(item => item.dayOfWeek === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
    for (const item of options) {
      if (offset === 0 && minutes(item.endTime) <= nowMinutes) continue;
      if (offset === 0 && minutes(item.startTime) <= nowMinutes && nowMinutes < minutes(item.endTime)) return { ...item, dayName: dayNames[day], dayOffset: offset };
      if (offset > 0 || minutes(item.startTime) > nowMinutes) return { ...item, dayName: dayNames[day], dayOffset: offset };
    }
  }
  return null;
}
