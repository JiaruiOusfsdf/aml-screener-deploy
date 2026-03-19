"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const fs_1 = __importDefault(require("fs"));
const node_cron_1 = __importDefault(require("node-cron"));
const server_1 = __importDefault(require("./server"));
const config_1 = require("./config");
const ofac_service_1 = require("./services/ofac.service");
const blacklist_service_1 = require("./services/blacklist.service");
const logger_1 = __importDefault(require("./utils/logger"));
async function bootstrap() {
    fs_1.default.mkdirSync('./data', { recursive: true });
    fs_1.default.mkdirSync('./logs', { recursive: true });
    logger_1.default.info('========================================');
    logger_1.default.info('   AML Screener v1.0 — Solana / USDC   ');
    logger_1.default.info('========================================');
    if (!config_1.config.helius.apiKey) {
        logger_1.default.warn('⚠  HELIUS_API_KEY not set — transaction analysis will be skipped');
    }
    if (!config_1.config.anthropic.apiKey) {
        logger_1.default.warn('⚠  ANTHROPIC_API_KEY not set — AI analysis will be skipped');
    }
    logger_1.default.info('Loading OFAC sanctions data...');
    await (0, ofac_service_1.loadOFACData)();
    logger_1.default.info('Loading blacklist databases...');
    await (0, blacklist_service_1.loadBlacklist)();
    node_cron_1.default.schedule(config_1.config.ofacUpdateCron, async () => {
        logger_1.default.info('Running scheduled data refresh...');
        await (0, ofac_service_1.loadOFACData)();
        await (0, blacklist_service_1.loadBlacklist)();
    });
    server_1.default.listen(config_1.config.port, () => {
        logger_1.default.info('✅ AML Screener is running');
        logger_1.default.info('   Health: http://localhost:' + config_1.config.port + '/health');
        logger_1.default.info('   Screen: POST http://localhost:' + config_1.config.port + '/api/screen');
    });
}
bootstrap().catch((err) => {
    console.error('Fatal startup error:', err);
    process.exit(1);
});
