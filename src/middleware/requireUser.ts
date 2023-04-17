import {Request, Response, NextFunction} from "express";
import {getUser} from "../database";

export async function requireUser(req: Request, res: Response, next: NextFunction) {
	if (!req.session.userId) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

	return next();
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
	if (!req.session.userId) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

	const user = await getUser(req.session.userId);

	if (!user || !user.admin) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

	return next();
}