/*
 * Copyright (c) 2025 Bytedance, Inc. and its affiliates.
 * SPDX-License-Identifier: Apache-2.0
 */

import { IModelProvider } from './IModelProvider';

/**
 * Registry for model providers
 * Manages the creation and retrieval of model providers
 */
export class ProviderRegistry {
  private static providers: Map<string, () => IModelProvider> = new Map();
  private static instances: Map<string, IModelProvider> = new Map();

  /**
   * Register a provider factory
   * @param id Provider ID
   * @param factory Factory function to create the provider
   */
  static register(id: string, factory: () => IModelProvider): void {
    this.providers.set(id, factory);
  }

  /**
   * Get a provider instance
   * @param id Provider ID
   * @returns Provider instance or undefined if not found
   */
  static get(id: string): IModelProvider | undefined {
    // Return existing instance if available
    if (this.instances.has(id)) {
      return this.instances.get(id);
    }

    // Create new instance if factory exists
    const factory = this.providers.get(id);
    if (factory) {
      const instance = factory();
      this.instances.set(id, instance);
      return instance;
    }

    return undefined;
  }

  /**
   * Check if a provider is registered
   * @param id Provider ID
   * @returns True if provider is registered
   */
  static has(id: string): boolean {
    return this.providers.has(id);
  }

  /**
   * Get all registered provider IDs
   * @returns Array of provider IDs
   */
  static getProviderIds(): string[] {
    return Array.from(this.providers.keys());
  }

  /**
   * Clear all provider instances
   * This does not remove the registered factories
   */
  static clearInstances(): void {
    this.instances.clear();
  }
}