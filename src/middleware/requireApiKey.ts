import {Request, Response, NextFunction} from "express";
import config from "../config";

export default async function requireApiKey(req: Request, res: Response, next: NextFunction) {
    const providedKey = req.get("Authorization");

    if (providedKey !== config.API_KEY) return res.status(401).json({"error": "ERR_UNAUTHORIZED"});

    return next();
}