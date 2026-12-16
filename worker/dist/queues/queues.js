"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildRedisConnection = buildRedisConnection;
function buildRedisConnection(env) {
    return {
        host: env.REDIS_HOST,
        port: env.REDIS_PORT,
        password: env.REDIS_PASSWORD || undefined,
        maxRetriesPerRequest: null,
    };
}
