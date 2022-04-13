import {Request, Response, NextFunction} from "express";

export function requireUser(req: Request, res: Response, next: NextFunction) {
	if (!res.locals.user) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

	return next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
	if (!res.locals.user || !res.locals.user.admin) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

	return next();
}