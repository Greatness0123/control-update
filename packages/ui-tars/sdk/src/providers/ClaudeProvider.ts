/*
 * Copyright (c) 2025 Bytedance, Inc. and its affiliates.
 * SPDX-License-Identifier: Apache-2.0
 */

import OpenAI from 'openai';
import { UITarsModelVersion } from '@ui-tars/shared/types';
import { useContext } from '../context/useContext';
import { OpenAICompatibleProvider } from './OpenAICompatibleProvider';
import { ModelProviderConfig } from './IModelProvider';

/**
 * Provider for Anthropic Claude models
 */
export class ClaudeProvider extends OpenAICompatibleProvider {
  constructor(config: ModelProviderConfig) {
    super(config);
    this.name = 'Claude';
  }

  /**
   * Override the invokeModelProvider method to handle Claude-specific API requirements
   */
  protected async invokeModelProvider(
    uiTarsVersion: UITarsModelVersion = UITarsModelVersion.V1_0,
    params: {
      messages: Array<any>;
      previousResponseId?: string;
    },
    options: {
      signal?: AbortSignal;
    },
    headers?: Record<string, string>
  ): Promise<{
    prediction: string;
    costTime?: number;
    costTokens?: number;
    responseId?: string;
  }> {
    const { logger } = useContext();
    const { messages } = params;
    const {
      baseURL,
      apiKey,
      model,
    } = this.config;

    // Default values based on model version
    const max_tokens = uiTarsVersion == UITarsModelVersion.V1_5 ? 65535 : 1000;
    const temperature = 0;
    const top_p = 0.7;

    // Create OpenAI client with Claude-specific configuration
    const openai = new OpenAI({
      maxRetries: 0,
      baseURL,
      apiKey,
      defaultHeaders: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        ...headers,
      },
    });

    const startTime = Date.now();

    try {
      // Claude API expects a specific format
      const claudeParams = {
        model,
        messages,
        stream: false,
        max_tokens,
        temperature,
        top_p,
      };

      logger.info(`[ClaudeProvider] Sending request to ${baseURL} for model ${model}`);

      // Call the Claude API
      const result = await openai.chat.completions.create(
        claudeParams,
        {
          ...options,
          timeout: 1000 * 30,
        }
      );

      return {
        prediction: result.choices?.[0]?.message?.content ?? '',
        costTime: Date.now() - startTime,
        costTokens: result.usage?.total_tokens ?? 0,
      };
    } catch (error) {
      logger.error('[ClaudeProvider] Error:', error);
      throw error;
    }
  }

  /**
   * Example curl command for Claude API:
   * 
   * ```bash
   * curl -X POST "https://api.anthropic.com/v1/messages" \
   *   -H "Content-Type: application/json" \
   *   -H "x-api-key: YOUR_API_KEY" \
   *   -H "anthropic-version: 2023-06-01" \
   *   -d '{
   *     "model": "claude-3-opus-20240229",
   *     "messages": [
   *       {
   *         "role": "user",
   *         "content": [
   *           {
   *             "type": "text",
   *             "text": "What's in this image?"
   *           },
   *           {
   *             "type": "image",
   *             "source": {
   *               "type": "base64",
   *               "media_type": "image/jpeg",
   *               "data": "..."
   *             }
   *           }
   *         ]
   *       }
   *     ],
   *     "max_tokens": 1000
   *   }'
   * ```
   */
}