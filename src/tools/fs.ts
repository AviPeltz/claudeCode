import fs from 'fs/promises';
import path from 'path';
import { existsSync } from 'fs';

export interface FileInfo {
  name: string;
  path: string;
  isDirectory: boolean;
}

export async function readFile(filePath: string): Promise<string> {
  try {
    const absolutePath = path.resolve(process.cwd(), filePath);
    const content = await fs.readFile(absolutePath, 'utf-8');
    return content;
  } catch (error) {
    throw new Error(`Failed to read file ${filePath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function writeFile(filePath: string, content: string): Promise<void> {
  try {
    const absolutePath = path.resolve(process.cwd(), filePath);
    const dir = path.dirname(absolutePath);
    
    // Create directory if it doesn't exist
    if (!existsSync(dir)) {
      await fs.mkdir(dir, { recursive: true });
    }
    
    await fs.writeFile(absolutePath, content, 'utf-8');
  } catch (error) {
    throw new Error(`Failed to write file ${filePath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function listDirectory(dirPath: string = '.'): Promise<FileInfo[]> {
  try {
    const absolutePath = path.resolve(process.cwd(), dirPath);
    const entries = await fs.readdir(absolutePath, { withFileTypes: true });
    
    return entries.map((entry) => ({
      name: entry.name,
      path: path.join(dirPath, entry.name),
      isDirectory: entry.isDirectory(),
    }));
  } catch (error) {
    throw new Error(`Failed to list directory ${dirPath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function searchFiles(pattern: string, dirPath: string = '.'): Promise<string[]> {
  const results: string[] = [];
  const regex = new RegExp(pattern);
  
  async function search(currentPath: string): Promise<void> {
    try {
      const entries = await fs.readdir(currentPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);
        const relativePath = path.relative(process.cwd(), fullPath);
        
        // Skip node_modules and hidden directories
        if (entry.name === 'node_modules' || entry.name.startsWith('.')) {
          continue;
        }
        
        if (entry.isDirectory()) {
          await search(fullPath);
        } else if (regex.test(entry.name)) {
          results.push(relativePath);
        }
      }
    } catch (error) {
      // Skip directories we can't read
    }
  }
  
  const absolutePath = path.resolve(process.cwd(), dirPath);
  await search(absolutePath);
  
  return results;
}

export async function fileExists(filePath: string): Promise<boolean> {
  try {
    const absolutePath = path.resolve(process.cwd(), filePath);
    await fs.access(absolutePath);
    return true;
  } catch {
    return false;
  }
}

