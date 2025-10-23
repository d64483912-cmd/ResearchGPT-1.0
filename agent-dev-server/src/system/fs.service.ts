import * as fs from 'fs/promises';
import * as path from 'path';

export class FSService {
  async write(filePath: string, content: string | Buffer): Promise<void> {
    const parentDir = path.dirname(filePath);
    try {
      await this.mkdir(parentDir, { recursive: true });
    } catch (error) {
      console.error(`[FSService] Error creating parent directory ${parentDir}:`, error);
    }
    try {
      await fs.writeFile(filePath, content); 
    } catch (error) {
      console.error(`[FSService] Error writing file ${filePath}:`, error);
    }
  }

  async mkdir(dirPath: string, options?: { recursive?: boolean }): Promise<void> {
    await fs.mkdir(dirPath, options);
  }

  async exists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}
