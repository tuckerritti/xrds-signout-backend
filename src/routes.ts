import {Express, Request, Response} from "express";
import {
	listUsers,
	listRequests,
	listSignouts,
	signOutUser,
	signInUser,
	completeRequest
} from "./controllers/admin.controller";
import {redirectGoogleOAuth, googleCallback, logout} from "./controllers/auth.controller";
import {getUserStatus, changeSignOutRequest, getUser} from "./controllers/user.controller";
import {signInUserViaKiosk} from "./controllers/kiosk.controller";
import {requireUser, requireAdmin} from "./middleware/requireUser";
import requireApiKey from "./middleware/requireApiKey";

export default function routes(app: Express) {
	app.get("/", (req: Request, res: Response) => {
		res.sendStatus(200)
	});

	app.get("/auth/login/google", redirectGoogleOAuth);
	app.post("/auth/login/google/callback", googleCallback);
	app.post("/auth/logout", requireUser, logout);

	app.get("/admin/user/list", requireAdmin, listUsers);
	app.get("/admin/user/list_requests", requireAdmin, listRequests);
	app.get("/admin/user/list_signouts", requireAdmin, listSignouts);
	app.post("/admin/user/signout", requireAdmin, signOutUser);
	app.post("/admin/user/signin", requireAdmin, signInUser);
	app.post("/admin/user/request/complete", requireAdmin, completeRequest);

	app.get("/user", requireUser, getUser);
	app.get("/user/status", requireUser, getUserStatus);
	app.post("/user/request", requireUser, changeSignOutRequest);

	app.post("/kiosk/signin", requireApiKey, signInUserViaKiosk);

	app.get("*", (req, res) => {
		res.status(404).send("404");
	})
}