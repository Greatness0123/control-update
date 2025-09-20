/*
 * Copyright (c) 2025 Bytedance, Inc. and its affiliates.
 * SPDX-License-Identifier: Apache-2.0
 */

import OpenAI from 'openai';
import { actionParser } from '@ui-tars/action-parser';
import { UITarsModelVersion } from '@ui-tars/shared/types';
import { MAX_PIXELS_V1_0, MAX_PIXELS_V1_5, MAX_PIXELS_DOUBAO } from '@ui-tars/shared/types';

import { useContext } from '../context/useContext';
import { InvokeParams, InvokeOutput } from '../types';
import { DEFAULT_FACTORS } from '../constants';
import { 
  preprocessResizeImage, 
  convertToOpenAIMessages, 
  convertToResponseApiInput, 
  isMessageImage 
} from '../utils';

import { IModelProvider, ModelProviderConfig } from './IModelProvider';

/**
 * Base class for OpenAI-compatible model providers
 */
export class OpenAICompatibleProvider implements IModelProvider {
  public name: string = 'OpenAI Compatible';
  protected config: ModelProviderConfig;
  private headImageContext: {
    messageIndex: number;
    responseIds: string[];
  } | null = null;

  constructor(config: ModelProviderConfig) {
    this.config = config;
  }

  /**
   * Get the model name
   * @returns Model name
   */
  getModelName(): string {
    return this.config.model || 'unknown';
  }

  /**
   * Get the model factors for scaling
   * @returns [widthFactor, heightFactor]
   */
  getFactors(): [number, number] {
    return DEFAULT_FACTORS;
  }

  /**
   * Reset the model state
   */
  reset(): void {
    this.headImageContext = null;
  }

  /**
   * Invoke the model with the given parameters
   * @param params Parameters for the model invocation
   * @returns Model output
   */
  async invoke(params: InvokeParams): Promise<InvokeOutput> {
    const {
      conversations,
      images,
      screenContext,
      scaleFactor,
      uiTarsVersion,
      headers,
      previousResponseId,
    } = params;
    const { logger, signal } = useContext();

    logger?.info(
      `[${this.name}] invoke: screenContext=${JSON.stringify(screenContext)}, scaleFactor=${scaleFactor}, uiTarsVersion=${uiTarsVersion}, useResponsesApi=${this.config.useResponsesApi}`
    );

    const maxPixels =
      uiTarsVersion === UITarsModelVersion.V1_5
        ? MAX_PIXELS_V1_5
        : uiTarsVersion === UITarsModelVersion.DOUBAO_1_5_15B ||
          uiTarsVersion === UITarsModelVersion.DOUBAO_1_5_20B
          ? MAX_PIXELS_DOUBAO
          : MAX_PIXELS_V1_0;
    const compressedImages = await Promise.all(
      images.map((image) => preprocessResizeImage(image, maxPixels))
    );

    const messages = convertToOpenAIMessages({
      conversations,
      images: compressedImages,
    });

    const startTime = Date.now();
    const result = await this.invokeModelProvider(
      uiTarsVersion,
      {
        messages,
        previousResponseId,
      },
      {
        signal,
      },
      headers
    )
      .catch((e) => {
        logger?.error(`[${this.name}] error`, e);
        throw e;
      })
      .finally(() => {
        logger?.info(`[${this.name} cost]: ${Date.now() - startTime}ms`);
      });

    if (!result.prediction) {
      const err = new Error();
      err.name = 'vlm response error';
      err.stack = JSON.stringify(result) ?? 'no message';
      logger?.error(err);
      throw err;
    }

    const { prediction, costTime, costTokens, responseId } = result;

    try {
      const { parsed: parsedPredictions } = actionParser({
        prediction,
        factor: this.getFactors(),
        screenContext,
        scaleFactor,
        modelVer: uiTarsVersion,
      });
      return {
        prediction,
        parsedPredictions,
        costTime,
        costTokens,
        responseId,
      };
    } catch (error) {
      logger?.error(`[${this.name}] error`, error);
      return {
        prediction,
        parsedPredictions: [],
        responseId,
      };
    }
  }

