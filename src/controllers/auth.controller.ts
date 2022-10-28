import axios from "axios";
import {Request, Response, NextFunction} from "express";
import {stringify} from "query-string";
import {signJWT, verifyJWT, hashFingerprint, generateFingerprint} from "../utils/jwt.util";
import config from "../config";
import {createUserIfNotExists, getUser} from "../database";

/**
 * Generates the URL for Google OAUTH
 */
export function redirectGoogleOAuth(req: Request, res: Response) {
	const redirect = `https://${config.SITE_URL}/callback.html`;
	let url = "https://accounts.google.com/o/oauth2/auth";

	const params = {
		client_id: config.GOOGLE_CLIENT_ID,
		redirect_uri: redirect,
		access_type: "offline",
		response_type: "code",
		prompt: "consent",
		scope: [
			"https://www.googleapis.com/auth/userinfo.email",
			"https://www.googleapis.com/auth/userinfo.profile"
		].join(" ")
	};

	// Convert params to URL query
	url += "?" + stringify(params);

	res.json({"redirect_url": url});
}

/**
 * Takes the Google authorization code and fetches the user from Google, then returns a jwt token
 */
export async function googleCallback(req: Request, res: Response, next: NextFunction) {
	const {code} = req.body;

	if (!code) return res.status(400).json({"error": "ERR_CODE_MISSING"});

	const url = "https://oauth2.googleapis.com/token";
	const values = stringify({
		code,
		client_id: config.GOOGLE_CLIENT_ID,
		client_secret: config.GOOGLE_CLIENT_SECRET,
		redirect_uri: `https://${config.SITE_URL}/callback.html`,
		grant_type: "authorization_code"
	});

	try {
		const tokenResponse = await axios.post(url, values, {
			headers: {
				"Content-Type": "application/x-www-form-urlencoded"
			}
		});
		const {access_token, id_token} = tokenResponse.data;

		const dataResponse = await axios.get(`https://www.googleapis.com/oauth2/v1/userinfo?alt=json&access_token=${access_token}`, {
			headers: {
				Authorization: `Bearer ${id_token}`
			}
		});
		const {email, id: googleId, name} = dataResponse.data;

		const exemptEmails = ["tuckerritti@gmail.com", "tucker@tuckerritti.com", "tucker@tickettutors.com"];

		if (!email.endsWith("xrds.org") && config.PRODUCTION && !exemptEmails.includes(email)) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

		const user = await createUserIfNotExists(googleId, name);

		// Generate JWT fingerprint
		const {fingerprint, hashedFingerprint} = generateFingerprint();

		// Set hardened fingerprint cookie
		const oneYearInMilliseconds = 31557600000;
		res.cookie("__Secure-Fingerprint", fingerprint, {
			httpOnly: true,
			secure: true,
			sameSite: "strict",
			maxAge: oneYearInMilliseconds
		});

		const accessToken = signJWT(user!.generateJWTPayload(hashedFingerprint), config.JWT_ACCESS_TOKEN_EXPIRY);
		const refreshToken = signJWT({
			id: user!.id,
			fingerprint: hashedFingerprint
		}, config.JWT_REFRESH_TOKEN_EXPIRY);

		res.json({
			accessToken,
			refreshToken
		})
	} catch (err: any) {
		if (err.response?.data?.error === "invalid_grant") return res.status(400).json({"error": "ERR_CODE_INVALID"});

		return next(err);
	}
}

/**
 * Generate a new access token using a refresh token
 */
export async function refreshToken(req: Request, res: Response, next: NextFunction) {
	try {
		const {token} = req.body;
		if (!token) return res.status(400).json({"error": "ERR_TOKEN_MISSING"});

		const fingerprintCookie = req.cookies["__Secure-Fingerprint"];
		if (!fingerprintCookie) return res.status(400).json({"error": "ERR_FINGERPRINT_MISSING"});

		const payload = verifyJWT(token);
		if (!payload) return res.status(401).json({"error": "ERR_TOKEN_EXPIRED"});

		// Compare hashed jwt payload fingerprint to hashed cookie fingerprint
		if (payload.fingerprint !== hashFingerprint(fingerprintCookie))
			return res.status(403).json({"error": "ERR_FINGERPRINT_MISMATCH"});

		const user = await getUser(payload.id);
		if (!user) return next("User was not found when refreshing tokens");

		// Generate JWT fingerprint
		const {fingerprint, hashedFingerprint} = generateFingerprint();

		// Set hardened fingerprint cookie
		const oneYearInMilliseconds = 31557600000;
		res.cookie("__Secure-Fingerprint", fingerprint, {
			httpOnly: true,
			secure: true,
			sameSite: "strict",
			maxAge: oneYearInMilliseconds
		});

		const accessToken = signJWT(user.generateJWTPayload(hashedFingerprint), config.JWT_ACCESS_TOKEN_EXPIRY);
		const refreshToken = signJWT({
			id: user.id,
			fingerprint: hashedFingerprint
		}, config.JWT_REFRESH_TOKEN_EXPIRY);

		return res.json({
			accessToken,
			refreshToken
		});
	} catch (err) {
		return next(err);
	}
}