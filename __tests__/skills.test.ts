/**
 * Agent skills (skills/<feature>/SKILL.md).
 *
 * A release records the SDK version in every skill through `.shiprc`. That
 * only bumps the files it lists, and only when the stamp equals the last
 * release. A skill that is unlisted or stamped with another version would
 * keep a stale version without any error, so these tests fail instead. Files
 * are read as TEXT (never imported), so nothing here is pulled into coverage.
 */
import { readdirSync, readFileSync, statSync } from 'fs';
import { resolve } from 'path';

const read = (file: string): string =>
  readFileSync(resolve(__dirname, '..', file), 'utf8');

// `.version` holds the last release (v2.32.0, or v2.33.0-beta.0). The .shiprc
// pattern only writes MAJOR.MINOR.PATCH, so compare without the prerelease.
const release = read('.version').trim().replace(/^v/, '').split('-')[0];

const SHIPRC_PATTERN = 'library_version: {MAJOR}.{MINOR}.{PATCH}';
const FRONTMATTER = /^---\n([\s\S]*?)\n---\n/;

const skillsDir = resolve(__dirname, '..', 'skills');
const skills = readdirSync(skillsDir).filter(name =>
  statSync(resolve(skillsDir, name)).isDirectory()
);

const frontmatter = (skill: string): string => {
  const match = read(`skills/${skill}/SKILL.md`).match(FRONTMATTER);
  return match ? match[1] : '';
};

describe('agent skills', () => {
  it.each(skills)('%s: valid frontmatter, current version', skill => {
    const fm = frontmatter(skill);
    expect(fm.match(/^name: (\S+)$/m)?.[1]).toBe(skill);
    expect(fm).toMatch(/^description: \S/m);
    expect(fm.match(/^ {2}library_version: (\S+)$/m)?.[1]).toBe(release);
  });

  it('.shiprc bumps exactly the skills on disk', () => {
    const files: Record<string, string[]> = JSON.parse(read('.shiprc')).files;
    const listed = Object.keys(files)
      .filter(file => file.indexOf('skills/') === 0)
      .sort();
    const onDisk = skills.map(skill => `skills/${skill}/SKILL.md`).sort();

    expect(listed).toEqual(onDisk);

    // A bare [] entry would rewrite every occurrence of the version in a skill.
    const wrongPattern = listed.filter(
      file => JSON.stringify(files[file]) !== JSON.stringify([SHIPRC_PATTERN])
    );
    expect(wrongPattern).toEqual([]);
  });

  it('is included in the published package', () => {
    expect(JSON.parse(read('package.json')).files).toContain('skills');
  });
});
