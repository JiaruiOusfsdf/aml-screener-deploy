"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../../.env') });
exports.config = {
    port: parseInt(process.env.PORT || '3001'),
    apiKey: process.env.API_KEY || 'dev-key-change-this',
    helius: {
        apiKey: process.env.HELIUS_API_KEY || '',
        rpcUrl: 'https://mainnet.helius-rpc.com/?api-key=' + (process.env.HELIUS_API_KEY || ''),
    },
    anthropic: {
        apiKey: process.env.ANTHROPIC_API_KEY || '',
        model: 'claude-haiku-4-5',
    },
    rateLimit: {
        windowMs: 15 * 60 * 1000,
        max: 100,
    },
    dataDir: process.env.DATA_DIR || './data',
    ofacUpdateCron: '0 0 * * *',
};
