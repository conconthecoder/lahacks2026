import { v4 as uuidv4 } from "uuid";

const USER_ID_KEY = "lockin_user_id";
const USER_NAME_KEY = "lockin_user_name";

export function getUserId(): string {
  if (typeof window === "undefined") return "demo";
  let id = localStorage.getItem(USER_ID_KEY);
  if (!id) {
    id = uuidv4();
    localStorage.setItem(USER_ID_KEY, id);
  }
  return id;
}

export function getUserName(): string {
  if (typeof window === "undefined") return "anon";
  return localStorage.getItem(USER_NAME_KEY) || "anon";
}

export function setUserName(name: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(USER_NAME_KEY, name);
}
