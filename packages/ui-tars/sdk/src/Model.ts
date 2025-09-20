/*
 * Copyright (c) 2025 Bytedance, Inc. and its affiliates.
 * SPDX-License-Identifier: Apache-2.0
 */
import OpenAI, { type ClientOptions } from 'openai';
import {
  type ChatCompletionCreateParamsNonStreaming,
  type ChatCompletionCreateParamsBase,
  type ChatCompletionMessageParam,
} from 'openai/resources/chat/completions';
import { actionParser } from '@ui-tars/action-parser';

import { useContext } from './context/useContext';
import { Model, type InvokeParams, type InvokeOutput } from './types';

import {
  preprocessResizeImage,
  convertToOpenAIMessages,
  convertToResponseApiInput,
  isMessageImage,
} from './utils';
import { DEFAULT_FACTORS } from './constants';
import {
  UITarsModelVersion,
  MAX_PIXELS_V1_0,
  MAX_PIXELS_V1_5,
  MAX_PIXELS_DOUBAO,
} from '@ui-tars/shared/types';
import type {
  ResponseCreateParamsNonStreaming,
  ResponseInputItem,
} from 'openai/resources/responses/responses';

import { 
  IModelProvider, 
  ModelProviderConfig,
  ProviderType,
  createProvider,
  initializeProviders,
} from './providers';

type OpenAIChatCompletionCreateParams = Omit<ClientOptions, 'maxRetries'> &
  Pick<
    ChatCompletionCreateParamsBase,
    'model' | 'max_tokens' | 'temperature' | 'top_p'
  >;

export interface UITarsModelConfig extends OpenAIChatCompletionCreateParams {
  /** Whether to use OpenAI Response API instead of Chat Completions API */
  useResponsesApi?: boolean;
  /** Provider type */
  provider?: string;
}

export interface ThinkingVisionProModelConfig
  extends ChatCompletionCreateParamsNonStreaming {
  thinking?: {
    type: 'enabled' | 'disabled';
  };
}

// Initialize providers when this module is loaded
initializeProviders();

export class UITarsModel extends Model {
  private modelProvider: IModelProvider;

  constructor(protected readonly modelConfig: UITarsModelConfig) {
    super();
    
    // Create provider based on configuration
    const providerType = modelConfig.provider || ProviderType.UITars;
    
    this.modelProvider = createProvider(providerType, {
      baseURL: modelConfig.baseURL,
      apiKey: modelConfig.apiKey,
      model: modelConfig.model,
      useResponsesApi: modelConfig.useResponsesApi,
    });
  }

  get useResponsesApi(): boolean {
    return this.modelConfig.useResponsesApi ?? false;
  }

  /** [widthFactor, heightFactor] */
  get factors(): [number, number] {
    return this.modelProvider.getFactors();
  }

  get modelName(): string {
    return this.modelProvider.getModelName();
  }

  /**
   * reset the model state
   */
  reset() {
    this.modelProvider.reset();
  }

  /**
   * call real LLM / VLM Model
   * @param params
   * @param options
   * @returns
   */
  async invoke(params: InvokeParams): Promise<InvokeOutput> {
    return this.modelProvider.invoke(params);
  }
}