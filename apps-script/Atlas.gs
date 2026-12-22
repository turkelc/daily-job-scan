/**
 * Adds recently funded companies from Israel Startup Atlas to the companies tab.
 * Only appends rows: existing rows are never changed or deleted. A company is
 * skipped when its name or its own domain is already in the tab.
 * Runs weekly, before discoverSources (see Setup.gs), and can be run by hand.
 */

// Hosts shared by many companies. A match on one of these says nothing about
// whether two rows are the same company, so they are left out of the comparison.
var SHARED_DOMAINS = [
  'greenhouse.io', 'lever.co', 'ashbyhq.com', 'workable.com', 'breezy.hr', 'myworkdayjobs.com',
  'smartrecruiters.com', 'comeet.com', 'comeet.co', 'bamboohr.com', 'teamtailor.com', 'recruitee.com',
  'jobvite.com', 'icims.com', 'personio.com', 'personio.de', 'rippling.com', 'linkedin.com',
  'notion.site', 'notion.so', 'google.com'
];

function importFromAtlas() {
  var data;
  try {
    data = httpJson_(CONFIG.ATLAS_URL);
  } catch (e) {
    Logger.log('Atlas fetch failed, nothing written: ' + (e.message || e));
    return;
  }
  if (!data || !Array.isArray(data.companies)) {
    Logger.log('Atlas response has no companies list, nothing written');
    return;
  }

  var sh = sheet_(CONFIG.SHEETS.COMPANIES);
  var values = sh.getDataRange().getDisplayValues();
  var header = values[0].map(function (h) { return String(h).trim(); });
  var missing = ['company', 'careers_page', 'note', 'job_source'].filter(function (h) {
    return header.indexOf(h) === -1;
  });
  if (missing.length) {
    Logger.log('companies tab is missing columns, nothing written: ' + missing.join(', '));
    return;
  }

  var names = {};
  var domains = {};
  var remember = function (name, foundDomains) {
    if (name) names[name] = true;
    foundDomains.forEach(function (d) { domains[d] = true; });
  };
  readTable_(CONFIG.SHEETS.COMPANIES).forEach(function (c) {
    var sourceUrls = c.job_source.match(/https?:\/\/[^\s|]+/gi) || [];
    remember(normalizeName_(c.company), companyDomains_([c.careers_page].concat(sourceUrls)));
  });

  var added = 0;
  var skipped = 0;
  data.companies.forEach(function (c) {
    var company = String(c.name || '').trim();
    var name = normalizeName_(company);
    var own = companyDomains_([c.careers_url, c.website]);
    if (!name || names[name] || own.some(function (d) { return domains[d]; })) {
      skipped++;
      return;
    }
    var row = {
      company: company,
      careers_page: String(c.careers_url || '').trim(),
      note: 'Atlas: ' + [c.last_round_type, c.last_round_date].filter(function (v) { return v; }).join(', '),
      job_source: String(c.job_source || '').trim()
    };
    sh.appendRow(header.map(function (h) { return plainText_(row[h] || ''); }));
    remember(name, own); // also catches a company listed twice in the export
    added++;
  });
  Logger.log('Atlas: added ' + added + ' | skipped ' + skipped);
}

/** "Acme Security, Ltd." -> "acmesecurity" */
function normalizeName_(name) {
  return String(name || '').normalize('NFKD').toLowerCase()
    .replace(/[\s,]+(?:ltd|inc|llc)\.?\s*$/, '')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

/** Registrable domains of the given URLs, without empty values and shared hosts. */
function companyDomains_(urls) {
  return urls.map(domainOf_).filter(function (d) {
    return d && SHARED_DOMAINS.indexOf(d) === -1;
  });
}

/** "https://careers.acme.co.il/jobs" -> "acme.co.il"; '' when there is no domain. */
function domainOf_(url) {
  var m = String(url || '').trim().match(/^(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?=[:\/?#]|$)/i);
  if (!m) return '';
  var parts = m[1].toLowerCase().split('.');
  var twoPartSuffix = /^(?:co|com|org|net|ac|gov)\.[a-z]{2}$/.test(parts.slice(-2).join('.'));
  return parts.slice(twoPartSuffix ? -3 : -2).join('.');
}

/** Keeps outside text from being read as a formula by Sheets. */
function plainText_(v) {
  return /^[=+@-]/.test(v) ? "'" + v : v;
}
