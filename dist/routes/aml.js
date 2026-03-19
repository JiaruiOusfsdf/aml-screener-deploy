"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const screening_service_1 = require("../services/screening.service");
const logger_1 = __importDefault(require("../utils/logger"));
const router = (0, express_1.Router)();
router.post('/screen', async (req, res) => {
    const { walletAddress, requestId } = req.body;
    if (!walletAddress || typeof walletAddress !== 'string') {
        return res.status(400).json({ error: 'Bad Request', message: 'walletAddress (string) is required in request body' });
    }
    try {
        const result = await (0, screening_service_1.screenWallet)({ walletAddress: walletAddress.trim(), requestId });
        const httpStatus = result.status === 'BLOCK' ? 403 : 200;
        return res.status(httpStatus).json(result);
    } catch (error) {
        logger_1.default.error('Screening error for ' + walletAddress + ': ' + error.message);
        return res.status(500).json({ error: 'Screening failed', message: error.message });
    }
});
router.get('/screen/:address', async (req, res) => {
    const walletAddress = req.params.address;
    try {
        const result = await (0, screening_service_1.screenWallet)({ walletAddress });
        const httpStatus = result.status === 'BLOCK' ? 403 : 200;
        return res.status(httpStatus).json(result);
    } catch (error) {
        logger_1.default.error('Screening error for ' + walletAddress + ': ' + error.message);
        return res.status(500).json({ error: 'Screening failed', message: error.message });
    }
});
exports.default = router;
