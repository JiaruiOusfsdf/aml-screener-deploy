"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadBlacklist = loadBlacklist;
exports.checkBlacklist = checkBlacklist;
exports.addToBlacklist = addToBlacklist;
exports.getBlacklistInfo = getBlacklistInfo;
const axios_1 = __importDefault(require("axios"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const logger_1 = __importDefault(require("../utils/logger"));
const config_1 = require("../config");
let blacklistDB = new Map();
async function loadBlacklist() {
    const dataPath = path_1.default.join(config_1.config.dataDir, 'blacklist.json');
    try {
        if (fs_1.default.existsSync(dataPath)) {
            const data = JSON.parse(fs_1.default.readFileSync(dataPath, 'utf8'));
            for (const [addr, entry] of Object.entries(data)) { blacklistDB.set(addr, entry); }
            logger_1.default.info('Blacklist: Loaded ' + blacklistDB.size + ' entries from cache');
        }
    } catch { logger_1.default.warn('Blacklist: Cache load failed'); }
    try {
        const response = await axios_1.default.get('https://api.ransomwhe.re/export', { timeout: 15000 });
        const entries = response.data?.result || [];
        let added = 0;
        for (const entry of entries) {
            if (!entry.address) continue;
            const addr = entry.address.trim();
            if (addr.length >= 32 && addr.length <= 44 && !addr.startsWith('0x')) {
                blacklistDB.set(addr, { address: addr, category: 'ransomware', source: 'ransomwhere', description: entry.family || 'Unknown ransomware family' });
                added++;
            }
        }
        logger_1.default.info('Blacklist: Added ' + added + ' ransomware addresses from Ransomwhere');
    } catch (e) { logger_1.default.warn('Blacklist: Ransomwhere fetch failed - ' + e.message); }
    try {
        fs_1.default.mkdirSync(config_1.config.dataDir, { recursive: true });
        const obj = {};
        blacklistDB.forEach((v, k) => (obj[k] = v));
        fs_1.default.writeFileSync(dataPath, JSON.stringify(obj, null, 2));
        logger_1.default.info('Blacklist: Total ' + blacklistDB.size + ' entries cached');
    } catch { logger_1.default.warn('Blacklist: Could not save cache'); }
}
function checkBlacklist(address) {
    const entry = blacklistDB.get(address.trim());
    if (entry) { return { matched: true, category: entry.category, source: entry.source, description: entry.description }; }
    return { matched: false };
}
function addToBlacklist(address, entry) { blacklistDB.set(address, { address, ...entry }); }
function getBlacklistInfo() { return { size: blacklistDB.size }; }
