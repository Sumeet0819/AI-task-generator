const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse-new');
const mammoth = require('mammoth');
const Tesseract = require('tesseract.js');

/**
 * Extracts text from the given file based on its extension/mimetype.
 * @param {Object} file - The file object from multer
 * @returns {Promise<string>} - Extracted text
 */
async function parseFile(file) {
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (['.txt', '.csv'].includes(ext)) {
    return fs.readFileSync(file.path, 'utf8');
  } 
  
  if (ext === '.pdf') {
    const dataBuffer = fs.readFileSync(file.path);
    const data = await pdfParse(dataBuffer);
    return data.text;
  }
  
  if (ext === '.docx') {
    const result = await mammoth.extractRawText({ path: file.path });
    return result.value;
  }
  
  if (['.png', '.jpg', '.jpeg'].includes(ext)) {
    // Basic OCR
    const { data } = await Tesseract.recognize(file.path, 'eng');
    return data.text;
  }
  
  throw new Error('FILE_NOT_SUPPORTED');
}

module.exports = {
  parseFile
};
