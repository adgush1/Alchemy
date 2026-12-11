import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Flame,
  Link2,
  Lock,
  LogOut,
  RefreshCw,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  addFriendByUsername,
  fetchDailyLeaderboard,
  fetchFriends,
  logoutAccount,
  removeFriend,
  respondFriendRequest,
  rotateInviteLink,
  updateProfileSettings,
} from '../lib/api';
import type {
  AuthUser,
  FriendsStateResponse,
  LeaderboardResponse,
} from '../types/account';

export interface FriendsModalProps {
  open: boolean;
  initialTab?: 'board' | 'friends' | 'account';
  user: AuthUser;
  dateKey: string;
  editionNumber: number;
  onClose: () => void;
  onUserUpdated: (user: AuthUser) => void;
  onSignedOut: () => void;
  onIncomingCountChange?: (count: number) => void;
}

export function FriendsModal({
  open,
  initialTab = 'board',
  user,
  dateKey,
  editionNumber,
  onClose,
  onUserUpdated,
  onSignedOut,
  onIncomingCountChange,
}: FriendsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  const [tab, setTab] = useState<'board' | 'friends' | 'account'>(initialTab);
  const [friendsData, setFriendsData] = useState<FriendsStateResponse | null>(null);
  const [boardData, setBoardData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const [addInput, setAddInput] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [rotating, setRotating] = useState(false);

  // Account settings state
  const [editDisplayName, setEditDisplayName] = useState(user.displayName);
  const [editUsername, setEditUsername] = useState(user.username);
  const [editShareAnswers, setEditShareAnswers] = useState(user.shareAnswers);
  const [savingProfile, setSavingProfile] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [friends, board] = await Promise.all([
        fetchFriends(),
        fetchDailyLeaderboard(dateKey),
      ]);
      setFriendsData(friends);
      setBoardData(board);
      onIncomingCountChange?.(friends.incomingRequests.length);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not load friends.');
    } finally {
      setLoading(false);
    }
  }, [dateKey, onIncomingCountChange]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      document.body.style.overflow = 'hidden';
      setTab(initialTab);
      setStatusMessage(null);
      setErrorMessage(null);
      setEditDisplayName(user.displayName);
      setEditUsername(user.username);
      setEditShareAnswers(user.shareAnswers);
      if (!dialog.open) {
        dialog.showModal();
      }
      void loadAll();
    } else {
      if (dialog.open) {
        dialog.close();
      }
      document.body.style.overflow = '';
      previousFocusRef.current?.focus();
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [open, initialTab, user.displayName, user.username, user.shareAnswers, loadAll]);

  const inviteCode = friendsData?.inviteCode ?? user.inviteCode;
  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?invite=${inviteCode}`
      : `https://concoctle.org/?invite=${inviteCode}`;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      setErrorMessage('Could not copy invite link.');
    }
  };

  const handleRotateInvite = async () => {
    setRotating(true);
    setErrorMessage(null);
    try {
      const nextCode = await rotateInviteLink();
      setFriendsData((prev) => (prev ? { ...prev, inviteCode: nextCode } : prev));
      onUserUpdated({ ...user, inviteCode: nextCode });
      setStatusMessage('Generated a new invite link. Your old link is now disabled.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not rotate link.');
    } finally {
      setRotating(false);
    }
  };

  const handleAddByUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addInput.trim()) return;
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const result = await addFriendByUsername(addInput);
      setAddInput('');
      if (result.status === 'accepted') {
        setStatusMessage(`You and @${result.targetUsername} are now friends!`);
      } else if (result.status === 'already_friends') {
        setStatusMessage(`You are already friends with @${result.targetUsername}.`);
      } else if (result.status === 'already_pending') {
        setStatusMessage(`Friend request to @${result.targetUsername} is already pending.`);
      } else {
        setStatusMessage(`Friend request sent to @${result.targetUsername}.`);
      }
      await loadAll();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not add friend.');
    }
  };

  const handleRespond = async (requestId: string, accept: boolean) => {
    setErrorMessage(null);
    try {
      await respondFriendRequest(requestId, accept);
      await loadAll();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not update request.');
    }
  };

  const handleRemove = async (friendId: string) => {
    setErrorMessage(null);
    try {
      await removeFriend(friendId);
      await loadAll();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not remove friend.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const updated = await updateProfileSettings({
        username: editUsername,
        displayName: editDisplayName,
        shareAnswers: editShareAnswers,
      });
      onUserUpdated(updated);
      setStatusMessage('Account settings saved.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logoutAccount();
    } finally {
      onSignedOut();
      onClose();
    }
  };

  const incomingCount = friendsData?.incomingRequests.length ?? 0;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="m-auto w-[calc(100%-24px)] max-w-[520px] overflow-visible border-0 bg-transparent p-0 text-[var(--cc-ink)] [&::backdrop]:bg-[oklch(12%_0.015_250/0.55)] [&::backdrop]:backdrop-blur-[2px]"
    >
      <div className="ui-dialog-enter flex max-h-[88dvh] flex-col overflow-hidden rounded-[20px] border border-[var(--cc-border)] bg-[var(--cc-surface)] shadow-[var(--cc-shadow-modal)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--cc-border)] px-5 py-4 sm:px-6">
          <div>
            <h2
              id={titleId}
              className="font-display text-2xl font-medium text-[var(--cc-ink)]"
            >
              Friends &amp; Account
            </h2>
            <p className="mt-0.5 font-mono-num text-xs text-[var(--cc-ink-secondary)]">
              @{user.username} · {user.displayName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close friends modal"
            className="ui-press hit-target-44 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]"
          >
            <X className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-[var(--cc-border)] px-5 py-2.5 sm:px-6">
          <div className="grid grid-cols-3 rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] p-1">
            <button
              type="button"
              onClick={() => setTab('board')}
              className={`ui-press inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-full text-xs font-semibold ${
                tab === 'board'
                  ? 'bg-[var(--cc-surface)] text-[var(--cc-ink)] shadow-xs'
                  : 'text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]'
              }`}
            >
              <Trophy className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Today</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('friends')}
              className={`ui-press relative inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-full text-xs font-semibold ${
                tab === 'friends'
                  ? 'bg-[var(--cc-surface)] text-[var(--cc-ink)] shadow-xs'
                  : 'text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]'
              }`}
            >
              <Users className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Friends</span>
              {incomingCount > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--cc-copper)] px-1 font-mono-num text-[10px] font-bold text-white">
                  {incomingCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab('account')}
              className={`ui-press inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-full text-xs font-semibold ${
                tab === 'account'
                  ? 'bg-[var(--cc-surface)] text-[var(--cc-ink)] shadow-xs'
                  : 'text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Account</span>
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          {statusMessage && (
            <p className="mb-3 rounded-[10px] bg-[var(--cc-success-bg)] px-3 py-2 text-xs font-medium text-[var(--cc-success)]">
              {statusMessage}
            </p>
          )}
          {errorMessage && (
            <p role="alert" className="mb-3 rounded-[10px] bg-[var(--cc-danger-bg)] px-3 py-2 text-xs font-medium text-[var(--cc-danger)]">
              {errorMessage}
            </p>
          )}

          {/* TAB 1: Today's Private Friends Leaderboard */}
          {tab === 'board' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-mono-num text-xs font-semibold text-[var(--cc-ink-secondary)]">
                  Edition No. {editionNumber} · Private Friend Board
                </p>
                {boardData && !boardData.viewerCompleted && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--cc-ink-secondary)]">
                    <Lock className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>Finish today to reveal scores</span>
                  </span>
                )}
              </div>

              {loading && !boardData ? (
                <p className="py-8 text-center text-xs text-[var(--cc-muted)]">
                  Loading today&apos;s board…
                </p>
              ) : boardData && boardData.entries.length > 0 ? (
                <div className="space-y-2">
                  {boardData.entries.map((entry) => (
                    <div
                      key={entry.userId}
                      className={`flex items-center justify-between gap-3 rounded-[14px] border px-3.5 py-3 ${
                        entry.isSelf
                          ? 'border-[var(--cc-copper)]/45 bg-[var(--cc-copper-soft)]/50'
                          : 'border-[var(--cc-border)] bg-[var(--cc-surface-raised)]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface)] font-mono-num text-xs font-semibold text-[var(--cc-ink)]">
                          {entry.rank ?? '–'}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-[var(--cc-ink)]">
                              {entry.displayName}
                              {entry.isSelf ? ' (You)' : ''}
                            </span>
                            {entry.currentStreak > 0 && (
                              <span className="inline-flex items-center gap-0.5 font-mono-num text-[11px] font-semibold text-[var(--cc-copper-ink)]">
                                <Flame className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                                {entry.currentStreak}
                              </span>
                            )}
                          </div>
                          <p className="font-mono-num text-[11px] text-[var(--cc-muted)]">
                            @{entry.username}
                          </p>
                          {entry.roundScores && entry.roundScores.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {entry.roundScores.map((s, idx) => (
                                <span
                                  key={idx}
                                  className="rounded-md border border-[var(--cc-border)] bg-[var(--cc-surface)] px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--cc-ink-secondary)]"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {entry.status === 'finished' ? (
                          entry.totalScore !== null ? (
                            <div className="font-mono-num">
                              <span className="text-base font-bold text-[var(--cc-ink)]">
                                {entry.totalScore}
                              </span>
                              <span className="text-xs text-[var(--cc-muted)]"> / 500</span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cc-surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--cc-ink-secondary)]">
                              <Lock className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                              <span>Finished</span>
                            </span>
                          )
                        ) : (
                          <span className="text-xs text-[var(--cc-muted)]">Not played yet</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              {friendsData && friendsData.friends.length === 0 && (
                <div className="rounded-[14px] border border-dashed border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/55 p-4 text-center">
                  <p className="text-sm font-semibold text-[var(--cc-ink)]">
                    No friends added yet
                  </p>
                  <p className="mt-1 text-xs text-[var(--cc-ink-secondary)]">
                    Share your invite link or add friends by @username to compare daily scores.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('friends')}
                    className="ui-press mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--cc-primary)] px-4 py-1.5 text-xs font-semibold text-[var(--cc-primary-ink)] hover:bg-[var(--cc-primary-hover)]"
                  >
                    <UserPlus className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>Invite Friends</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Invite Link & Friends Management */}
          {tab === 'friends' && (
            <div className="space-y-5">
              {/* Krillion-style Invite Link */}
              <div className="rounded-[14px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/75 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cc-ink)]">
                    <Link2 className="h-3.5 w-3.5 text-[var(--cc-primary)]" strokeWidth={1.75} aria-hidden="true" />
                    <span>Your Friend Invite Link</span>
                  </div>
                  <button
                    type="button"
                    disabled={rotating}
                    onClick={handleRotateInvite}
                    className="ui-press inline-flex items-center gap-1 text-[11px] font-medium text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)] disabled:opacity-50"
                  >
                    <RefreshCw className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>Reset link</span>
                  </button>
                </div>
                <p className="mt-1 text-xs text-[var(--cc-ink-secondary)]">
                  Anyone who opens this link can add you as a friend with one click.
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteUrl}
                    aria-label="Your friend invite link"
                    className="min-w-0 flex-1 rounded-[10px] border border-[var(--cc-border)] bg-[var(--cc-surface)] px-3 py-2 font-mono-num text-xs text-[var(--cc-ink)]"
                  />
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="ui-press inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-[10px] bg-[var(--cc-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--cc-primary-ink)] hover:bg-[var(--cc-primary-hover)]"
                  >
                    {copiedInvite ? (
                      <>
                        <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Add by Username */}
              <form onSubmit={handleAddByUsername} className="space-y-1.5">
                <label
                  htmlFor="add-friend-username"
                  className="block text-xs font-semibold text-[var(--cc-ink)]"
                >
                  Add by username
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="add-friend-username"
                    type="text"
                    value={addInput}
                    onChange={(e) => setAddInput(e.target.value)}
                    placeholder="@username"
                    className="min-w-0 flex-1 rounded-[10px] border border-[var(--cc-border-strong)] bg-[var(--cc-surface-raised)] px-3 py-2 text-sm text-[var(--cc-ink)] placeholder:text-[var(--cc-muted)] focus:border-[var(--cc-primary)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="ui-press inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-[10px] border border-[var(--cc-border-strong)] bg-[var(--cc-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--cc-ink)] hover:border-[var(--cc-ink)]"
                  >
                    <UserPlus className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
              </form>

              {/* Incoming Requests */}
              {friendsData && friendsData.incomingRequests.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[var(--cc-ink-secondary)]">
                    Friend Requests ({friendsData.incomingRequests.length})
                  </h3>
                  {friendsData.incomingRequests.map((req) => (
                    <div
                      key={req.requestId}
                      className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--cc-copper)]/35 bg-[var(--cc-copper-soft)]/45 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--cc-ink)]">
                          {req.displayName}
                        </p>
                        <p className="font-mono-num text-[11px] text-[var(--cc-ink-secondary)]">
                          @{req.username}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleRespond(req.requestId, true)}
                          className="ui-press rounded-full bg-[var(--cc-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--cc-primary-ink)] hover:bg-[var(--cc-primary-hover)]"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespond(req.requestId, false)}
                          className="ui-press rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface)] px-3 py-1.5 text-xs font-medium text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Friends List */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[var(--cc-ink-secondary)]">
                  Your Friends ({friendsData?.friends.length ?? 0})
                </h3>
                {friendsData && friendsData.friends.length > 0 ? (
                  friendsData.friends.map((friend) => (
                    <div
                      key={friend.id}
                      className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--cc-border)] bg-[var(--cc-surface-raised)] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-[var(--cc-ink)]">
                            {friend.displayName}
                          </span>
                          {friend.currentStreak > 0 && (
                            <span className="inline-flex items-center gap-0.5 font-mono-num text-[11px] font-semibold text-[var(--cc-copper-ink)]">
                              <Flame className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                              {friend.currentStreak}
                            </span>
                          )}
                        </div>
                        <p className="font-mono-num text-[11px] text-[var(--cc-muted)]">
                          @{friend.username}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemove(friend.id)}
                        aria-label={`Remove ${friend.displayName}`}
                        title="Remove friend"
                        className="ui-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--cc-muted)] hover:bg-[var(--cc-danger-bg)] hover:text-[var(--cc-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[var(--cc-muted)]">
                    Share your invite link above to start your leaderboard circle.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Account Settings */}
          {tab === 'account' && (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label
                  htmlFor="settings-display-name"
                  className="mb-1 block text-xs font-medium text-[var(--cc-ink-secondary)]"
                >
                  Display name
                </label>
                <input
                  id="settings-display-name"
                  type="text"
                  required
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                  className="w-full rounded-[10px] border border-[var(--cc-border-strong)] bg-[var(--cc-surface-raised)] px-3 py-2 text-sm text-[var(--cc-ink)] focus:border-[var(--cc-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-username"
                  className="mb-1 block text-xs font-medium text-[var(--cc-ink-secondary)]"
                >
                  Username
                </label>
                <input
                  id="settings-username"
                  type="text"
                  required
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  className="w-full rounded-[10px] border border-[var(--cc-border-strong)] bg-[var(--cc-surface-raised)] px-3 py-2 font-mono-num text-sm text-[var(--cc-ink)] focus:border-[var(--cc-primary)] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-[12px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/65 p-3">
                <input
                  type="checkbox"
                  checked={editShareAnswers}
                  onChange={(e) => setEditShareAnswers(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--cc-primary)]"
                />
                <span className="text-xs leading-relaxed text-[var(--cc-ink)]">
                  <strong className="block font-semibold">Share my guesses with friends</strong>
                  <span className="text-[var(--cc-ink-secondary)]">
                    Friends can see your round breakdown after they finish today&apos;s game.
                  </span>
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="ui-press inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--cc-border-strong)] bg-[var(--cc-surface)] px-4 py-2 text-xs font-semibold text-[var(--cc-ink-secondary)] hover:border-[var(--cc-danger)] hover:text-[var(--cc-danger)]"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Sign Out</span>
                </button>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="ui-press inline-flex min-h-[40px] items-center justify-center rounded-full bg-[var(--cc-primary)] px-5 py-2 text-xs font-semibold text-[var(--cc-primary-ink)] hover:bg-[var(--cc-primary-hover)] disabled:opacity-50"
                >
                  {savingProfile ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </dialog>
  );
}
