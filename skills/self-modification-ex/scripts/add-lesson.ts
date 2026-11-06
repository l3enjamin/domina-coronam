import * as fs from 'fs';
import * as path from 'path';

interface Resolution {
  description: string;
  skill?: string[];
  tool?: string[];
  command?: string[];
}

interface Filing {
  action: 'to' | 'edit' | 'no';
  skill: string | null;
  filed_at: string;
}

interface Lesson {
  id: string;
  created_at: string;
  domain: string[];
  action: string;
  issue: string;
  resolution: Resolution;
  filing?: Filing | null;
  duplicate?: string | null;
}

function parseArgs(): Record<string, string> {
  const args = process.argv.slice(2);
  const result: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const key = args[i].slice(2);
      const val = args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : 'true';
      result[key] = val;
      if (val !== 'true') i++;
    }
  }
  return result;
}

function validateId(id: string): void {
  const kebabRegex = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  if (!id || typeof id !== 'string') {
    throw new Error(`Validation Error: 'id' is required and must be a string.`);
  }
  if (!kebabRegex.test(id)) {
    throw new Error(`Validation Error: 'id' "${id}" must be semantic kebab-case (lowercase alphanumeric and single hyphens, no leading/trailing hyphens).`);
  }
}

function validateLesson(lesson: Partial<Lesson>): Lesson {
  if (!lesson.id) throw new Error("Validation Error: Missing required field 'id'");
  validateId(lesson.id);

  if (!lesson.domain || !Array.isArray(lesson.domain) || lesson.domain.length === 0) {
    throw new Error("Validation Error: 'domain' must be a non-empty array of strings.");
  }
  if (!lesson.action || typeof lesson.action !== 'string' || lesson.action.trim() === '') {
    throw new Error("Validation Error: 'action' is required and cannot be empty.");
  }
  if (!lesson.issue || typeof lesson.issue !== 'string' || lesson.issue.trim() === '') {
    throw new Error("Validation Error: 'issue' is required and cannot be empty.");
  }
  if (!lesson.resolution || typeof lesson.resolution !== 'object' || !lesson.resolution.description) {
    throw new Error("Validation Error: 'resolution.description' is required.");
  }

  return {
    id: lesson.id,
    created_at: lesson.created_at || new Date().toISOString(),
    domain: lesson.domain.map(d => d.trim()).filter(Boolean),
    action: lesson.action.trim(),
    issue: lesson.issue.trim(),
    resolution: {
      description: lesson.resolution.description.trim(),
      skill: Array.isArray(lesson.resolution.skill) ? lesson.resolution.skill.map(s => s.trim()).filter(Boolean) : [],
      tool: Array.isArray(lesson.resolution.tool) ? lesson.resolution.tool.map(t => t.trim()).filter(Boolean) : [],
      command: Array.isArray(lesson.resolution.command) ? lesson.resolution.command.map(c => c.trim()).filter(Boolean) : [],
    },
    filing: lesson.filing || null,
    duplicate: lesson.duplicate || null,
  };
}

function processDuplicateId(proposedId: string, existingLessons: Lesson[]): { finalId: string; rootId: string | null } {
  const matchingRoot = existingLessons.find(l => l.id === proposedId || l.duplicate === proposedId);
  if (!matchingRoot) {
    return { finalId: proposedId, rootId: null };
  }

  // Duplicate detected! Calculate suffix number d<N>-<id>
  const rootId = matchingRoot.duplicate || matchingRoot.id;
  const duplicatePattern = new RegExp(`^d(\\d+)-${rootId}$`);

  let maxNum = 0;
  for (const l of existingLessons) {
    if (l.id === rootId) {
      if (maxNum === 0) maxNum = 1;
    }
    const match = l.id.match(duplicatePattern);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num >= maxNum) maxNum = num + 1;
    }
  }

  if (maxNum === 0) maxNum = 1;
  const finalId = `d${maxNum}-${rootId}`;
  return { finalId, rootId };
}

function splitCommaList(str?: string): string[] {
  if (!str) return [];
  return str.split(',').map(s => s.trim()).filter(Boolean);
}

