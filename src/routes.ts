import {Express, Request, Response} from "express";
import {listUsers, signOutUser, signInUser, completeRequest, getSignoutHistory} from "./controllers/admin.controller";
import {redirectGoogleOAuth, googleCallback, refreshToken} from "./controllers/auth.controller";
import {getUserStatus, changeSignOutRequest} from "./controllers/user.controller";
import {requireUser, requireAdmin} from "./middleware/requireUser";

export default function routes(app: Express) {
	app.get("/", (req: Request, res: Response) => {
		res.sendStatus(200)
	});

	app.get("/auth/login/google", redirectGoogleOAuth);
	app.post("/auth/login/google/callback", googleCallback);
	app.post("/auth/refresh_token", refreshToken);

	app.get("/admin/user/list", requireAdmin, listUsers);
	app.get("/admin/user/signout_history", requireAdmin, getSignoutHistory);
	app.post("/admin/user/signout", requireAdmin, signOutUser);
	app.post("/admin/user/signin", requireAdmin, signInUser);
	app.post("/admin/user/request/complete", requireAdmin, completeRequest);

	app.get("/user/status", requireUser, getUserStatus);
	app.post("/user/request", requireUser, changeSignOutRequest);

	app.get("*", (req, res) => {
		res.status(404).send("404");
	})
}