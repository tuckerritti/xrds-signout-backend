import {Request, Response, NextFunction} from "express";
import {getUserSignOutStatus} from "../database";

/**
 * GET
 * RESTRICTED API - JWT
 *
 * Get a client's sign out status. Requires the user to be signed in with a res.locals.user parameter from the JWT middleware
 * in app.ts
 */
export async function getUserStatus(req: Request, res: Response, next: NextFunction) {
	try {
		const signout = await getUserSignOutStatus(res.locals.user.id, new Date());
		if (!signout) return res.json({"status": false});

		res.json({
			status: true,
			timestampOut: signout!.timestampOut
		});
	} catch (err) {
		return next(err);
	}
}