function findProjectRoot(): string {
  let dir = process.cwd();
  while (true) {
    if (fs.existsSync(path.join(dir, '.git')) || 
        fs.existsSync(path.join(dir, 'manifest.lkml')) ||
        fs.existsSync(path.join(dir, '.agents')) ||
        fs.existsSync(path.join(dir, 'lessons.lock'))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      break;
    }
    dir = parent;
  }
  return process.cwd();
}

function findExistingLessonsJson(dir: string, depth: number = 0): string | null {
  if (depth > 3) return null;
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile() && entry.name === 'LESSONS.json') {
        return path.join(dir, entry.name);
      }
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (['.git', 'node_modules', '.gemini', 'tmp', 'Orchestration'].includes(entry.name)) {
          continue;
        }
        const found = findExistingLessonsJson(path.join(dir, entry.name), depth + 1);
        if (found) return found;
      }
    }
  } catch (e) {}
  return null;
}

function resolveLessonsPath(customPath?: string): string {
  const projectRoot = findProjectRoot();
  const lockPath = path.join(projectRoot, 'lessons.lock');

  if (fs.existsSync(lockPath)) {
    try {
      const lockContent = fs.readFileSync(lockPath, 'utf-8');
      const lockData = JSON.parse(lockContent);
      if (lockData.path) {
        const resolvedPath = path.resolve(projectRoot, lockData.path);
        if (customPath && path.resolve(customPath) !== resolvedPath) {
          console.log(`\n⚠️  [LOCK NOTICE] lessons.lock exists at project root pointing to: ${resolvedPath}`);
          console.log(`   Overriding custom --lessons path to maintain single source of truth.`);
        }
        return resolvedPath;
      }
    } catch (e: any) {
      console.warn(`Warning reading lessons.lock: ${e.message}`);
    }
  }

  // Lock does not exist
  if (customPath) {
    const resolvedCustom = path.resolve(customPath);
    const relPath = path.relative(projectRoot, resolvedCustom);
    fs.writeFileSync(lockPath, JSON.stringify({ path: relPath }, null, 2), 'utf-8');
    console.log(`\n🔒 [LOCKED] Created lessons.lock at project root pointing to custom path: ${relPath}`);
    return resolvedCustom;
  }

  // Search recursively for existing LESSONS.json
  const existing = findExistingLessonsJson(projectRoot);
  if (existing) {
    const relPath = path.relative(projectRoot, existing);
    fs.writeFileSync(lockPath, JSON.stringify({ path: relPath }, null, 2), 'utf-8');
    console.log(`\n🔒 [LOCKED] Found existing LESSONS.json. Created lessons.lock at project root pointing to: ${relPath}`);
    return existing;
  }

  // Fallback: Default to .agents/LESSONS.json relative to project root
  const defaultPath = path.join(projectRoot, '.agents/LESSONS.json');
  const relDefault = path.relative(projectRoot, defaultPath);
  fs.writeFileSync(lockPath, JSON.stringify({ path: relDefault }, null, 2), 'utf-8');
  console.log(`\n🔒 [LOCKED] Initialized lessons.lock at project root pointing to default path: ${relDefault}`);
  return defaultPath;
}

