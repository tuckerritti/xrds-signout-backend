import dotenv from "dotenv";
dotenv.config();

export default {
	PRODUCTION: process.env.NODE_ENV === "production",
	PORT: process.env.PORT || 3000,
	SITE_URL: process.env.SITE_URL,
	SENTRY_DSN: process.env.SENTRY_DSN,
	DB_URL: process.env.DB_URL,
	TIMEZONE: "America/Los_Angeles",

	GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
	GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,

	JWT_ACCESS_TOKEN_EXPIRY: "15m",
	JWT_REFRESH_TOKEN_EXPIRY: "1y",
	JWT_SECRET: process.env.JWT_SECRET
};