require("dotenv").config();

module.exports = {
	"PRODUCTION": process.env.NODE_ENV === "production",
	"PORT": 3000,
	"SITE_URL": process.env.SITE_URL,
	"SENTRY_DSN": process.env.SENTRY_DSN,
	"DB_URL": process.env.DB_URL,
	"TIMEZONE": "America/Los_Angeles",

	"GOOGLE_CLIENT_ID": process.env.GOOGLE_CLIENT_ID,
	"GOOGLE_CLIENT_SECRET": process.env.GOOGLE_CLIENT_SECRET,

	"JWT_SECRET": process.env.JWT_SECRET
}