import type {
  AuthStateResponse,
  AuthUser,
  FriendsStateResponse,
  InviterPreview,
  LeaderboardResponse,
} from '../types/account';

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-Concoct-Request': '1',
      ...(init?.headers ?? {}),
    },
  });

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const msg =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(msg);
  }

  if (data === null) {
    throw new Error('Unexpected response from server.');
  }
  return data as T;
}

export async function fetchAuthState(): Promise<AuthStateResponse> {
  try {
    return await apiJson<AuthStateResponse>('/api/auth', { method: 'GET' });
  } catch {
    return { configured: false, googleClientId: null, user: null };
  }
}

export async function registerAccount(params: {
  username: string;
  password: string;
  displayName?: string;
}): Promise<AuthUser> {
  const res = await apiJson<{ user: AuthUser }>('/api/auth?action=register', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  return res.user;
}

export async function loginAccount(params: {
  username: string;
  password: string;
}): Promise<AuthUser> {
  const res = await apiJson<{ user: AuthUser }>('/api/auth?action=login', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  return res.user;
}

export async function loginWithGoogle(credential: string): Promise<AuthUser> {
  const res = await apiJson<{ user: AuthUser }>('/api/auth?action=google', {
    method: 'POST',
    body: JSON.stringify({ credential }),
  });
  return res.user;
}

export async function logoutAccount(): Promise<void> {
  await apiJson<{ ok: boolean }>('/api/auth?action=logout', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function updateProfileSettings(params: {
  username?: string;
  displayName?: string;
  shareAnswers?: boolean;
}): Promise<AuthUser> {
  const res = await apiJson<{ user: AuthUser }>('/api/auth', {
    method: 'PATCH',
    body: JSON.stringify(params),
  });
  return res.user;
}

export async function lookupInvite(code: string): Promise<InviterPreview | null> {
  try {
    const res = await apiJson<{ inviter: InviterPreview | null }>(
      `/api/friends?invite=${encodeURIComponent(code)}`,
      { method: 'GET' },
    );
    return res.inviter;
  } catch {
    return null;
  }
}

export async function fetchFriends(): Promise<FriendsStateResponse> {
  return apiJson<FriendsStateResponse>('/api/friends', { method: 'GET' });
}

export async function addFriendByUsername(
  username: string,
): Promise<{ status: 'pending' | 'accepted' | 'already_friends' | 'already_pending'; targetUsername: string }> {
  return apiJson('/api/friends?action=add-by-username', {
    method: 'POST',
    body: JSON.stringify({ username }),
  });
}

export async function acceptInviteLink(
  inviteCode: string,
): Promise<{ status: 'accepted'; friend: { id: string; username: string; displayName: string } }> {
  return apiJson('/api/friends?action=accept-invite', {
    method: 'POST',
    body: JSON.stringify({ inviteCode }),
  });
}

export async function respondFriendRequest(requestId: string, accept: boolean): Promise<void> {
  await apiJson('/api/friends?action=respond', {
    method: 'POST',
    body: JSON.stringify({ requestId, accept }),
  });
}

export async function removeFriend(friendId: string): Promise<void> {
  await apiJson('/api/friends?action=remove', {
    method: 'POST',
    body: JSON.stringify({ friendId }),
  });
}

export async function rotateInviteLink(): Promise<string> {
  const res = await apiJson<{ inviteCode: string }>('/api/friends?action=rotate-invite', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return res.inviteCode;
}

export async function submitDailyScore(params: {
  dateKey: string;
  editionNumber: number;
  totalScore: number;
  roundScores: number[];
  roundGuesses?: number[][];
  currentStreak: number;
  bestStreak: number;
}): Promise<void> {
  await apiJson('/api/scores', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function fetchDailyLeaderboard(dateKey: string): Promise<LeaderboardResponse> {
  return apiJson<LeaderboardResponse>(
    `/api/scores?dateKey=${encodeURIComponent(dateKey)}`,
    { method: 'GET' },
  );
}
