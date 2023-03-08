import {Request, Response, NextFunction} from "express";
import {
	getUserRequestStatus,
	getUserSignOutStatus,
	changeSignOutRequest as changeSignOutRequest_db,
	getUser as getUser_db
} from "../database";

/**
 * GET
 * RESTRICTED API
 *
 * Get a client's sign out status. Requires the user to be signed in
 */
export async function getUserStatus(req: Request, res: Response, next: NextFunction) {
	try {
		// Run these in parallel
		const [signout, request] = await Promise.all([
			getUserSignOutStatus(req.session.userId!, new Date()),
			getUserRequestStatus(req.session.userId!)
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
 * RESTRICTED API
 *
 * Flips a sign out request between true and false. Requires the user to be signed in
 */
export async function changeSignOutRequest(req: Request, res: Response, next: NextFunction) {
	const {type} = req.body;

	if (
		!type
		|| (type !== "LUNCH" && type !== "DAY")
	) return res.status(400).json({"error": "ERR_MALFORMED_REQUEST"});

	try {
		if (await getUserSignOutStatus(req.session.userId!, new Date())) return res.status(400).json({"error": "ERR_USER_SIGNED_OUT"});

		const status = await changeSignOutRequest_db(req.session.userId!, type);

		res.json({status});
	} catch (err) {
		return next(err);
	}
}

/**
 * GET
 *
 * Get a user from the session
 */
export async function getUser(req: Request, res: Response, next: NextFunction) {
	try {
		const user = await getUser_db(req.session.userId!);

		if (!user) return res.status(404).json({"error": "ERR_USER_DELETED"});

		res.json({
			admin: user.admin,
			name: user.name
		});
	} catch (err) {
		return next(err);
	}
}