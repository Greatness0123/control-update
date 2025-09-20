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
 * Provider for Google Gemini models
 */
export class GeminiProvider extends OpenAICompatibleProvider {
  constructor(config: ModelProviderConfig) {
    super(config);
    this.name = 'Gemini';
  }

  /**
   * Override the invokeModelProvider method to handle Gemini-specific API requirements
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

    // Create OpenAI client with Gemini-specific configuration
    const openai = new OpenAI({
      maxRetries: 0,
      baseURL,
      apiKey,
      defaultQuery: { key: apiKey },
      defaultHeaders: {
        'Content-Type': 'application/json',
        ...headers,
      },
    });

    const startTime = Date.now();

    try {
      // Transform OpenAI format messages to Gemini format
      const geminiMessages = this.transformMessagesToGeminiFormat(messages);

      // Gemini API expects a specific format
      const geminiParams = {
        model,
        contents: geminiMessages,
        generationConfig: {
          maxOutputTokens: max_tokens,
          temperature,
          topP: top_p,
        },
      };

      logger.info(`[GeminiProvider] Sending request to ${baseURL} for model ${model}`);

      // Call the Gemini API directly using fetch since the OpenAI client doesn't support Gemini's format
      const response = await fetch(`${baseURL}/models/${model}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify(geminiParams),
        signal: options.signal,
      });

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      
      // Extract the text from the Gemini response
      const prediction = result.candidates?.[0]?.content?.parts?.[0]?.text || '';

      return {
        prediction,
        costTime: Date.now() - startTime,
        // Gemini doesn't provide token usage information
        costTokens: 0,
      };
    } catch (error) {
      logger.error('[GeminiProvider] Error:', error);
      throw error;
    }
  }

  /**
   * Transform OpenAI format messages to Gemini format
   * @param messages OpenAI format messages
   * @returns Gemini format messages
   */
  private transformMessagesToGeminiFormat(messages: any[]): any[] {
    const geminiMessages = [];
    
    for (const message of messages) {
      const role = message.role === 'user' ? 'user' : 'model';
      
      // Handle text-only messages
      if (typeof message.content === 'string') {
        geminiMessages.push({
          role,
          parts: [{ text: message.content }]
        });
        continue;
      }
      
      // Handle messages with mixed content (text and images)
      if (Array.isArray(message.content)) {
        const parts = [];
        
        for (const content of message.content) {
          if (content.type === 'text') {
            parts.push({ text: content.text });
          } else if (content.type === 'image_url') {
            // Extract base64 data from image URL
            const base64Data = content.image_url.url.split(',')[1];
            const mimeType = content.image_url.url.split(';')[0].split(':')[1];
            
            parts.push({
              inline_data: {
                mime_type: mimeType,
                data: base64Data
              }
            });
          }
        }
        
        geminiMessages.push({ role, parts });
      }
    }
    
    return geminiMessages;
  }

  /**
   * Example curl command for Gemini API:
   * 
   * ```bash
   * curl -X POST "https://generativelanguage.googleapis.com/v1/models/gemini-pro-vision:generateContent?key=YOUR_API_KEY" \
   *   -H "Content-Type: application/json" \
   *   -d '{
   *     "contents": [
   *       {
   *         "role": "user",
   *         "parts": [
   *           {
   *             "text": "What's in this image?"
   *           },
   *           {
   *             "inline_data": {
   *               "mime_type": "image/jpeg",
   *               "data": "BASE64_ENCODED_IMAGE"
   *             }
   *           }
   *         ]
   *       }
   *     ],
   *     "generationConfig": {
   *       "temperature": 0.7,
   *       "topP": 0.7,
   *       "maxOutputTokens": 1000
   *     }
   *   }'
   * ```
   */
}