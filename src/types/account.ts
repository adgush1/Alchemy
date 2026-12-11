export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  email: string | null;
  hasGoogle: boolean;
  inviteCode: string;
  shareAnswers: boolean;
  currentStreak: number;
  bestStreak: number;
}

export interface AuthStateResponse {
  configured: boolean;
  googleClientId: string | null;
  user: AuthUser | null;
}

export interface InviterPreview {
  username: string;
  displayName: string;
}

export interface FriendSummary {
  id: string;
  username: string;
  displayName: string;
  currentStreak: number;
  bestStreak: number;
}

export interface FriendRequestItem {
  requestId: string;
  userId: string;
  username: string;
  displayName: string;
}

export interface FriendsStateResponse {
  inviteCode: string;
  shareAnswers: boolean;
  friends: FriendSummary[];
  incomingRequests: FriendRequestItem[];
  outgoingRequests: FriendRequestItem[];
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  displayName: string;
  isSelf: boolean;
  currentStreak: number;
  status: 'finished' | 'pending';
  rank: number | null;
  totalScore: number | null;
  roundScores: number[] | null;
  roundGuesses: number[][] | null;
}

export interface LeaderboardResponse {
  dateKey: string;
  viewerCompleted: boolean;
  entries: LeaderboardEntry[];
}
