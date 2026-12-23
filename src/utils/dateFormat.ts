export function formatTimeRange(start: Date, end: Date): string {
  const formatTime = (date: Date): string => {
    const options: Intl.DateTimeFormatOptions = {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'America/New_York'
    };
    return date.toLocaleTimeString('en-US', options);
  };

  return `${formatTime(start)} - ${formatTime(end)}`;
}
