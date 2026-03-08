const fs = require('fs');

/**
 * Helper to delete a file from the filesystem.
 * @param {string} filePath 
 */
function cleanupFile(filePath) {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.error(`Failed to delete file ${filePath}: ${err.message}`);
    }
  }
}

module.exports = {
  cleanupFile
};
