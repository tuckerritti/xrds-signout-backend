import {Express} from "express";
import {listUsers, signOutUser, signInUser} from "./controllers/admin.controller";
import {redirectGoogleOAuth, googleCallback, refreshToken} from "./controllers/auth.controller";
import {getUserStatus} from "./controllers/user.controller";
import {requireUser, requireAdmin} from "./middleware/requireUser";

export default function routes(app: Express) {
	app.get("/api/auth/login/google", redirectGoogleOAuth);
	app.post("/api/auth/login/google/callback", googleCallback);
	app.post("/api/auth/refresh_token", refreshToken);

	app.get("/api/admin/user/list", requireAdmin, listUsers);
	app.post("/api/admin/user/signout", requireAdmin, signOutUser);
	app.post("/api/admin/user/signin", requireAdmin, signInUser);

	app.get("/api/user/status", requireUser, getUserStatus);

	app.get("*", (req, res) => {
		res.status(404).send("404");
	})
}