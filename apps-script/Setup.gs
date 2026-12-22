/**
 * Run `setup` once from the Apps Script editor. It replaces any old triggers
 * (including the legacy one from the first version) with:
 *   importFromAtlas weekly, Sunday at ATLAS_HOUR
 *   discoverSources weekly, Sunday at DISCOVER_HOUR
 *   fetchAtsJobs    daily, FETCH_HOUR
 *   sendDailyMail   daily, MAIL_HOUR
 */
function setup() {
  var handlers = ['importFromAtlas', 'discoverSources', 'fetchAtsJobs', 'sendDailyMail', 'gunlukMail']; // gunlukMail: legacy trigger from the first version
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (handlers.indexOf(t.getHandlerFunction()) !== -1) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('importFromAtlas').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY)
    .atHour(CONFIG.ATLAS_HOUR).inTimezone(CONFIG.TIMEZONE).create();
  ScriptApp.newTrigger('discoverSources').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY)
    .atHour(CONFIG.DISCOVER_HOUR).inTimezone(CONFIG.TIMEZONE).create();
  ScriptApp.newTrigger('fetchAtsJobs').timeBased().everyDays(1)
    .atHour(CONFIG.FETCH_HOUR).inTimezone(CONFIG.TIMEZONE).create();
  ScriptApp.newTrigger('sendDailyMail').timeBased().everyDays(1)
    .atHour(CONFIG.MAIL_HOUR).inTimezone(CONFIG.TIMEZONE).create();
  Logger.log('Triggers: importFromAtlas Sundays @' + CONFIG.ATLAS_HOUR +
    ', discoverSources Sundays @' + CONFIG.DISCOVER_HOUR +
    ', fetchAtsJobs @' + CONFIG.FETCH_HOUR + ', sendDailyMail @' + CONFIG.MAIL_HOUR);
}
