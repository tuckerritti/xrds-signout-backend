const axios = require("axios");
const jwt = require("jsonwebtoken");

const config = require("./config");
const database = require("./database");

/**
 * GET
 *
 * Generates the URL for google OAUTH
 */
exports.redirectGoogleOAuth = function (req, res) {
	const redirect = `https://${config.SITE_URL}/auth/login/google/callback`;
	let url = "https://accounts.google.com/o/oauth2/auth";

	const params = {
		"client_id": config.GOOGLE_CLIENT_ID,
		"redirect_uri": redirect,
		"access_type": "offline",
		"response_type": "code",
		"prompt": "consent",
		"scope": [
			"https://www.googleapis.com/auth/userinfo.email"
		]
	};

	// Convert params to URL query and add to url
	url += "?" + new URLSearchParams(params).toString();

	res.json({"redirect_url": url});
}

/**
 * POST
 *
 * Requires:
 * req.body.code
 *
 * Takes the google authorization code and fetches the user from Google, then returns a jwt token
 *
 * JWT OBJECT:
 * uuid - User UUID in database
 * googleId - User's google id
 * email - User's google email
 * picture - User's google picture
 */
exports.googleCallback = function (req, res, next) {
	const code = req.body.code;

	if (!code) return res.status(400).json({"error": "ERR_CODE_MISSING"});

	const url = "https://oauth2.googleapis.com/token";
	const values = new URLSearchParams({
		code,
		client_id: config.GOOGLE_CLIENT_ID,
		client_secret: config.GOOGLE_CLIENT_SECRET,
		redirect_uri: `https://${config.SITE_URL}/auth/login/google/callback`,
		grant_type: "authorization_code"
	}).toString();

	axios.post(url, values, {
		headers: {
			"Content-Type": "application/x-www-form-urlencoded"
		}
	}).then(response => {
		axios.get(`https://www.googleapis.com/oauth2/v1/userinfo?alt=json&access_token=${response.data.access_token}`, {
			headers: {
				Authorization: `Bearer ${response.data.id_token}`
			}
		}).then(response => {
			let user = response.data;

			if (!user.email.endsWith("xrds.org")) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

			database.createUserIfNotExists(user.id, function (err, newUser) {
				if (err) return next(err);

				const jwtObject = {
					uuid: newUser.id,
					googleId: user.id,
					email: user.email,
					picture: user.picture,
					expiresAt: new Date().setDate(new Date().getDate() + 7) // Expire token in 7 days
				}

				const token = jwt.sign(jwtObject, config.JWT_SECRET);

				return res.json({token});
			})
		}).catch(err => {
			return next(err);
		})
	}).catch(err => {
		return next(err);
	})
}