/*
 * Copyright (c) 2025 Bytedance, Inc. and its affiliates.
 * SPDX-License-Identifier: Apache-2.0
 */

import { OpenAICompatibleProvider } from './OpenAICompatibleProvider';
import { ModelProviderConfig } from './IModelProvider';

/**
 * Provider for OpenAI models
 */
export class OpenAIProvider extends OpenAICompatibleProvider {
  constructor(config: ModelProviderConfig) {
    super(config);
    this.name = 'OpenAI';
  }
}