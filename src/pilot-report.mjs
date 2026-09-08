const SHA1 = /^[a-f0-9]{40}$/;
const SHA256 = /^[a-f0-9]{64}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isBoundedLine(value, maxLength) {
  return typeof value === 'string'
    && value.length > 0
    && value.length <= maxLength
    && !/[\u0000-\u001f\u007f]/.test(value);
}

function isIsoDate(value) {
  if (!ISO_DATE.test(value || '')) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function validatePilotReport(report) {
  if (!report || report.schemaVersion !== 1) throw new Error('Pilot report schemaVersion must be 1.');
  if (!isIsoDate(report.observedAt)) throw new Error('Pilot observedAt must be a valid YYYY-MM-DD date.');
  if (!isBoundedLine(report.runtime, 256)) throw new Error('Pilot runtime must be one bounded line.');
  if (!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\.git)?$/.test(report.repository || '')) throw new Error('Pilot repository must be an HTTPS GitHub URL.');
  if (!SHA1.test(report.resolvedCommit || '')) throw new Error('Pilot resolvedCommit must be a full Git commit.');
  if (report.cleanCheckout !== true) throw new Error('Pilot checkout must be recorded as clean.');
  if (!Array.isArray(report.commands) || report.commands.length === 0 || report.commands.length > 32) throw new Error('Pilot commands must contain 1 to 32 entries.');
  for (const entry of report.commands) {
    if (!entry || !isBoundedLine(entry.command, 1024) || !Number.isSafeInteger(entry.exitCode)) throw new Error('Pilot command evidence is malformed.');
  }
  if (!Array.isArray(report.artifacts)) throw new Error('Pilot artifacts must be an array.');
  for (const artifact of report.artifacts) {
    if (typeof artifact.path !== 'string' || !artifact.path || !SHA256.test(artifact.sha256 || '')) throw new Error('Pilot artifact evidence is malformed.');
  }
  return report;
}