function main() {
  const flags = parseArgs();
  const lessonsPath = resolveLessonsPath(flags['lessons']);

  // Ensure target directory exists
  const targetDir = path.dirname(lessonsPath);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  // Load existing lessons
  let existingLessons: Lesson[] = [];
  if (fs.existsSync(lessonsPath)) {
    try {
      const raw = fs.readFileSync(lessonsPath, 'utf-8');
      existingLessons = JSON.parse(raw);
    } catch (e: any) {
      console.error(`Error reading ${lessonsPath}: ${e.message}`);
      process.exit(1);
    }
  }

  // Parse incoming lesson(s)
  let rawLessonsToAdd: Partial<Lesson>[] = [];

  if (flags['json']) {
    try {
      const parsed = JSON.parse(flags['json']);
      rawLessonsToAdd = Array.isArray(parsed) ? parsed : [parsed];
    } catch (e: any) {
      console.error(`Invalid JSON passed to --json: ${e.message}`);
      process.exit(1);
    }
  } else if (flags['file']) {
    try {
      const fileContent = fs.readFileSync(flags['file'], 'utf-8');
      const parsed = JSON.parse(fileContent);
      rawLessonsToAdd = Array.isArray(parsed) ? parsed : [parsed];
    } catch (e: any) {
      console.error(`Invalid JSON in file ${flags['file']}: ${e.message}`);
      process.exit(1);
    }
  } else {
    // Single lesson from CLI flags
    if (!flags['id'] || !flags['action'] || !flags['issue'] || !flags['resolution-desc']) {
      console.error("Usage Error: Missing required CLI flags (--id, --action, --issue, --resolution-desc, --domain)");
      console.error("Alternative: Use --json '[{...}]' or --file ./path.json");
      process.exit(1);
    }

    rawLessonsToAdd.push({
      id: flags['id'],
      domain: splitCommaList(flags['domain'] || 'General'),
      action: flags['action'],
      issue: flags['issue'],
      resolution: {
        description: flags['resolution-desc'],
        skill: splitCommaList(flags['skill']),
        tool: splitCommaList(flags['tool']),
        command: splitCommaList(flags['command']),
      }
    });
  }

  const addedLessons: Lesson[] = [];

  for (const raw of rawLessonsToAdd) {
    let validLesson = validateLesson(raw);

    // Duplicate check and ID resolution
    const { finalId, rootId } = processDuplicateId(validLesson.id, existingLessons.concat(addedLessons));
    if (rootId) {
      console.log(`\n⚠️  DUPLICATE DETECTED for ID "${validLesson.id}".`);
      console.log(`   Assigning incremental duplicate ID: "${finalId}" linked to root lesson: "${rootId}".`);
      validLesson.id = finalId;
      validLesson.duplicate = rootId;
    }

    // Keyword / Domain Search Cross-Check
    const related = existingLessons.filter(l => {
      const domainMatch = l.domain.some(d => validLesson.domain.includes(d));
      const skillMatch = l.resolution.skill?.some(s => validLesson.resolution.skill?.includes(s));
      return domainMatch || skillMatch;
    });

    if (related.length > 0) {
      console.log(`\n🔍 CROSS-CHECK: Found ${related.length} existing lesson(s) in matching domain/skills:`);
      for (const r of related) {
        console.log(`   - [${r.id}] ${r.action} (Filed: ${r.filing ? r.filing.action : 'NO'})`);
      }
      console.log(`   Note: Repeating lessons indicate that a filed skill did not prevent this recurrence. Analyze the gap!`);
    }

    addedLessons.push(validLesson);
  }

  // Save back to LESSONS.json
  const updatedLessons = [...existingLessons, ...addedLessons];
  fs.writeFileSync(lessonsPath, JSON.stringify(updatedLessons, null, 2), 'utf-8');

  console.log(`\n✅ Successfully added ${addedLessons.length} lesson(s) to ${lessonsPath}`);

  // Unfiled Threshold Check
  const unfiled = updatedLessons.filter(l => !l.filing || !l.filing.action || l.filing.action === 'no');

  console.log(`\n📊 LESSONS SUMMARY: Total = ${updatedLessons.length} | Unfiled = ${unfiled.length}`);

  if (unfiled.length >= 5) {
    console.log(`\n🚨 [HARD LIMIT REACHED] You have ${unfiled.length} unfiled lessons!`);
    console.log(`   You MUST now file these lessons into skills so future agents do not repeat these failures.`);
    console.log(`\n--- UNFILED LESSONS PAYLOAD ---`);
    console.log(JSON.stringify(unfiled, null, 2));
    console.log(`--------------------------------`);
    console.log(`\nNext Steps for Agent:`);
    console.log(`1. Review the unfiled lessons above.`);
    console.log(`2. For each lesson, run file-lesson.ts:`);
    console.log(`   bun /path/to/skills/lessons-learned/scripts/file-lesson.ts --id <ID> --action <to|edit|no> --skill <SKILL_NAME>`);
    console.log(`3. When updating target SKILL.md files, aim for ~1% Type I error (false positives) and ~10% Type II error (false negatives).`);
  }
}

main();
