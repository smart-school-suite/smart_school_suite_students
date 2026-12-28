import { t, tn } from "../i18n/t";
export const formatDateAndCalculateAge = (dateString) => {
    const birthday = new Date(dateString);

    if (isNaN(birthday.getTime())) {
        return "-";
    }

    const dateOptions = {
        weekday: 'short', 
        month: 'short', 
        day: '2-digit',
        year: 'numeric'
    };
    
    const formattedDate = birthday.toLocaleDateString('en-US', dateOptions).replace(/,/g, '');

    const today = new Date();
    let age = today.getFullYear() - birthday.getFullYear();

    const monthDifference = today.getMonth() - birthday.getMonth();
    const dayDifference = today.getDate() - birthday.getDate();

    if (monthDifference < 0 || (monthDifference === 0 && dayDifference < 0)) {
        age--;
    }

    return t("{0}, {1} years Old", [formattedDate, age]);
};

export function formatDate(dateString, showWeekday = false) {
  if (!dateString || typeof dateString !== 'string') {
    return '-';
  }

  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(dateString);
  const date = isDateOnly
    ? new Date(`${dateString}T00:00:00Z`)
    : new Date(dateString);

  if (isNaN(date.getTime())) {
    return '-';
  }

  let formatterOptions = {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  };

  if (showWeekday) {
    formatterOptions.weekday = 'short';
  }
  // A plain date is stored at UTC midnight: format it in UTC so it does not
  // shift to the previous day west of Greenwich.
  if (isDateOnly) {
    formatterOptions.timeZone = 'UTC';
  }

  const formatter = new Intl.DateTimeFormat('en-GB', formatterOptions);

  return formatter.format(date);
}

export const getTimeLeftToStart = (startDate) => {
  const now = new Date().getTime();
  const start = new Date(startDate).getTime();

  if (isNaN(start) || now >= start) return t("Started");

  const diffMs = start - now;
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (days > 0) return tn(days, "{0} day left", "{0} days left");

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours > 0) return tn(hours, "{0} hour left", "{0} hours left");

  const minutes = Math.floor(diffMs / (1000 * 60));
  if (minutes > 0) return tn(minutes, "{0} minute left", "{0} minutes left");

  return t("Starting now");
};

// Accepts "HH:MM" or "HH:MM:SS".
const toTimeWithSeconds = (time) => {
  if (typeof time !== "string") return null;
  const parts = time.trim().split(":");
  if (parts.length < 2) return null;
  const [h, m, sec = "00"] = parts;
  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}:${sec.padStart(2, "0")}`;
};

export const getEventStatus = (date, start_time, end_time) => {
  const now = new Date();
  const start = toTimeWithSeconds(start_time);
  const end = toTimeWithSeconds(end_time);
  const startDateTime = new Date(date && start ? `${date}T${start}` : NaN);
  const endDateTime = new Date(date && end ? `${date}T${end}` : NaN);
  const nowMs = now.getTime();
  const startMs = startDateTime.getTime();
  const endMs = endDateTime.getTime();
  const status = {
    upcoming: false,
    inProgress: false,
    completed: false,
  };
  if (isNaN(startMs) || isNaN(endMs)) {
    status.upcoming = true;
    return status;
  }
  if (nowMs > endMs) {
    status.completed = true;
  }
  else if (nowMs >= startMs && nowMs <= endMs) {
    status.inProgress = true;
  }
  else {
    status.upcoming = true;
  }

  return status;
};