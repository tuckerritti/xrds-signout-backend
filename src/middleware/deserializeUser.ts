import {Request, Response, NextFunction} from "express";
import {verifyJWT} from "../utils/jwt.util";

/**
 * Middleware to check if JWT token is present
 * If the token is present, it creates res.locals.user so any downstream functions are able to fetch info from the database
 * about the user.
 */
export default function deserializeUser(req: Request, res: Response, next: NextFunction) {
	let token = req.headers["authorization"];
	if (!token) return next();

	token = token.replace("JWT ", "");
	const payload = verifyJWT(token);
	if (!payload) return next();

	res.locals.user = payload;

	return next();
};