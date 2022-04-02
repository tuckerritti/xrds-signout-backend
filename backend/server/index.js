const http = require("http");

const bodyParser = require("body-parser");
const cors = require("cors");
const express = require("express");
const helmet = require("helmet");
const jwt = require("jsonwebtoken");
const Sentry = require("@sentry/node");

const config = require("./config");
const routes = require("./routes");

const app = express();

// Initialize Sentry
if (config.PRODUCTION) Sentry.init({
	dsn: config.SENTRY_DSN,
	tracesSampleRate: 1.0
});

// App Settings
app.disable("x-powered-by");
app.enable("trust proxy");

// Request Handler
if (config.PRODUCTION) app.use(Sentry.Handlers.requestHandler());

// CORS
app.use(cors());

// Helmet
app.use(helmet());

//BodyParser
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({extended: true}));

/**
 * Middleware to check if JWT token is present
 * If the token is present, it creates req.user so any downstream functions are able to fetch info from the database
 * about the user.
 */
app.use(function (req, res, next) {
	let token = req.headers["authorization"];
	if (!token) return next();

	token = token.replace("JWT ", "");
	jwt.verify(token, config.JWT_SECRET, function (err, user) {
		if (err) return next(err);

		// Check if token is expired
		if (user.expiresAt < new Date()) return res.status(401).json({"error": "ERR_TOKEN_EXPIRED"});

		req.user = user;
		return next();
	})
})

// Routes
routes(app);

// Error handlers
if (config.PRODUCTION) app.use(Sentry.Handlers.errorHandler());

app.use(function (err, req, res, next) {
	if (err) {
		console.error("[500 INTERNAL SERVER ERROR]", err);
		res.status(500).json({"error": "ERR_500_INTERNAL_ERROR"});
	}
});

// Create server
const server = http.createServer(app);

server.listen(config.PORT, function () {
	console.log(`Listening on port ${config.PORT}`);
})