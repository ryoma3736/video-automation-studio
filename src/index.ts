/**
 * Video Automation Studio - Main Entry Point
 * Export all public APIs
 */

// Types
export * from "./types/index.js";

// Services
export * from "./services/scriptService.js";
export * from "./services/slideService.js";

// Prompts
export * from "./prompts/index.js";

// Validators
export * from "./validators/index.js";

// Utils
export * from "./utils/logger.js";

// API Server
export { default as app, startServer } from "./api/server.js";
