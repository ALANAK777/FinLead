/**
 * Environment Configuration
 * Handles different environments: development, preview, production
 * 
 * IMPORTANT: In Expo SDK 54+, environment variables must use the EXPO_PUBLIC_ prefix
 * to be accessible at runtime. The @env module is deprecated.
 */

// Environment detection - provide safe defaults
const ENV = process.env.NODE_ENV || 'development';
const IS_DEV = ENV === 'development';
const IS_PREVIEW = ENV === 'preview';
const IS_PRODUCTION = ENV === 'production';

// Safe defaults to prevent crashes
const SAFE_DEFAULTS = {
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
  GEMINI_API_KEY: '',
  GOOGLE_SPEECH_API_KEY: '',
};

// Environment-specific configuration
const config = {
  development: {
    SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL || SAFE_DEFAULTS.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || SAFE_DEFAULTS.SUPABASE_ANON_KEY,
    GEMINI_API_KEY: process.env.EXPO_PUBLIC_GEMINI_API_KEY || SAFE_DEFAULTS.GEMINI_API_KEY,
    GOOGLE_SPEECH_API_KEY: process.env.EXPO_PUBLIC_GOOGLE_SPEECH_API_KEY || SAFE_DEFAULTS.GOOGLE_SPEECH_API_KEY,
    API_TIMEOUT: 10000,
    DEBUG: true,
  },
  preview: {
    SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL || SAFE_DEFAULTS.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || SAFE_DEFAULTS.SUPABASE_ANON_KEY,
    GEMINI_API_KEY: process.env.EXPO_PUBLIC_GEMINI_API_KEY || SAFE_DEFAULTS.GEMINI_API_KEY,
    GOOGLE_SPEECH_API_KEY: process.env.EXPO_PUBLIC_GOOGLE_SPEECH_API_KEY || SAFE_DEFAULTS.GOOGLE_SPEECH_API_KEY,
    API_TIMEOUT: 15000,
    DEBUG: true,
  },
  production: {
    SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL || SAFE_DEFAULTS.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || SAFE_DEFAULTS.SUPABASE_ANON_KEY,
    GEMINI_API_KEY: process.env.EXPO_PUBLIC_GEMINI_API_KEY || SAFE_DEFAULTS.GEMINI_API_KEY,
    GOOGLE_SPEECH_API_KEY: process.env.EXPO_PUBLIC_GOOGLE_SPEECH_API_KEY || SAFE_DEFAULTS.GOOGLE_SPEECH_API_KEY,
    API_TIMEOUT: 20000,
    DEBUG: false,
  }
};

// Get current environment config
const currentConfig = config[ENV] || config.development;

// Validation - only warn, never throw
const requiredKeys = ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'GEMINI_API_KEY'];
const missingKeys = requiredKeys.filter(key => !currentConfig[key]);

if (missingKeys.length > 0) {
  console.warn(`⚠️ Missing environment variables: ${missingKeys.join(', ')}`);
  if (IS_DEV) {
    console.warn('The app may not function correctly without these values.');
  }
}

// Export configuration
export const Environment = {
  ...currentConfig,
  ENV,
  IS_DEV,
  IS_PREVIEW,
  IS_PRODUCTION,
};

// Log current environment (only in development)
if (IS_DEV) {
  console.log(`🌍 Environment: ${ENV}`);
  console.log(`🔑 Using Supabase URL: ${currentConfig.SUPABASE_URL ? '✅ Set' : '❌ Missing'}`);
  console.log(`🔑 Using Gemini API: ${currentConfig.GEMINI_API_KEY ? '✅ Set' : '❌ Missing'}`);
}

export default Environment;