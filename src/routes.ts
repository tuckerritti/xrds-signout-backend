import {Express} from "express";
import {listUsers, signOutUser, signInUser} from "./controllers/admin.controller";
import {redirectGoogleOAuth, googleCallback, refreshToken} from "./controllers/auth.controller";
import {getUserStatus} from "./controllers/user.controller";
import {requireUser, requireAdmin} from "./middleware/requireUser";

export default function routes(app: Express) {
	app.get("/auth/login/google", redirectGoogleOAuth);
	app.post("/auth/login/google/callback", googleCallback);
	app.post("/auth/refresh_token", refreshToken);

	app.get("/admin/user/list", requireAdmin, listUsers);
	app.post("/admin/user/signout", requireAdmin, signOutUser);
	app.post("/admin/user/signin", requireAdmin, signInUser);

	app.get("/user/status", requireUser, getUserStatus);

	app.get("*", (req, res) => {
		res.status(404).send("404");
	})
}