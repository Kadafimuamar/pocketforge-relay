const VERSION = /^\d+\.\d+\.\d+$/;

export function validateReleaseCandidate({ manifest, releaseNotes, changelog }) {
  if (manifest?.name !== 'pocketforge-relay') throw new Error('Release package name must be pocketforge-relay.');
  if (!VERSION.test(manifest.version || '')) throw new Error('Release package version must be semantic x.y.z.');
  if (manifest.private !== false || manifest.license !== 'Apache-2.0') throw new Error('Release package must remain public Apache-2.0 software.');

  const tag = `v${manifest.version}`;
  if (!releaseNotes.startsWith(`# PocketForge Relay ${tag}: `)) throw new Error(`Release notes must start with the ${tag} title.`);
  if (!releaseNotes.includes('No tag or GitHub release has been created.')) throw new Error('Candidate notes must preserve the unpublished boundary.');
  if (!changelog.includes('## [Unreleased]')) throw new Error('Changelog must retain an Unreleased section before publication.');
  if (!changelog.includes('No Git tag or GitHub release is represented by this `Unreleased` section.')) throw new Error('Changelog must preserve the unpublished boundary.');

  return { version: manifest.version, tag };
}
