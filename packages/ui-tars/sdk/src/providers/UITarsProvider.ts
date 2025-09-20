/*
 * Copyright (c) 2025 Bytedance, Inc. and its affiliates.
 * SPDX-License-Identifier: Apache-2.0
 */

import { OpenAICompatibleProvider } from './OpenAICompatibleProvider';
import { ModelProviderConfig } from './IModelProvider';

/**
 * Provider for UI-TARS models
 * This is a wrapper around the OpenAICompatibleProvider for UI-TARS models
 */
export class UITarsProvider extends OpenAICompatibleProvider {
  constructor(config: ModelProviderConfig) {
    super(config);
    this.name = 'UI-TARS';
  }
}