import {Request, Response, NextFunction} from "express";
import {
	getUserRequestStatus,
	getUserSignOutStatus,
	changeSignOutRequest as changeSignOutRequest_db
} from "../database";

/**
 * GET
 * RESTRICTED API - JWT
 *
 * Get a client's sign out status. Requires the user to be signed in with a res.locals.user parameter from the JWT middleware
 * in app.ts
 */
export async function getUserStatus(req: Request, res: Response, next: NextFunction) {
	try {
		// Run these in parallel
		const [signout, request] = await Promise.all([
			getUserSignOutStatus(res.locals.user.id, new Date()),
			getUserRequestStatus(res.locals.user.id)
		]);

		if (!signout) return res.json({status: false, request: !!request});

		res.json({
			status: true,
			request: false,
			lunch: signout.note.includes("Lunch"),
			timestampOut: signout.timestampOut
		});
	} catch (err) {
		return next(err);
	}
}

/**
 * POST
 * RESTRICTED API - JWT
 *
 * Flips a sign out request between true and false. Requires the user to be signed in with a res.locals.user parameter
 * from the JWT middleware in app.ts
 */
export async function changeSignOutRequest(req: Request, res: Response, next: NextFunction) {
	try {
		if (await getUserSignOutStatus(res.locals.user.id, new Date())) return res.status(400).json({"error": "ERR_USER_SIGNED_OUT"});

		res.json({status: await changeSignOutRequest_db(res.locals.user.id)});
	} catch (err) {
		return next(err);
	}
}