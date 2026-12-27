import mongoose, { Schema, Document, Model, Types } from "mongoose";

/* One row per person per session. The unique pair makes a double scan harmless. */
export interface IChuvaduAttendance extends Document {
  registrationId: Types.ObjectId;
  session: number;
  markedAt: Date;
}

const AttendanceSchema: Schema<IChuvaduAttendance> = new Schema({
  registrationId: { type: Schema.Types.ObjectId, ref: "ChuvaduRegistration", required: true },
  session: { type: Number, required: true },
  markedAt: { type: Date, default: Date.now },
});
AttendanceSchema.index({ registrationId: 1, session: 1 }, { unique: true });
AttendanceSchema.index({ session: 1 });

const ChuvaduAttendance: Model<IChuvaduAttendance> =
  mongoose.models.ChuvaduAttendance || mongoose.model<IChuvaduAttendance>("ChuvaduAttendance", AttendanceSchema);

export default ChuvaduAttendance;
