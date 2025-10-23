const fs = require('fs/promises');
const path = require('path');

class FSService {
  async write(filePath, content) {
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

  async mkdir(dirPath, options) {
    await fs.mkdir(dirPath, options);
  }

  async exists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = { FSService }; 