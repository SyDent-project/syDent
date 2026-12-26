/* SyDent — audit-visible.js: is an activity type named (SyAudit.LABELS, supabase-init.js) and inside a filter group of the log page
   (ACTION_GROUPS, audit-log.html)? Used by the feature provers; check-audit-coverage.js checks the same for every type at once.
   F: the prover's own sources (mutated or not); a file it does not carry is read from disk. */
'use strict';
const fs = require('fs'), path = require('path');
const get = (F, f) => (F && F[f]) || fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const block = (s, a) => { const i = s.indexOf(a); return i < 0 ? '' : s.slice(i, s.indexOf('};', i)); };
module.exports = function (F, ...types) {
  const labels = block(get(F, 'supabase-init.js'), 'var AUDIT_LABELS = {'), groups = block(get(F, 'audit-log.html'), 'var ACTION_GROUPS = {');
  return types.length > 0 && types.every(t => labels.includes("'" + t + "': '") && new RegExp("\\[[^\\]]*'" + t.split('.')[0] + "'").test(groups));
};
