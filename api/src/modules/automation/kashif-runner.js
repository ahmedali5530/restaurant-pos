'use strict';

const { chatCompletion } = require('../ai/ai.provider');
const { getLimits } = require('../ai/ai.quota');
const logger = require('../../lib/logger');
const { filterReadTools, writeToolDefinitions, executeTool } = require('./kashif-tools');
const { canUseAutomationPrompt, loadAuthorModules } = require('./kashif-permissions');

const MAX_ITERATIONS = 10;
const RUN_TIMEOUT_MS = 90_000;

function parseArgs(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(String(raw));
  } catch {
    return {};
  }
}

function messageText(content) {
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .filter((part) => part && part.type === 'text')
      .map((part) => String(part.text || ''))
      .join('\n')
      .trim();
  }
  return '';
}

async function runKashifPrompt(prompt, options = {}) {
  const trimmed = String(prompt || '').trim();
  if (!trimmed) {
    throw new Error('Prompt is required');
  }
  if (!getLimits().enabled) {
    throw new Error('AI is disabled');
  }

  const allowedModules = Array.isArray(options.allowedModules)
    ? options.allowedModules
    : await loadAuthorModules(options.createdBy);
  if (!canUseAutomationPrompt(allowedModules) && allowedModules.length) {
    throw new Error('Kashif access is required to run a custom prompt');
  }
  if (!allowedModules.length) {
    throw new Error('Rule author permissions are required to run Kashif');
  }

  const includeWrite = Boolean(options.includeWrite);
  const tools = [
    ...filterReadTools(allowedModules),
    ...(includeWrite ? writeToolDefinitions(allowedModules) : []),
  ];

  const messages = [
    {
      role: 'system',
      content: includeWrite
        ? 'You are Kashif, a restaurant operations assistant. You may read reports and propose writes. Do not claim a write was saved. After proposing a write, stop and wait for a manager to confirm. Prefer tool facts over guesses.'
        : 'You are Kashif, a restaurant operations assistant. This is a scheduled automation report. Use the available read tools. Answer with the report text only. Do not propose creating, updating, or deleting any records. Prefer tool facts over guesses.',
    },
    {
      role: 'user',
      content: options.eventFacts
        ? `${trimmed}\n\nTriggering event:\n${options.eventFacts}`
        : trimmed,
    },
  ];

  const started = Date.now();
  for (let i = 0; i < MAX_ITERATIONS; i += 1) {
    if (Date.now() - started > RUN_TIMEOUT_MS) {
      throw new Error('Kashif tool loop timed out');
    }
    const result = await chatCompletion({
      task: 'reporting',
      messages,
      tools,
    });
    const message = result?.choices?.[0]?.message || {};
    const toolCalls = Array.isArray(message.tool_calls) ? message.tool_calls : [];
    if (!toolCalls.length) {
      const answer = messageText(message.content);
      if (!answer) {
        throw new Error('The prompt run returned an empty answer');
      }
      return { type: 'answer', answer };
    }

    messages.push({
      role: 'assistant',
      content: message.content || '',
      tool_calls: toolCalls,
    });

    for (const call of toolCalls) {
      const name = call?.function?.name;
      const args = parseArgs(call?.function?.arguments);
      try {
        const executed = await executeTool(name, args, { allowedModules, includeWrite });
        if (executed && typeof executed === 'object' && executed.proposal) {
          if (!includeWrite) {
            throw new Error('Custom automation prompts are read-only and cannot propose changes');
          }
          return {
            type: 'write_proposal',
            proposal: executed.proposal,
            answer: `Proposed ${executed.proposal.toolName}. Confirm in the inbox to apply it.`,
          };
        }
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: typeof executed === 'string' ? executed : JSON.stringify(executed),
        });
      } catch (error) {
        if (error && error.code === 'WRITE_BLOCKED') {
          throw error;
        }
        const errText = error instanceof Error ? error.message : String(error);
        logger.warn('automation', `Kashif tool ${name} failed`, errText);
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify({ error: errText }),
        });
      }
    }
  }

  throw new Error('Kashif tool loop reached the iteration limit without an answer');
}

module.exports = { runKashifPrompt };
