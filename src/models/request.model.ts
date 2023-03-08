import {model, Schema, ObjectId} from "mongoose";
import {v4 as uuid} from "uuid";

// If this is updated here, it MUST be updated on the frontend as well
export interface RequestInterface {
	_id?: ObjectId;
	id: string;
	userId: string;
	timestamp: Date;
	note: string;
	completed: boolean;
}

const schema = new Schema<RequestInterface>({
	id: {type: String, unique: true, default: uuid},
	userId: String,
	timestamp: Date,
	note: String,
	completed: {type: Boolean, default: false}
});

const request = model<RequestInterface>("Request", schema);

export default request;