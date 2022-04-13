import {Request, Response, NextFunction} from "express";
import {getUserSignOutStatus} from "../database";

/**
 * GET
 * RESTRICTED API - JWT
 *
 * Get a client's sign out status. Requires the user to be signed in with a res.locals.user parameter from the JWT middleware
 * in app.ts
 */
export function getUserStatus (req: Request, res: Response, next: NextFunction) {
	getUserSignOutStatus(res.locals.user.id, new Date(), function (err, status, object) {
		if (err) return next(err);
		if (status === false) return res.json({"status": false});

		res.json({
			status: true,
			timestampOut: object!.timestampOut
		});
	})
}