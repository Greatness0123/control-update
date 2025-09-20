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
 * Provider for Alibaba Qwen models
 */
export class QwenProvider extends OpenAICompatibleProvider {
  constructor(config: ModelProviderConfig) {
    super(config);
    this.name = 'Qwen';
  }

  /**
   * Override the invokeModelProvider method to handle Qwen-specific API requirements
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

    // Create OpenAI client with Qwen-specific configuration
    const openai = new OpenAI({
      maxRetries: 0,
      baseURL,
      apiKey,
      defaultHeaders: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        ...headers,
      },
    });

    const startTime = Date.now();

    try {
      // Qwen API expects a specific format
      const qwenParams = {
        model,
        messages,
        stream: false,
        max_tokens,
        temperature,
        top_p,
        // Qwen-specific parameters
        result_format: 'message',
      };

      logger.info(`[QwenProvider] Sending request to ${baseURL} for model ${model}`);

      // Call the Qwen API
      const result = await openai.chat.completions.create(
        qwenParams as any,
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
      logger.error('[QwenProvider] Error:', error);
      throw error;
    }
  }

  /**
   * Example curl command for Qwen API:
   * 
   * ```bash
   * curl -X POST "https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation" \
   *   -H "Content-Type: application/json" \
   *   -H "Authorization: Bearer YOUR_API_KEY" \
   *   -d '{
   *     "model": "qwen-vl-plus",
   *     "input": {
   *       "messages": [
   *         {
   *           "role": "user",
   *           "content": [
   *             {
   *               "text": "What's in this image?"
   *             },
   *             {
   *               "image": "data:image/jpeg;base64,..."
   *             }
   *           ]
   *         }
   *       ]
   *     },
   *     "parameters": {
   *       "result_format": "message",
   *       "temperature": 0.7,
   *       "top_p": 0.7,
   *       "max_tokens": 1500
   *     }
   *   }'
   * ```
   */
}