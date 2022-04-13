import crypto from "crypto";
import jwt from "jsonwebtoken";
import {v4 as uuid} from "uuid";
import config from "../config";

export interface AccessTokenPayload {
	id: string;
	googleId: string;
	admin: boolean;
	name: string;
	fingerprint: string;
}

export interface RefreshTokenPayload {
	id: string;
	fingerprint: string;
}

/**
 * Sign a JWT with a given expiry date
 * @param payload Payload object
 * @param expiresIn Expires in date
 * @returns {string} JWT Token
 */
export function signJWT(payload: AccessTokenPayload | RefreshTokenPayload, expiresIn: string | number): string {
	return jwt.sign(payload, config.JWT_SECRET!, {algorithm: "HS256", expiresIn});
}

/**
 * Verify a JWT and extract it's payload
 */
export function verifyJWT(token: string, callback: (err: any | null, expired?: boolean, payload?: AccessTokenPayload | RefreshTokenPayload) => void) {
	jwt.verify(token, config.JWT_SECRET!, function (err, payload) {
		if (err) {
			if (err.name === "TokenExpiredError") return callback(null, true);
			return callback(err);
		}

		// @ts-ignore
		return callback(null, false, payload);
	})
}

/**
 * Hash a fingerprint using SHA256
 * @param fingerprint Fingerprint to hash
 * @returns {string} Hashed fingerprint
 */
export function hashFingerprint(fingerprint: string): string {
	return crypto.createHash("sha256").update(fingerprint, "utf-8").digest("hex");
}

interface FingerprintInterface {
	fingerprint: string;
	hashedFingerprint: string;
}

/**
 * Generate a client fingerprint, hash it, and return both
 */
export function generateFingerprint(): FingerprintInterface {
	const fingerprint = uuid();

	const hashedFingerprint = module.exports.hashFingerprint(fingerprint);

	return {
		fingerprint,
		hashedFingerprint
	}
}