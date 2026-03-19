"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireApiKey = requireApiKey;
const config_1 = require("../config");
function requireApiKey(req, res, next) {
    const apiKey = req.headers['x-api-key'];
    if (!apiKey || apiKey !== config_1.config.apiKey) {
        res.status(401).json({ error: 'Unauthorized', message: 'Missing or invalid x-api-key header' });
        return;
    }
    next();
}
