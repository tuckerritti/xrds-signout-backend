import axios from "axios";
import {Request, Response, NextFunction} from "express";
import {stringify} from "query-string";
import config from "../config";
import {createOrUpdateUser} from "../database";

/**
 * Generates the URL for Google OAUTH
 */
export function redirectGoogleOAuth(req: Request, res: Response) {
	const redirect = `https://${config.SITE_URL}/callback`;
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
		redirect_uri: `https://${config.SITE_URL}/callback`,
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

		if (!email.endsWith("xrds.org") && !exemptEmails.includes(email)) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

		const user = await createOrUpdateUser(googleId, name, email);

		// Load user into session
		req.session.userId = user.id;

		res.sendStatus(201);
	} catch (err: any) {
		if (err.response?.data?.error === "invalid_grant") return res.status(400).json({"error": "ERR_CODE_INVALID"});

		return next(err);
	}
}

/**
 * Logout a user by deleting their session
 */
export async function logout(req: Request, res: Response, next: NextFunction) {
	req.session.destroy((err => {
		if (err) return next(err);

		res.sendStatus(201);
	}));
}