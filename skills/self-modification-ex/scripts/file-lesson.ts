import * as fs from 'fs';
import * as path from 'path';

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

  if (customPath) {
    return path.resolve(customPath);
  }

  // Fallback: Default to .agents/LESSONS.json relative to project root
  return path.join(projectRoot, '.agents/LESSONS.json');
}

function main() {
  const flags = parseArgs();
  const lessonsPath = resolveLessonsPath(flags['lessons']);
  const targetId = flags['id'];
  const action = flags['action'] as 'to' | 'edit' | 'no';
  const skill = flags['skill'] || null;

  if (!targetId || !action) {
    console.error("Usage Error: Missing required arguments.");
    console.error("Command format: bun file-lesson.ts --id <LESSON_ID> --action <to|edit|no> [--skill <SKILL_NAME>]");
    process.exit(1);
  }

  if (!['to', 'edit', 'no'].includes(action)) {
    console.error(`Validation Error: Invalid --action "${action}". Must be one of: 'to', 'edit', 'no'.`);
    process.exit(1);
  }

  if ((action === 'to' || action === 'edit') && !skill) {
    console.error(`Validation Error: --skill <SKILL_NAME> is required when --action is '${action}'.`);
    process.exit(1);
  }

  if (!fs.existsSync(lessonsPath)) {
    console.error(`Error: File ${lessonsPath} not found.`);
    process.exit(1);
  }

  const raw = fs.readFileSync(lessonsPath, 'utf-8');
  let lessons: any[] = JSON.parse(raw);

  const lessonIndex = lessons.findIndex(l => l.id === targetId);
  if (lessonIndex === -1) {
    console.error(`Error: Lesson with ID "${targetId}" not found in ${lessonsPath}.`);
    process.exit(1);
  }

  const lesson = lessons[lessonIndex];
  lesson.filing = {
    action,
    skill: skill ? skill.trim() : null,
    filed_at: new Date().toISOString()
  };

  lessons[lessonIndex] = lesson;
  fs.writeFileSync(lessonsPath, JSON.stringify(lessons, null, 2), 'utf-8');

  console.log(`\n✅ Lesson "${targetId}" marked as filed!`);
  console.log(`   Action: ${action} | Target Skill: ${skill || 'N/A'}`);

  const unfiledRemaining = lessons.filter(l => !l.filing || !l.filing.action || l.filing.action === 'no');
  console.log(`   Remaining unfiled lessons: ${unfiledRemaining.length}`);

  if (action === 'to' || action === 'edit') {
    console.log(`\n💡 INSTRUCTIONS FOR SKILL MODIFICATION:`);
    console.log(`   - If updating ${skill}'s SKILL.md description, aim for ~1% Type I error (false positives) and ~10% Type II error (false negatives).`);
    console.log(`   - Ensure you keep existing activation triggers intact while incorporating the new catch-all scenario.`);
    console.log(`   - Remember to follow project commit guidelines.`);
  }
}

main();
