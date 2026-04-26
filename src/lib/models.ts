import mongoose, { Schema, Document } from "mongoose";

// User
export interface IUser extends Document {
  nullifier_hash?: string;
  display_name: string;
  email?: string;
  image?: string;
  personality: {
    archetype: string;
    humor: string;
    motivation_style: string;
    failure_response: string;
    energy: string;
  };
  lingo: {
    sample_texts: string[];
    slang_dictionary: Record<string, number>;
    sentence_starters: string[];
    punctuation_style: string;
    emoji_set: string[];
    tone_summary: string;
  };
  work_style: {
    sprint_preference: string;
    checkin_frequency: string;
    distraction_response: string;
    break_style: string;
  };
  onboarded: boolean;
  created_at: Date;
}

const UserSchema = new Schema<IUser>({
  nullifier_hash: { type: String },
  display_name: { type: String, required: true },
  email: { type: String, unique: true, sparse: true },
  image: String,
  personality: {
    archetype: { type: String, default: "hype" },
    humor: { type: String, default: "sarcastic" },
    motivation_style: { type: String, default: "tough_love" },
    failure_response: { type: String, default: "roast" },
    energy: { type: String, default: "chaotic" },
  },
  lingo: {
    sample_texts: [String],
    slang_dictionary: { type: Map, of: Number, default: {} },
    sentence_starters: [String],
    punctuation_style: { type: String, default: "casual" },
    emoji_set: [String],
    tone_summary: { type: String, default: "" },
  },
  work_style: {
    sprint_preference: { type: String, default: "medium" },
    checkin_frequency: { type: String, default: "normal" },
    distraction_response: { type: String, default: "aggressive" },
    break_style: { type: String, default: "enforced" },
  },
  onboarded: { type: Boolean, default: false },
  created_at: { type: Date, default: Date.now },
});

// Voice Profile
export interface IVoiceProfile extends Document {
  user_id: string;
  raw_utterances: { text: string; timestamp: Date; context: string }[];
  slang_dictionary: Record<string, number>;
  sentence_starters: string[];
  punctuation_style: string;
  emoji_set: string[];
  tone_summary: string;
  updated_at: Date;
}

const VoiceProfileSchema = new Schema<IVoiceProfile>({
  user_id: { type: String, required: true, unique: true },
  raw_utterances: [{ text: String, timestamp: Date, context: String }],
  slang_dictionary: { type: Map, of: Number, default: {} },
  sentence_starters: [String],
  punctuation_style: { type: String, default: "casual" },
  emoji_set: [String],
  tone_summary: { type: String, default: "" },
  updated_at: { type: Date, default: Date.now },
});

// Session
export interface ISubTask {
  text: string;
  est_min: number;
  weight_pct: number;
  is_break?: boolean;
  started_at?: Date;
  completed_at?: Date;
  status: "pending" | "active" | "done" | "skipped";
}

export interface ISession extends Document {
  user_id: string;
  agent_id?: string;
  goal_text: string;
  goal_category: string;
  sub_tasks: ISubTask[];
  started_at: Date;
  ended_at?: Date;
  total_min: number;
  completion_rate: number;
  voice_inputs: { text: string; timestamp: Date }[];
}

const SessionSchema = new Schema<ISession>({
  user_id: { type: String, required: true },
  agent_id: { type: String },
  goal_text: { type: String, required: true },
  goal_category: { type: String, default: "general" },
  sub_tasks: [
    {
      text: String,
      est_min: Number,
      weight_pct: { type: Number, default: 0 },
      is_break: { type: Boolean, default: false },
      started_at: Date,
      completed_at: Date,
      status: { type: String, enum: ["pending", "active", "done", "skipped"], default: "pending" },
    },
  ],
  started_at: { type: Date, default: Date.now },
  ended_at: Date,
  total_min: { type: Number, default: 0 },
  completion_rate: { type: Number, default: 0 },
  voice_inputs: [{ text: String, timestamp: Date }],
});

// Agent (AI companion persona)
export interface IAgentMemory {
  user_patterns: string[];
  session_history: { session_id: string; summary: string; date: Date }[];
  relationship_notes: string[];
}

export interface IAgent extends Document {
  user_id: string;
  name: string;
  image?: string;
  voice_id?: string;
  nullifier_hash?: string;
  verified: boolean;
  personality: {
    archetype: string;
    humor: string;
    motivation_style: string;
    failure_response: string;
    energy: string;
  };
  lingo: {
    tone_summary: string;
    slang_dictionary: Record<string, number>;
    sentence_starters: string[];
    emoji_set: string[];
    punctuation_style: string;
    positive_phrases: string[];
    negative_phrases: string[];
    sample_texts: string[];
  };
  work_style: {
    sprint_preference: string;
    checkin_frequency: string;
    distraction_response: string;
    break_style: string;
  };
  memory: IAgentMemory;
  is_default: boolean;
  created_at: Date;
  updated_at: Date;
}

const AgentSchema = new Schema<IAgent>({
  user_id: { type: String, required: true },
  name: { type: String, required: true },
  image: { type: String },
  voice_id: { type: String },
  nullifier_hash: { type: String },
  verified: { type: Boolean, default: false },
  personality: {
    archetype: { type: String, default: "hype" },
    humor: { type: String, default: "sarcastic" },
    motivation_style: { type: String, default: "tough_love" },
    failure_response: { type: String, default: "roast" },
    energy: { type: String, default: "chaotic" },
  },
  lingo: {
    tone_summary: { type: String, default: "" },
    slang_dictionary: { type: Map, of: Number, default: {} },
    sentence_starters: [String],
    emoji_set: [String],
    punctuation_style: { type: String, default: "casual" },
    positive_phrases: { type: [String], default: [] },
    negative_phrases: { type: [String], default: [] },
    sample_texts: { type: [String], default: [] },
  },
  work_style: {
    sprint_preference: { type: String, default: "medium" },
    checkin_frequency: { type: String, default: "normal" },
    distraction_response: { type: String, default: "aggressive" },
    break_style: { type: String, default: "enforced" },
  },
  memory: {
    user_patterns: { type: [String], default: [] },
    session_history: [{ session_id: String, summary: String, date: Date }],
    relationship_notes: { type: [String], default: [] },
  },
  is_default: { type: Boolean, default: false },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

// Room
export interface IRoom extends Document {
  code: string;
  host_id: string;
  members: { user_id: string; display_name: string; verified: boolean }[];
  session_id?: string;
  active: boolean;
  created_at: Date;
}

const RoomSchema = new Schema<IRoom>({
  code: { type: String, required: true, unique: true },
  host_id: { type: String, required: true },
  members: [{ user_id: String, display_name: String, verified: Boolean }],
  session_id: String,
  active: { type: Boolean, default: true },
  created_at: { type: Date, default: Date.now },
});

export const User = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
export const VoiceProfile = mongoose.models.VoiceProfile || mongoose.model<IVoiceProfile>("VoiceProfile", VoiceProfileSchema);
export const Session = mongoose.models.Session || mongoose.model<ISession>("Session", SessionSchema);
export const Agent = mongoose.models.Agent || mongoose.model<IAgent>("Agent", AgentSchema);
export const Room = mongoose.models.Room || mongoose.model<IRoom>("Room", RoomSchema);
