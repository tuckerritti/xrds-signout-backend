import {model, Schema, ObjectId} from "mongoose";
import {v4 as uuid} from "uuid";

// If this is updated here, it MUST be updated on the frontend as well
export interface SignOutInterface {
	_id?: ObjectId;
	id: string;
	userId: string;
	adminId: string;
	timestampOut: Date;
	timestampIn?: Date;
	note: string;
}

const schema = new Schema<SignOutInterface>({
	id: {type: String, unique: true, default: uuid},
	userId: {type: String, required: true},
	adminId: {type: String, required: true},
	timestampOut: {type: Date, required: true},
	timestampIn: Date,
	note: {type: String, default: ""}
});

const SignOut = model<SignOutInterface>("Signout", schema);

export default SignOut;