/**
 * Splits text into chunks to avoid passing limits to LLM
 * @param {string} text 
 * @param {number} maxChars 
 * @returns {string[]} chunks
 */
function chunkText(text, maxChars = 4000) {
  if (!text) return [];

  const chunks = [];
  let currentChunk = '';
  // Split by paragraphs to avoid breaking sentences
  const paragraphs = text.split('\n\n');

  for (const para of paragraphs) {
    if ((currentChunk.length + para.length) > maxChars) {
      if (currentChunk.trim().length > 0) {
        chunks.push(currentChunk.trim());
      }
      currentChunk = para + '\n\n';
    } else {
      currentChunk += para + '\n\n';
    }
  }

  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }

  // Fallback: If a single paragraph is too large, split it by characters
  const safeChunks = [];
  for (const chunk of chunks) {
    if (chunk.length > maxChars) {
      for (let i = 0; i < chunk.length; i += maxChars) {
        safeChunks.push(chunk.substring(i, i + maxChars));
      }
    } else {
      safeChunks.push(chunk);
    }
  }

  return safeChunks;
}

module.exports = {
  chunkText
};
