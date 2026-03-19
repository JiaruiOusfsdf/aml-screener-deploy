"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const winston_1 = __importDefault(require("winston"));
const fs_1 = __importDefault(require("fs"));
fs_1.default.mkdirSync('./logs', { recursive: true });
const logger = winston_1.default.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: winston_1.default.format.combine(
        winston_1.default.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston_1.default.format.printf(({ timestamp, level, message }) => timestamp + ' [' + level.toUpperCase() + ']: ' + message)
    ),
    transports: [
        new winston_1.default.transports.Console({
            format: winston_1.default.format.combine(
                winston_1.default.format.colorize(),
                winston_1.default.format.printf(({ timestamp, level, message }) => timestamp + ' [' + level + ']: ' + message)
            ),
        }),
        new winston_1.default.transports.File({ filename: 'logs/error.log', level: 'error' }),
        new winston_1.default.transports.File({ filename: 'logs/combined.log' }),
    ],
});
exports.default = logger;
