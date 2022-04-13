import {Request, Response, NextFunction} from "express";

// noinspection JSUnusedLocalSymbols
export default function errorHandler (err: any, req: Request, res: Response, next: NextFunction): void {
	console.error("[500 INTERNAL SERVER ERROR]", err);
	res.status(500).json({"error": "ERR_500_INTERNAL_ERROR"});
}