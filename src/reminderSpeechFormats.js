const REMINDER_SPEECH_FORMATS = [
  { id: 'dont-forget', label: "{Name}, don't forget to {Reminder}" },
  { id: 'remember', label: '{Name}, remember to {Reminder}' },
  { id: 'planned', label: '{Name}, you planned to {Reminder}' },
  { id: 'good-time', label: '{Name}, I think now is a good time to {Reminder}' },
  { id: 'coming-up', label: '{Name}, {Reminder} is coming up' },
];

const DEFAULT_REMINDER_SPEECH_FORMAT = 'dont-forget';

const VALID_FORMAT_IDS = new Set(REMINDER_SPEECH_FORMATS.map((f) => f.id));

function normalizeReminderSpeechFormat(formatId) {
  return VALID_FORMAT_IDS.has(formatId) ? formatId : DEFAULT_REMINDER_SPEECH_FORMAT;
}

function formatReminderLine(formatId, name, title) {
  switch (normalizeReminderSpeechFormat(formatId)) {
    case 'remember':
      return `${name}, remember to ${title}`;
    case 'planned':
      return `${name}, you planned to ${title}`;
    case 'good-time':
      return `${name}, I think now is a good time to ${title}`;
    case 'coming-up':
      return `${name}, ${title} is coming up`;
    default:
      return `${name}, don't forget to ${title}`;
  }
}

module.exports = {
  REMINDER_SPEECH_FORMATS,
  DEFAULT_REMINDER_SPEECH_FORMAT,
  normalizeReminderSpeechFormat,
  formatReminderLine,
};
