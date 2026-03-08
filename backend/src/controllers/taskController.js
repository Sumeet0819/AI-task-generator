const parserService = require('../services/parserService');
const chunkService = require('../services/chunkService');
const geminiService = require('../services/geminiService');
const { cleanupFile } = require('../utils/fileHelper');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function generateTasks(req, res) {
  const file = req.file;
  const { domain, task_type, instructions, additional_context } = req.body;

  if (!file) {
    return res.status(400).json({ error: 'FILE_MISSING' });
  }

  try {
    // 1. Parse File
    const text = await parserService.parseFile(file);
    if (!text || text.trim() === '') {
       cleanupFile(file.path);
       return res.status(400).json({ error: 'DOCUMENT_EMPTY' });
    }

    // 2. Chunking
    const chunks = chunkService.chunkText(text, 4000);
    const allTasks = [];
    const MAX_TASKS = 15;

    // 3. AI Processing
    for (const chunk of chunks) {
      const remainingLimit = MAX_TASKS - allTasks.length;
      if (remainingLimit <= 0) break;

      const generatedTasks = await geminiService.generateTasksFromChunk(chunk, {
        domain,
        task_type,
        instructions,
        additional_context,
        limit: remainingLimit
      });
      allTasks.push(...generatedTasks);
    }

    // Basic Deduplication by title
    const uniqueTasks = [];
    const titles = new Set();
    for (const task of allTasks) {
      if (!titles.has(task.title)) {
        uniqueTasks.push(task);
        titles.add(task.title);
      }
    }

    // 4. Save to Database (Optional: Can be done in background if responses need to be fast)
    const savedTasks = [];
    for (const task of uniqueTasks) {
       const saved = await prisma.task.create({
         data: {
           title: task.title,
           description: String(task.description || ''),
           priority: String(task.priority || ''),
           sourceFile: file.originalname,
           domain: domain || null,
           taskType: task_type || null
         }
       });
       savedTasks.push({
         id: saved.id,
         ...task
       });
    }

    // 5. Cleanup & Respond
    cleanupFile(file.path);
    return res.json({ tasks: savedTasks });

  } catch (err) {
    cleanupFile(file?.path);
    console.error('Error generating tasks:', err);
    
    if (err.message === 'FILE_NOT_SUPPORTED') {
      return res.status(415).json({ error: err.message });
    }
    
    if (err.message === 'AI_PROCESSING_ERROR') {
      return res.status(502).json({ error: err.message });
    }
    
    res.status(500).json({ error: 'PROCESSING_FAILURE', details: err.message });
  }
}

module.exports = {
  generateTasks
};
