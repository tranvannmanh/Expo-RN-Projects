export interface GoogleUserProfile {
  id: string;
  name: string;
  email: string;
  picture: string;
}

export interface AuthSessionData {
  user: GoogleUserProfile;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
}
