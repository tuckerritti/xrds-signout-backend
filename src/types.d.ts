// noinspection ES6UnusedImports
import session from "express-session";

declare module "express-session" {
	// noinspection JSUnusedGlobalSymbols
	export interface SessionData {
		userId: string;
	}
}