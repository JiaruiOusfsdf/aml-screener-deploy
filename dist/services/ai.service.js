"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeWithAI = analyzeWithAI;
const sdk_1 = __importDefault(require("@anthropic-ai/sdk"));
const logger_1 = __importDefault(require("../utils/logger"));
const config_1 = require("../config");
let client = null;
function getClient() {
    if (!config_1.config.anthropic.apiKey) return null;
    if (!client) { client = new sdk_1.default({ apiKey: config_1.config.anthropic.apiKey }); }
    return client;
}
async function analyzeWithAI(address, sanctionsHit, blacklistHit, txPattern) {
    const anthropic = getClient();
    if (!anthropic) { return { summary: 'AI analysis unavailable', riskFactors: [], recommendation: 'Manual review required', confidenceScore: 0 }; }
    const txSummary = txPattern ? 'Transactions: ' + txPattern.totalTransactions + ', Counterparties: ' + txPattern.uniqueCounterparties + ', Exchange: ' + txPattern.knownExchangeInteractions + ', Mixer: ' + txPattern.mixerInteractions + ', Patterns: ' + (txPattern.suspiciousPatterns.length > 0 ? txPattern.suspiciousPatterns.join(', ') : 'none') : 'Transaction data unavailable';
    const prompt = 'You are an AML analyst for a Solana hotel booking platform. Assess this wallet for risk.\n\nWallet: ' + address + '\nSanctions hit: ' + sanctionsHit.matched + (sanctionsHit.matched ? ' (' + sanctionsHit.listName + ')' : '') + '\nBlacklist hit: ' + blacklistHit.matched + (blacklistHit.matched ? ' (' + blacklistHit.category + ': ' + blacklistHit.description + ')' : '') + '\n' + txSummary + '\n\nReply ONLY with valid JSON (no markdown):\n{\n  "summary": "1-2 sentence risk summary",\n  "riskFactors": ["factor1"],\n  "recommendation": "PASS | REVIEW | BLOCK — reason",\n  "confidenceScore": 0-100\n}';
    try {
        const response = await anthropic.messages.create({ model: config_1.config.anthropic.model, max_tokens: 400, messages: [{ role: 'user', content: prompt }] });
        const text = response.content[0].type === 'text' ? response.content[0].text.trim() : '{}';
        const cleaned = text.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
        const parsed = JSON.parse(cleaned);
        return {
            summary: parsed.summary || 'Analysis completed',
            riskFactors: Array.isArray(parsed.riskFactors) ? parsed.riskFactors : [],
            recommendation: parsed.recommendation || 'REVIEW',
            confidenceScore: typeof parsed.confidenceScore === 'number' ? parsed.confidenceScore : 50,
        };
    } catch (error) {
        logger_1.default.error('AI analysis failed for ' + address + ': ' + error.message);
        return { summary: 'AI analysis failed', riskFactors: [], recommendation: 'Manual review recommended', confidenceScore: 0 };
    }
}
