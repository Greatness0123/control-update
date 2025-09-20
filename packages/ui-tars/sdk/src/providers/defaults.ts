/*
 * Copyright (c) 2025 Bytedance, Inc. and its affiliates.
 * SPDX-License-Identifier: Apache-2.0
 */

import { ProviderType } from './ProviderFactory';

/**
 * Default configuration for providers
 */
export interface ProviderDefaults {
  id: string;
  name: string;
  baseURL: string;
  defaultModel: string;
  supportsResponsesApi: boolean;
  recommended: boolean;
}

/**
 * Default configuration for all providers
 */
export const PROVIDER_DEFAULTS: Record<string, ProviderDefaults> = {
  [ProviderType.UITars]: {
    id: ProviderType.UITars,
    name: 'UI-TARS',
    baseURL: '',
    defaultModel: '',
    supportsResponsesApi: false,
    recommended: true,
  },
  [ProviderType.OpenAI]: {
    id: ProviderType.OpenAI,
    name: 'OpenAI',
    baseURL: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4-vision-preview',
    supportsResponsesApi: true,
    recommended: true,
  },
  [ProviderType.Claude]: {
    id: ProviderType.Claude,
    name: 'Claude',
    baseURL: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-opus-20240229',
    supportsResponsesApi: false,
    recommended: true,
  },
  [ProviderType.Gemini]: {
    id: ProviderType.Gemini,
    name: 'Google Gemini',
    baseURL: 'https://generativelanguage.googleapis.com/v1',
    defaultModel: 'gemini-pro-vision',
    supportsResponsesApi: false,
    recommended: true,
  },
  [ProviderType.Qwen]: {
    id: ProviderType.Qwen,
    name: 'Alibaba Qwen',
    baseURL: 'https://dashscope.aliyuncs.com/api/v1',
    defaultModel: 'qwen-vl-plus',
    supportsResponsesApi: false,
    recommended: true,
  },
};

/**
 * Get default configuration for a provider
 * @param providerId Provider ID
 * @returns Provider default configuration
 */
export function getProviderDefaults(providerId: string): ProviderDefaults {
  return PROVIDER_DEFAULTS[providerId] || PROVIDER_DEFAULTS[ProviderType.UITars];
}