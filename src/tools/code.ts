import { readFile, writeFile } from './fs.js';

export interface EditDiff {
  filePath: string;
  oldContent: string;
  newContent: string;
  applied: boolean;
}

// Store diffs for review
const pendingDiffs: Map<string, EditDiff> = new Map();

export function generateDiff(oldContent: string, newContent: string): string {
  const oldLines = oldContent.split('\n');
  const newLines = newContent.split('\n');
  
  const diff: string[] = [];
  const maxLines = Math.max(oldLines.length, newLines.length);
  
  for (let i = 0; i < maxLines; i++) {
    const oldLine = oldLines[i];
    const newLine = newLines[i];
    
    if (oldLine === undefined && newLine !== undefined) {
      diff.push(`+ ${newLine}`);
    } else if (newLine === undefined && oldLine !== undefined) {
      diff.push(`- ${oldLine}`);
    } else if (oldLine !== newLine) {
      diff.push(`- ${oldLine}`);
      diff.push(`+ ${newLine}`);
    } else {
      // Show a few context lines
      if (diff.length < 3 || i >= maxLines - 3) {
        diff.push(`  ${oldLine}`);
      } else if (diff[diff.length - 1] !== '  ...') {
        diff.push('  ...');
      }
    }
  }
  
  return diff.join('\n');
}

export async function prepareEdit(
  filePath: string,
  oldString: string,
  newString: string
): Promise<{ diffId: string; diff: string }> {
  try {
    const currentContent = await readFile(filePath);
    
    if (!currentContent.includes(oldString)) {
      throw new Error(`Could not find the specified old string in ${filePath}`);
    }
    
    const newContent = currentContent.replace(oldString, newString);
    const diffText = generateDiff(currentContent, newContent);
    
    const diffId = `${filePath}-${Date.now()}`;
    pendingDiffs.set(diffId, {
      filePath,
      oldContent: currentContent,
      newContent,
      applied: false,
    });
    
    return {
      diffId,
      diff: diffText,
    };
  } catch (error) {
    throw new Error(`Failed to prepare edit for ${filePath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function applyEdit(diffId: string): Promise<void> {
  const diff = pendingDiffs.get(diffId);
  
  if (!diff) {
    throw new Error(`Diff ${diffId} not found. It may have already been applied or cancelled.`);
  }
  
  try {
    await writeFile(diff.filePath, diff.newContent);
    diff.applied = true;
    return;
  } catch (error) {
    throw new Error(`Failed to apply edit to ${diff.filePath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export function getPendingDiff(diffId: string): EditDiff | undefined {
  return pendingDiffs.get(diffId);
}

export function getAllPendingDiffs(): EditDiff[] {
  return Array.from(pendingDiffs.values()).filter((d) => !d.applied);
}

export function clearPendingDiffs(): void {
  pendingDiffs.clear();
}

