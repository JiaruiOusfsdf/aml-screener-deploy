"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadOFACData = loadOFACData;
exports.checkSanctions = checkSanctions;
exports.getSanctionsListInfo = getSanctionsListInfo;
const axios_1 = __importDefault(require("axios"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const logger_1 = __importDefault(require("../utils/logger"));
const config_1 = require("../config");
const HARDCODED_SANCTIONED = [
    '6YdrDEEMFqY3GdHdFkRt8cgqDfnmFTBhDm3jFhBNBw2b',
    'CbMNkNGBMWDkXPDmRKPJSZNBPSMFCkMwPaQSNi4V6Fah',
];
let sanctionsList = { addresses: new Set(HARDCODED_SANCTIONED), lastUpdated: new Date().toISOString() };
const COMMUNITY_SOURCES = [
    'https://raw.githubusercontent.com/meew0/ofac-sdn-crypto/main/solana.txt',
    'https://raw.githubusercontent.com/ultrasoundmoney/eth-analysis-rs/main/data/ofac_sanctioned_addresses.json',
];
async function loadOFACData() {
    const dataPath = path_1.default.join(config_1.config.dataDir, 'ofac_addresses.json');
    try {
        if (fs_1.default.existsSync(dataPath)) {
            const data = JSON.parse(fs_1.default.readFileSync(dataPath, 'utf8'));
            const cached = new Set([...HARDCODED_SANCTIONED, ...(data.addresses || [])]);
            sanctionsList = { addresses: cached, lastUpdated: data.lastUpdated };
            logger_1.default.info('OFAC: Loaded ' + sanctionsList.addresses.size + ' sanctioned addresses from cache');
        }
    } catch { logger_1.default.warn('OFAC: Cache load failed, using hardcoded list'); }
    for (const url of COMMUNITY_SOURCES) {
        try {
            const response = await axios_1.default.get(url, { timeout: 8000 });
            let addresses = [];
            if (typeof response.data === 'string') {
                addresses = response.data.split('\n').map((a) => a.trim()).filter((a) => a.length > 0 && !a.startsWith('#'));
            } else if (Array.isArray(response.data)) {
                addresses = response.data.map((a) => (typeof a === 'string' ? a : a.address));
            }
            const solanaAddresses = addresses.filter((a) => a && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a));
            for (const addr of solanaAddresses) { sanctionsList.addresses.add(addr); }
            logger_1.default.info('OFAC: Added ' + solanaAddresses.length + ' addresses from ' + url);
        } catch {}
    }
    try {
        fs_1.default.mkdirSync(config_1.config.dataDir, { recursive: true });
        fs_1.default.writeFileSync(dataPath, JSON.stringify({ addresses: [...sanctionsList.addresses], lastUpdated: new Date().toISOString() }));
        logger_1.default.info('OFAC: Total ' + sanctionsList.addresses.size + ' sanctioned addresses loaded');
    } catch { logger_1.default.warn('OFAC: Could not save cache'); }
}
function checkSanctions(address) {
    if (sanctionsList.addresses.has(address.trim())) {
        return { matched: true, listName: 'OFAC SDN', entityName: 'Sanctioned Address', matchType: 'exact_match' };
    }
    return { matched: false };
}
function getSanctionsListInfo() {
    return { size: sanctionsList.addresses.size, lastUpdated: sanctionsList.lastUpdated };
}
