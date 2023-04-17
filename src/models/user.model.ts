import {model, Schema, ObjectId} from "mongoose";
import {v4 as uuid} from "uuid";

// If this is updated here, it MUST be updated on the frontend as well
export interface UserInterface {
	_id: ObjectId;
	id: string;
	googleId: string;
	admin: boolean;
	name: string;
	email: string;
}

const schema = new Schema<UserInterface>({
	id: {type: String, unique: true, default: uuid},
	googleId: {type: String, required: true, unique: true},
	admin: {type: Boolean, default: false},
	name: {type: String, required: true},
	email: {type: String, required: true}
});

const User = model<UserInterface>("User", schema);

export default User;