import bodyParser from "body-parser";
import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import * as Sentry from "@sentry/node";
import deserializeUser from "./middleware/deserializeUser";
import config from "./config";
import routes from "./routes";
import errorHandler from "./middleware/errorHandler";
import * as devcert from "devcert";
import * as https from "https";

const app = express();

if (config.PRODUCTION) Sentry.init({
	dsn: config.SENTRY_DSN,
	tracesSampleRate: 1.0
});

app.disable("x-powered-by");
app.enable("trust proxy");

if (config.PRODUCTION) app.use(Sentry.Handlers.requestHandler());

app.use(helmet());
app.use(cors({
	origin: [`https://${config.SITE_URL}`, "https://localhost:1234"],
	credentials: true
}));
app.use(cookieParser());
app.use(bodyParser.json());
app.use(deserializeUser);

routes(app);

if (config.PRODUCTION) app.use(Sentry.Handlers.errorHandler());
app.use(errorHandler);

if (!config.PRODUCTION) {
	console.log("Generating devcert. Sudo password may be required.");
	devcert.certificateFor("localhost").then((ssl) => {
		https.createServer(ssl, app).listen(config.PORT);
	});
} else {
	app.listen(config.PORT, () => {
		console.log(`Listening on port ${config.PORT}`);
	});
}