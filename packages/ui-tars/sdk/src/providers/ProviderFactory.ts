/*
 * Copyright (c) 2025 Bytedance, Inc. and its affiliates.
 * SPDX-License-Identifier: Apache-2.0
 */

import { IModelProvider, ModelProviderConfig } from './IModelProvider';
import { ProviderRegistry } from './ProviderRegistry';
import { UITarsProvider } from './UITarsProvider';
import { QwenProvider } from './QwenProvider';
import { OpenAIProvider } from './OpenAIProvider';
import { ClaudeProvider } from './ClaudeProvider';
import { GeminiProvider } from './GeminiProvider';
import { PROVIDER_DEFAULTS, getProviderDefaults } from './defaults';

/**
 * Provider types supported by the system
 */
export enum ProviderType {
  UITars = 'ui-tars',
  OpenAI = 'openai',
  Claude = 'claude',
  Gemini = 'gemini',
  Qwen = 'qwen',
}

/**
 * Provider information
 */
export interface ProviderInfo {
  id: string;
  name: string;
  description?: string;
  recommended?: boolean;
}

/**
 * List of available providers with metadata
 */
export const AVAILABLE_PROVIDERS: ProviderInfo[] = Object.values(PROVIDER_DEFAULTS).map(defaults => ({
  id: defaults.id,
  name: defaults.name,
  description: `${defaults.name} API`,
  recommended: defaults.recommended,
}));

/**
 * Initialize all providers in the registry
 */
export function initializeProviders(): void {
  // Register all providers
  ProviderRegistry.register(ProviderType.UITars, () => new UITarsProvider({
    baseURL: '',
    apiKey: '',
    model: '',
  }));
  
  ProviderRegistry.register(ProviderType.OpenAI, () => new OpenAIProvider({
    baseURL: PROVIDER_DEFAULTS[ProviderType.OpenAI].baseURL,
    apiKey: '',
    model: PROVIDER_DEFAULTS[ProviderType.OpenAI].defaultModel,
  }));
  
  ProviderRegistry.register(ProviderType.Claude, () => new ClaudeProvider({
    baseURL: PROVIDER_DEFAULTS[ProviderType.Claude].baseURL,
    apiKey: '',
    model: PROVIDER_DEFAULTS[ProviderType.Claude].defaultModel,
  }));
  
  ProviderRegistry.register(ProviderType.Gemini, () => new GeminiProvider({
    baseURL: PROVIDER_DEFAULTS[ProviderType.Gemini].baseURL,
    apiKey: '',
    model: PROVIDER_DEFAULTS[ProviderType.Gemini].defaultModel,
  }));
  
  ProviderRegistry.register(ProviderType.Qwen, () => new QwenProvider({
    baseURL: PROVIDER_DEFAULTS[ProviderType.Qwen].baseURL,
    apiKey: '',
    model: PROVIDER_DEFAULTS[ProviderType.Qwen].defaultModel,
  }));
}

/**
 * Create a provider instance with the given configuration
 * @param type Provider type
 * @param config Provider configuration
 * @returns Provider instance
 */
export function createProvider(type: string, config: ModelProviderConfig): IModelProvider {
  const provider = ProviderRegistry.get(type);
  
  if (!provider) {
    throw new Error(`Provider ${type} not found`);
  }
  
  // Apply default configuration if needed
  const defaults = getProviderDefaults(type);
  const mergedConfig = {
    baseURL: config.baseURL || defaults.baseURL,
    apiKey: config.apiKey || '',
    model: config.model || defaults.defaultModel,
    useResponsesApi: config.useResponsesApi !== undefined ? config.useResponsesApi : defaults.supportsResponsesApi,
    ...config,
  };
  
  // Update provider configuration
  Object.assign(provider, { config: mergedConfig });
  
  return provider;
}

/**
 * Get provider information by ID
 * @param id Provider ID
 * @returns Provider information or undefined if not found
 */
export function getProviderInfo(id: string): ProviderInfo | undefined {
  return AVAILABLE_PROVIDERS.find(p => p.id === id);
}

/**
 * Get all available providers
 * @returns Array of provider information
 */
export function getAvailableProviders(): ProviderInfo[] {
  return AVAILABLE_PROVIDERS;
}