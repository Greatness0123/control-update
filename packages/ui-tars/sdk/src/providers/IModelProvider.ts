/*
 * Copyright (c) 2025 Bytedance, Inc. and its affiliates.
 * SPDX-License-Identifier: Apache-2.0
 */

import { InvokeParams, InvokeOutput } from '../types';

/**
 * Interface for model providers
 * All model providers must implement this interface
 */
export interface IModelProvider {
  /**
   * Provider name
   */
  name: string;

  /**
   * Invoke the model with the given parameters
   * @param params Parameters for the model invocation
   * @returns Model output
   */
  invoke(params: InvokeParams): Promise<InvokeOutput>;

  /**
   * Reset the model state
   */
  reset(): void;

  /**
   * Get the model name
   * @returns Model name
   */
  getModelName(): string;

  /**
   * Get the model factors for scaling
   * @returns [widthFactor, heightFactor]
   */
  getFactors(): [number, number];
}

/**
 * Configuration for model providers
 */
export interface ModelProviderConfig {
  /**
   * Base URL for the API
   */
  baseURL?: string;

  /**
   * API key
   */
  apiKey?: string;

  /**
   * Model name
   */
  model?: string;

  /**
   * Whether to use OpenAI Responses API
   */
  useResponsesApi?: boolean;

  /**
   * Additional headers to include in requests
   */
  headers?: Record<string, string>;

  /**
   * Additional parameters to include in requests
   */
  params?: Record<string, any>;
}