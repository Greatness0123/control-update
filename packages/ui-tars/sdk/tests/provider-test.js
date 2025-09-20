/**
 * Test script for multi-provider integration
 * This script tests the provider adapter system by creating instances of each provider
 * and verifying that they can be properly initialized.
 */

const { 
  initializeProviders, 
  createProvider, 
  getAvailableProviders,
  ProviderType 
} = require('../dist/providers');

// Initialize providers
initializeProviders();

// Get all available providers
const providers = getAvailableProviders();
console.log('Available providers:', providers.map(p => p.name).join(', '));

// Test creating each provider
const testProviders = async () => {
  // Test UI-TARS provider
  try {
    const uiTarsProvider = createProvider(ProviderType.UITars, {
      baseURL: 'https://example.com/api',
      apiKey: 'test-key',
      model: 'ui-tars-model',
    });
    console.log('UI-TARS provider created successfully:', uiTarsProvider.name);
  } catch (error) {
    console.error('Failed to create UI-TARS provider:', error);
  }

  // Test OpenAI provider
  try {
    const openaiProvider = createProvider(ProviderType.OpenAI, {
      baseURL: 'https://api.openai.com/v1',
      apiKey: 'test-key',
      model: 'gpt-4-vision-preview',
    });
    console.log('OpenAI provider created successfully:', openaiProvider.name);
  } catch (error) {
    console.error('Failed to create OpenAI provider:', error);
  }

  // Test Claude provider
  try {
    const claudeProvider = createProvider(ProviderType.Claude, {
      baseURL: 'https://api.anthropic.com/v1',
      apiKey: 'test-key',
      model: 'claude-3-opus-20240229',
    });
    console.log('Claude provider created successfully:', claudeProvider.name);
  } catch (error) {
    console.error('Failed to create Claude provider:', error);
  }

  // Test Gemini provider
  try {
    const geminiProvider = createProvider(ProviderType.Gemini, {
      baseURL: 'https://generativelanguage.googleapis.com/v1',
      apiKey: 'test-key',
      model: 'gemini-pro-vision',
    });
    console.log('Gemini provider created successfully:', geminiProvider.name);
  } catch (error) {
    console.error('Failed to create Gemini provider:', error);
  }

  // Test Qwen provider
  try {
    const qwenProvider = createProvider(ProviderType.Qwen, {
      baseURL: 'https://dashscope.aliyuncs.com/api/v1',
      apiKey: 'test-key',
      model: 'qwen-vl-plus',
    });
    console.log('Qwen provider created successfully:', qwenProvider.name);
  } catch (error) {
    console.error('Failed to create Qwen provider:', error);
  }
};

// Run tests
testProviders().catch(console.error);