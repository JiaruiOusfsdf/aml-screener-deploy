"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.screenWallet = screenWallet;
const uuid_1 = require("uuid");
const ofac_service_1 = require("./ofac.service");
const blacklist_service_1 = require("./blacklist.service");
const helius_service_1 = require("./helius.service");
const ai_service_1 = require("./ai.service");
const logger_1 = __importDefault(require("../utils/logger"));
function isValidSolanaAddress(address) { return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address.trim()); }
function calculateRiskScore(sanctionsMatched, blacklistMatched, blacklistCategory, mixerInteraction, suspiciousPatterns) {
    if (sanctionsMatched) return 100;
    let score = 0;
    if (blacklistMatched) {
        switch (blacklistCategory) {
            case 'ransomware': score += 85; break;
            case 'mixer': score += 60; break;
            case 'scam': score += 70; break;
            case 'darknet': score += 80; break;
            default: score += 65;
        }
    }
    if (mixerInteraction) score += 35;
    for (const pattern of suspiciousPatterns) {
        switch (pattern) {
            case 'MIXER_INTERACTION_DETECTED': score += 30; break;
            case 'HIGH_FREQUENCY_SMALL_TRANSACTIONS': score += 20; break;
            case 'EXCESSIVE_COUNTERPARTY_DIVERSITY': score += 15; break;
            case 'ROUND_AMOUNT_STRUCTURING': score += 15; break;
            case 'RAPID_TRANSACTION_BURST': score += 10; break;
            default: score += 5;
        }
    }
    return Math.min(Math.round(score), 100);
}
function determineStatus(riskScore, sanctionsMatched, blacklistMatched) {
    if (sanctionsMatched) return 'BLOCK';
    if (blacklistMatched && riskScore >= 70) return 'BLOCK';
    if (riskScore >= 25) return 'REVIEW';
    return 'PASS';
}
function determineRiskLevel(riskScore) {
    if (riskScore >= 80) return 'CRITICAL';
    if (riskScore >= 55) return 'HIGH';
    if (riskScore >= 25) return 'MEDIUM';
    return 'LOW';
}
async function screenWallet(req) {
    const startTime = Date.now();
    const requestId = req.requestId || (0, uuid_1.v4)();
    const address = req.walletAddress?.trim() || '';
    logger_1.default.info('[' + requestId + '] Screening wallet: ' + address);
    if (!address || !isValidSolanaAddress(address)) {
        return { requestId, walletAddress: address, timestamp: new Date().toISOString(), status: 'REVIEW', riskLevel: 'MEDIUM', riskScore: 50, sanctionsCheck: { matched: false }, blacklistCheck: { matched: false }, aiAnalysis: { summary: 'Invalid Solana address format', riskFactors: ['INVALID_ADDRESS_FORMAT'], recommendation: 'REVIEW', confidenceScore: 100 }, processingTimeMs: Date.now() - startTime };
    }
    const [sanctionsHit, blacklistHit] = await Promise.all([Promise.resolve((0, ofac_service_1.checkSanctions)(address)), Promise.resolve((0, blacklist_service_1.checkBlacklist)(address))]);
    if (sanctionsHit.matched) {
        logger_1.default.warn('[' + requestId + '] OFAC SANCTIONS HIT: ' + address);
        return { requestId, walletAddress: address, timestamp: new Date().toISOString(), status: 'BLOCK', riskLevel: 'CRITICAL', riskScore: 100, sanctionsCheck: sanctionsHit, blacklistCheck: blacklistHit, aiAnalysis: { summary: 'OFAC sanctioned address', riskFactors: ['OFAC_SANCTIONS_HIT'], recommendation: 'BLOCK', confidenceScore: 100 }, processingTimeMs: Date.now() - startTime };
    }
    const txPattern = await (0, helius_service_1.analyzeTransactionPattern)(address);
    const aiAnalysis = await (0, ai_service_1.analyzeWithAI)(address, sanctionsHit, blacklistHit, txPattern);
    const riskScore = calculateRiskScore(sanctionsHit.matched, blacklistHit.matched, blacklistHit.category, txPattern.mixerInteractions, txPattern.suspiciousPatterns);
    const status = determineStatus(riskScore, sanctionsHit.matched, blacklistHit.matched);
    const riskLevel = determineRiskLevel(riskScore);
    const result = { requestId, walletAddress: address, timestamp: new Date().toISOString(), status, riskLevel, riskScore, sanctionsCheck: sanctionsHit, blacklistCheck: blacklistHit, transactionPattern: txPattern, aiAnalysis, processingTimeMs: Date.now() - startTime };
    logger_1.default.info('[' + requestId + '] Result: ' + status + ' | Score: ' + riskScore + ' | Level: ' + riskLevel + ' | ' + result.processingTimeMs + 'ms');
    return result;
}
