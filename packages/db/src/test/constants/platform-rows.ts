export const USER_ID = "0b6f7a52-52c6-4f6e-9a3e-0d8f3f3d1c01";

export const PLATFORM_USER = {
  id: USER_ID,
  name: "Ada",
  email: "ada@example.com",
  status: "active",
  role: "platform-admin",
  password_hash: "$argon2id$sample",
};

export const PLATFORM_SESSION = {
  id: "5d0c0b0e-6c0f-4f0e-8a57-3f1f7e0b2c02",
  user_id: USER_ID,
  secret_hash: "a".repeat(64),
};

export const PLATFORM_LINK = {
  user_id: USER_ID,
  purpose: "invitation",
  secret_hash: "a".repeat(64),
  expires_at: "tomorrow",
};