  /**
   * Invoke the model provider
   * @param uiTarsVersion UI-TARS model version
   * @param params Parameters for the model invocation
   * @param options Options for the model invocation
   * @param headers Additional headers to include in the request
   * @returns Model output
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
    const { messages, previousResponseId } = params;
    const {
      baseURL,
      apiKey,
      model,
      params: additionalParams,
    } = this.config;

    // Default values based on model version
    const max_tokens = uiTarsVersion == UITarsModelVersion.V1_5 ? 65535 : 1000;
    const temperature = 0;
    const top_p = 0.7;

    const openai = new OpenAI({
      maxRetries: 0,
      baseURL,
      apiKey,
    });

    const createCompletionParams = {
      model,
      messages,
      stream: false,
      seed: null,
      stop: null,
      frequency_penalty: null,
      presence_penalty: null,
      max_tokens,
      temperature,
      top_p,
      ...additionalParams,
    };

    const startTime = Date.now();

    if (this.config.useResponsesApi) {
      return this.invokeWithResponsesApi(
        openai,
        createCompletionParams,
        messages,
        previousResponseId,
        options,
        headers,
        startTime
      );
    } else {
      return this.invokeWithChatCompletions(
        openai,
        createCompletionParams,
        options,
        headers,
        startTime
      );
    }
  }

  /**
   * Invoke the model using the OpenAI Responses API
   */
  private async invokeWithResponsesApi(
    openai: OpenAI,
    createCompletionParams: any,
    messages: Array<any>,
    previousResponseId?: string,
    options?: {
      signal?: AbortSignal;
    },
    headers?: Record<string, string>,
    startTime: number = Date.now()
  ): Promise<{
    prediction: string;
    costTime?: number;
    costTokens?: number;
    responseId?: string;
  }> {
    const { logger } = useContext();
    const { model, temperature, top_p, max_tokens } = createCompletionParams;

    const lastAssistantIndex = messages.findLastIndex(
      (c) => c.role === 'assistant'
    );
    logger.info('[ResponseAPI] lastAssistantIndex: ', lastAssistantIndex);
    
    // incremental messages
    const inputs = convertToResponseApiInput(
      lastAssistantIndex > -1
        ? messages.slice(lastAssistantIndex + 1)
        : messages
    );

    // find the first image message
    const headImageMessageIndex = messages.findIndex(isMessageImage);
    if (
      this.headImageContext?.responseIds.length &&
      this.headImageContext?.messageIndex !== headImageMessageIndex
    ) {
      // The image window has slid. Delete the first image message.
      logger.info(
        '[ResponseAPI] should [delete]: ',
        this.headImageContext,
        'headImageMessageIndex',
        headImageMessageIndex
      );
      const headImageResponseId = this.headImageContext.responseIds.shift();

      if (headImageResponseId) {
        const deletedResponse = await openai.responses.delete(
          headImageResponseId,
          {
            headers,
          }
        );
        logger.info(
          '[ResponseAPI] [deletedResponse]: ',
          headImageResponseId,
          deletedResponse
        );
      }
    }

    let result;
    let responseId = previousResponseId;
    for (const input of inputs) {
      const truncated = JSON.stringify(
        [input],
        (key, value) => {
          if (typeof value === 'string' && value.startsWith('data:image/')) {
            return value.slice(0, 50) + '...[truncated]';
          }
          return value;
        },
        2
      );
      const responseParams = {
        input: [input],
        model,
        temperature,
        top_p,
        stream: false,
        max_output_tokens: max_tokens,
        ...(responseId && {
          previous_response_id: responseId,
        }),
        // @ts-expect-error
        thinking: {
          type: 'disabled',
        },
      };
      logger.info(
        '[ResponseAPI] [input]: ',
        truncated,
        'previous_response_id',
        responseParams?.previous_response_id,
        'headImageMessageIndex',
        headImageMessageIndex
      );

      result = await openai.responses.create(responseParams, {
        ...options,
        timeout: 1000 * 30,
        headers,
      });
      logger.info('[ResponseAPI] [result]: ', result);
      responseId = result?.id;
      logger.info('[ResponseAPI] [responseId]: ', responseId);

      // head image changed
      if (responseId && isMessageImage(input)) {
        this.headImageContext = {
          messageIndex: headImageMessageIndex,
          responseIds: [
            ...(this.headImageContext?.responseIds || []),
            responseId,
          ],
        };
      }

      logger.info(
        '[ResponseAPI] [headImageContext]: ',
        this.headImageContext
      );
    }

    return {
      prediction: result?.output_text ?? '',
      costTime: Date.now() - startTime,
      costTokens: result?.usage?.total_tokens ?? 0,
      responseId,
    };
  }

  /**
   * Invoke the model using the OpenAI Chat Completions API
   */
  private async invokeWithChatCompletions(
    openai: OpenAI,
    createCompletionParams: any,
    options?: {
      signal?: AbortSignal;
    },
    headers?: Record<string, string>,
    startTime: number = Date.now()
  ): Promise<{
    prediction: string;
    costTime?: number;
    costTokens?: number;
  }> {
    // Add thinking parameter for models that support it
    const createCompletionParamsWithThinking = {
      ...createCompletionParams,
      thinking: {
        type: 'disabled',
      },
    };

    const result = await openai.chat.completions.create(
      createCompletionParamsWithThinking,
      {
        ...options,
        timeout: 1000 * 30,
        headers,
      }
    );

    return {
      prediction: result.choices?.[0]?.message?.content ?? '',
      costTime: Date.now() - startTime,
      costTokens: result.usage?.total_tokens ?? 0,
    };
  }
}