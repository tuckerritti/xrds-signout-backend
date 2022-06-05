import crypto from "crypto";
import jwt, {JwtPayload} from "jsonwebtoken";
import {v4 as uuid} from "uuid";
import config from "../config";

// If this is updated here, it MUST be updated on the frontend as well
export interface AccessTokenPayload extends JwtPayload {
	id: string;
	googleId: string;
	admin: boolean;
	name: string;
	fingerprint: string;
}

// If this is updated here, it MUST be updated on the frontend as well
export interface RefreshTokenPayload extends JwtPayload {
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
 * Verify a JWT and extract its payload
 * @returns {JwtPayload | null} Payload object or null if expired
 */
export function verifyJWT(token: string): JwtPayload | null {
	try {
		return (jwt.verify(token, config.JWT_SECRET!) as JwtPayload);
	} catch (err: any) {
		if (err.name === "TokenExpiredError") return null;

		throw err;
	}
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