/**
 * This file contains all the API routes for the kiosk
 */

import {Request, Response, NextFunction} from "express";
import {signInUser} from "../database";

/**
 * POST
 * RESTRICTED API
 *
 * Requires:
 * req.body.user - User to sign in
 *
 * Sign back in a user using an API key
 */
export async function signInUserViaKiosk(req: Request, res: Response, next: NextFunction) {
    try {
        const user = req.body.user;

        if (!user) return res.status(400).json({"error": "ERR_USER_MISSING"});

        await signInUser(user, new Date());

        res.json({"success": true});
    } catch (err) {
        if (err === "ERR_USER_NOT_SIGNED_OUT") return res.status(400).json({"error": err});

        return next(err);
    }
}