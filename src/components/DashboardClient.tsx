'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeftRight,
  BarChart3,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Crown,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Inbox,
  Lock,
  PauseCircle,
  PlayCircle,
  Plus,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import type { AuthenticatedUser } from '@/lib/auth';
import { CONTACT_CHANNELS, type ContactInfo } from '@/lib/constants';
import { formatINR } from '@/lib/currency';
import type { DashboardData, DashboardPostedTask } from '@/lib/dashboard';
import { AgentCard } from './AgentCard';
import { useAuth } from './AuthProvider';

export function DashboardClient({
  initialUser,
  initialData,
}: {
  initialUser: AuthenticatedUser;
  initialData: DashboardData;
}) {
  const { user: ctxUser, setUser, switchRole } = useAuth();
  const router = useRouter();
  const user = ctxUser ?? initialUser;

  const [data, setData] = useState<DashboardData>(initialData);
  const [clientTab, setClientTab] = useState<'tasks' | 'saved' | 'inquiries' | 'profile'>('tasks');
  const [devTab, setDevTab] = useState<'agents' | 'inquiries' | 'proposals' | 'analytics' | 'profile'>('agents');
  const [switching, setSwitching] = useState(false);
  const [devActionError, setDevActionError] = useState('');

  // Task editing state
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editBudget, setEditBudget] = useState('');
  const [editStatus, setEditStatus] = useState<'open' | 'in_review' | 'closed'>('open');

  // Profile / Developer settings state
  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [bio, setBio] = useState(user.bio);
  const [skillsRaw, setSkillsRaw] = useState(user.skills.join(', '));
  const [portfolioRaw, setPortfolioRaw] = useState(user.portfolioLinks.join('\n'));
  const [socialWebsite, setSocialWebsite] = useState(user.socialLinks.website ?? '');
  const [socialGithub, setSocialGithub] = useState(user.socialLinks.github ?? '');
  const [socialLinkedin, setSocialLinkedin] = useState(user.socialLinks.linkedin ?? '');
  const [socialX, setSocialX] = useState(user.socialLinks.x ?? '');
  const [availability, setAvailability] = useState<'available' | 'limited' | 'unavailable'>(
    user.availability
  );
  const [contactInfo, setContactInfo] = useState<ContactInfo>(user.contactInfo);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState('');

  const refreshDashboard = async () => {
    const res = await fetch('/api/dashboard', { cache: 'no-store' });
    if (res.ok) {
      const payload = (await res.json()) as { user: AuthenticatedUser } & DashboardData;
      setUser(payload.user);
      setData({
        postedTasks: payload.postedTasks,
        savedAgents: payload.savedAgents,
        sentInquiries: payload.sentInquiries,
        listedAgents: payload.listedAgents,
        receivedInquiries: payload.receivedInquiries,
        submittedProposals: payload.submittedProposals,
        subscription: payload.subscription,
        analytics: payload.analytics,
        payments: payload.payments,
        featuredPlacements: payload.featuredPlacements,
        paymentSettings: payload.paymentSettings,
      });
    }
  };

  const handleModeSwitch = async (target: 'client' | 'developer') => {
    if (switching || user.activeRole === target) return;
    setSwitching(true);
    await switchRole(target);
    setSwitching(false);
  };

  const startEditTask = (t: DashboardPostedTask) => {
    setEditingTaskId(t.id);
    setEditTitle(t.title);
    setEditDesc(t.description);
    setEditBudget(t.budgetRange);
    setEditStatus(t.status);
  };

  const saveTaskEdit = async (taskId: string) => {
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: editTitle,
        description: editDesc,
        budgetRange: editBudget,
        status: editStatus,
      }),
    });
    if (res.ok) {
      setEditingTaskId(null);
      await refreshDashboard();
    }
  };

  const deleteTask = async (taskId: string) => {
    const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
    if (res.ok) {
      await refreshDashboard();
    }
  };

  const updateProposalStatus = async (proposalId: string, status: string) => {
    const res = await fetch(`/api/proposals/${proposalId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await refreshDashboard();
    }
  };

  const toggleAgentStatus = async (agentId: string, currentStatus: string) => {
    setDevActionError('');
    const nextStatus = currentStatus === 'published' ? 'paused' : 'published';
    const res = await fetch(`/api/agents/${agentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await refreshDashboard();
    } else {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      setDevActionError(err.error ?? 'Could not update agent status.');
    }
  };

  const deleteAgent = async (agentId: string) => {
    const res = await fetch(`/api/agents/${agentId}`, { method: 'DELETE' });
    if (res.ok) {
      await refreshDashboard();
    }
  };

  const updateInquiryStatus = async (
    inquiryId: string,
    status: 'sent' | 'viewed' | 'replied' | 'closed'
  ) => {
    const res = await fetch(`/api/inquiries/${inquiryId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await refreshDashboard();
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSavedMsg('');
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          avatarUrl,
          bio,
          skills: skillsRaw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          portfolioLinks: portfolioRaw
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          socialLinks: {
            website: socialWebsite,
            github: socialGithub,
            linkedin: socialLinkedin,
            x: socialX,
          },
          availability,
          contactInfo,
        }),
      });
      if (res.ok) {
        const out = (await res.json()) as { user: AuthenticatedUser };
        setUser(out.user);
        setProfileSavedMsg('Profile & contact visibility saved.');
        router.refresh();
      }
    } finally {
      setProfileSaving(false);
    }
  };

  const isDev = user.activeRole === 'developer';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Top Header + Role Switcher */}
      <div className="paper-card-crisp flex flex-col justify-between gap-5 rounded-3xl bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono-label inline-block rounded-full border border-[#252525]/20 bg-[#FFE58A] px-3 py-0.5 text-[10px] font-semibold">
            {isDev ? 'DEVELOPER WORKSPACE' : 'CLIENT WORKSPACE'}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-[#252525] sm:text-3xl">
            Hey, {user.name}
          </h1>
          <p className="mt-1 text-xs text-[#252525]/65">
            Switch between Client and Developer capabilities anytime—one account, zero friction.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-[#252525]/20 bg-[#FAFAF5] p-1">
            <button
              type="button"
              disabled={switching}
              onClick={() => handleModeSwitch('client')}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                !isDev
                  ? 'border border-[#252525] bg-[#FFE58A] text-[#252525]'
                  : 'text-[#252525]/65 hover:text-[#252525]'
              }`}
            >
              Client View
            </button>
            <button
              type="button"
              disabled={switching}
              onClick={() => handleModeSwitch('developer')}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                isDev
                  ? 'border border-[#252525] bg-[#B9D9FF] text-[#252525]'
                  : 'text-[#252525]/65 hover:text-[#252525]'
              }`}
            >
              Developer View
            </button>
          </div>

          {isDev ? (
            <Link
              href="/list-agent"
              className="inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-[#252525] bg-[#C8EF79] px-4 py-2.5 text-xs font-bold text-[#252525] shadow-[2px_2px_0px_#252525]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              List New Agent
            </Link>
          ) : (
            <Link
              href="/post-task"
              className="inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-4 py-2.5 text-xs font-bold text-white shadow-[2px_2px_0px_#252525]"
            >
              <Plus className="h-3.5 w-3.5" />
              Post a Task
            </Link>
          )}
        </div>
      </div>

      {/* CLIENT DASHBOARD */}
      {!isDev ? (
        <div className="mt-8">
          <div className="flex flex-wrap gap-2 border-b border-[#252525]/12 pb-3">
            {[
              { id: 'tasks', label: `My Tasks & Proposals (${data.postedTasks.length})`, icon: Briefcase },
              { id: 'saved', label: `Saved Agents (${data.savedAgents.length})`, icon: Bookmark },
              { id: 'inquiries', label: `Sent Inquiries (${data.sentInquiries.length})`, icon: Send },
              { id: 'profile', label: 'Profile Settings', icon: User },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = clientTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setClientTab(tab.id as typeof clientTab)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition-colors ${
                    active
                      ? 'border-[#252525] bg-[#FFE58A] text-[#252525]'
                      : 'border-[#252525]/15 bg-white text-[#252525]/70 hover:text-[#252525]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-6">
            {clientTab === 'tasks' && (
              <div className="space-y-5">
                {data.postedTasks.length === 0 ? (
                  <div className="paper-card rounded-2xl bg-white p-10 text-center">
                    <p className="text-lg font-bold text-[#252525]">No posted tasks yet</p>
                    <p className="mt-1 text-sm text-[#252525]/65">
                      Post what you need done and independent AI developers will send tailored proposals.
                    </p>
                    <Link
                      href="/post-task"
                      className="mt-5 inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-5 py-2.5 text-xs font-bold text-white"
                    >
                      <Plus className="h-4 w-4" />
                      Post Your First Task
                    </Link>
                  </div>
                ) : (
                  data.postedTasks.map((task) => (
                    <div key={task.id} className="paper-card rounded-2xl bg-white p-6">
                      {editingTaskId === task.id ? (
                        <div className="space-y-3">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full rounded-xl border border-[#252525]/25 px-3 py-2 text-sm font-bold"
                          />
                          <textarea
                            rows={3}
                            value={editDesc}
                            onChange={(e) => setEditDesc(e.target.value)}
                            className="w-full rounded-xl border border-[#252525]/25 px-3 py-2 text-sm"
                          />
                          <div className="grid gap-3 sm:grid-cols-2">
                            <input
                              type="text"
                              value={editBudget}
                              onChange={(e) => setEditBudget(e.target.value)}
                              placeholder="Budget range"
                              className="rounded-xl border border-[#252525]/25 px-3 py-2 text-sm"
                            />
                            <select
                              value={editStatus}
                              onChange={(e) =>
                                setEditStatus(e.target.value as 'open' | 'in_review' | 'closed')
                              }
                              className="rounded-xl border border-[#252525]/25 bg-white px-3 py-2 text-sm"
                            >
                              <option value="open">Open</option>
                              <option value="in_review">In Review</option>
                              <option value="closed">Closed</option>
                            </select>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => saveTaskEdit(task.id)}
                              className="rounded-lg border-[1.5px] border-[#252525] bg-[#B9E7B0] px-4 py-2 text-xs font-bold"
                            >
                              Save Changes
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTaskId(null)}
                              className="rounded-lg border border-[#252525]/20 px-4 py-2 text-xs font-semibold"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono-label rounded-md border border-[#252525]/15 bg-[#FAFAF5] px-2 py-0.5 text-[10px] font-semibold">
                                  {task.category}
                                </span>
                                <span className="font-mono-label rounded-md border border-[#252525]/15 bg-[#B9E7B0]/65 px-2 py-0.5 text-[10px] font-semibold uppercase">
                                  {task.status.replace('_', ' ')}
                                </span>
                              </div>
                              <h2 className="mt-2 text-lg font-bold text-[#252525]">
                                {task.title}
                              </h2>
                              <p className="mt-1 text-sm text-[#252525]/75">{task.description}</p>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startEditTask(task)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#252525]/20 px-3 py-1.5 text-xs font-semibold hover:bg-[#FAFAF5]"
                              >
                                <Edit3 className="h-3.5 w-3.5" /> Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteTask(task.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" /> Delete
                              </button>
                            </div>
                          </div>

                          {/* Proposals Received */}
                          <div className="mt-5 border-t border-[#252525]/10 pt-4">
                            <h3 className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#252525]/65">
                              Proposals Received ({task.proposals.length})
                            </h3>
                            {task.proposals.length === 0 ? (
                              <p className="mt-2 text-xs text-[#252525]/55">
                                No proposals yet. Your task is visible to developers on Find Work.
                              </p>
                            ) : (
                              <div className="mt-3 space-y-3">
                                {task.proposals.map((prop) => (
                                  <div
                                    key={prop.id}
                                    className="rounded-xl border border-[#252525]/15 bg-[#FAFAF5] p-4"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div>
                                        <span className="text-sm font-bold text-[#252525]">
                                          {prop.developerName}
                                        </span>
                                        {prop.agentName && prop.agentSlug && (
                                          <Link
                                            href={`/agents/${prop.agentSlug}`}
                                            className="ml-2 text-xs font-semibold text-[#4788F5] hover:underline"
                                          >
                                            Agent: {prop.agentName}
                                          </Link>
                                        )}
                                      </div>

                                      <select
                                        aria-label="Proposal status"
                                        value={prop.status}
                                        onChange={(e) =>
                                          updateProposalStatus(prop.id, e.target.value)
                                        }
                                        className="rounded-lg border border-[#252525]/20 bg-white px-2.5 py-1 text-xs font-semibold"
                                      >
                                        <option value="submitted">Submitted</option>
                                        <option value="shortlisted">Shortlisted</option>
                                        <option value="contacted">Contacted</option>
                                        <option value="declined">Declined</option>
                                      </select>
                                    </div>
                                    <p className="mt-2 text-sm text-[#252525]/85">
                                      {prop.proposedSolution}
                                    </p>
                                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#252525]/70">
                                      <span>
                                        <strong>Price:</strong> {prop.proposedPrice}
                                      </span>
                                      <span>
                                        <strong>Delivery:</strong> {prop.estimatedDelivery}
                                      </span>
                                      <span>
                                        <strong>Direct contact:</strong> {prop.contactDetails}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {clientTab === 'saved' && (
              <div>
                {data.savedAgents.length === 0 ? (
                  <div className="paper-card rounded-2xl bg-white p-10 text-center">
                    <p className="text-lg font-bold text-[#252525]">No saved agents yet</p>
                    <p className="mt-1 text-sm text-[#252525]/65">
                      Bookmark agents while browsing to compare them side by side.
                    </p>
                    <Link
                      href="/agents"
                      className="mt-5 inline-block rounded-xl border-[1.5px] border-[#252525] bg-[#B9D9FF] px-5 py-2.5 text-xs font-bold"
                    >
                      Explore Agents
                    </Link>
                  </div>
                ) : (
                  <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {data.savedAgents.map((agent) => (
                      <AgentCard
                        key={agent.id}
                        agent={agent}
                        initialSaved={true}
                        onSaveToggle={() => void refreshDashboard()}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {clientTab === 'inquiries' && (
              <div className="space-y-4">
                {data.sentInquiries.length === 0 ? (
                  <div className="paper-card rounded-2xl bg-white p-10 text-center">
                    <p className="text-lg font-bold text-[#252525]">No inquiries sent yet</p>
                    <p className="mt-1 text-sm text-[#252525]/65">
                      Click “Contact Developer” on any agent to start a direct conversation.
                    </p>
                  </div>
                ) : (
                  data.sentInquiries.map((inq) => (
                    <div key={inq.id} className="paper-card rounded-2xl bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <Link
                            href={`/agents/${inq.agentSlug}`}
                            className="text-sm font-bold text-[#4788F5] hover:underline"
                          >
                            {inq.agentName}
                          </Link>
                          <span className="ml-2 text-xs text-[#252525]/65">
                            with {inq.developerName}
                          </span>
                        </div>
                        <span className="font-mono-label rounded-full border border-[#252525]/15 bg-[#FFE58A] px-2.5 py-0.5 text-[10px] font-semibold uppercase">
                          Status: {inq.status}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-bold text-[#252525]">{inq.subject}</p>
                      <p className="mt-1 text-sm text-[#252525]/80">{inq.message}</p>
                      {inq.publicDeveloperContacts.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {inq.publicDeveloperContacts.map((ch) =>
                            ch.href ? (
                              <a
                                key={ch.key}
                                href={ch.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-[#252525]/15 bg-[#FAFAF5] px-2.5 py-1 text-xs font-semibold"
                              >
                                {ch.label}: {ch.value}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              <span
                                key={ch.key}
                                className="rounded-lg border border-[#252525]/15 bg-[#FAFAF5] px-2.5 py-1 text-xs font-semibold"
                              >
                                {ch.label}: {ch.value}
                              </span>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {clientTab === 'profile' && (
              <ProfileSettingsForm
                name={name}
                setName={setName}
                avatarUrl={avatarUrl}
                setAvatarUrl={setAvatarUrl}
                bio={bio}
                setBio={setBio}
                skillsRaw={skillsRaw}
                setSkillsRaw={setSkillsRaw}
                portfolioRaw={portfolioRaw}
                setPortfolioRaw={setPortfolioRaw}
                socialWebsite={socialWebsite}
                setSocialWebsite={setSocialWebsite}
                socialGithub={socialGithub}
                setSocialGithub={setSocialGithub}
                socialLinkedin={socialLinkedin}
                setSocialLinkedin={setSocialLinkedin}
                socialX={socialX}
                setSocialX={setSocialX}
                availability={availability}
                setAvailability={setAvailability}
                contactInfo={contactInfo}
                setContactInfo={setContactInfo}
                onSubmit={saveProfile}
                saving={profileSaving}
                savedMsg={profileSavedMsg}
                isDeveloperView={false}
              />
            )}
          </div>
        </div>
      ) : (
        /* DEVELOPER DASHBOARD */
        <div className="mt-8 space-y-6">
          {/* Subscription & Allowance Overview Banner */}
          <div className="paper-card flex flex-col justify-between gap-4 rounded-2xl bg-white p-5 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`font-mono-label inline-flex items-center gap-1 rounded-full border border-[#252525]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    data.subscription.isPremium ? 'bg-[#B9D9FF]' : 'bg-[#FFE58A]'
                  }`}
                >
                  {data.subscription.isPremium && <Crown className="h-3 w-3" />}
                  {data.subscription.isPremium ? 'Premium Plan' : 'Free Plan'}
                </span>
                <span className="text-xs font-semibold text-[#252525]/75">
                  {data.subscription.publishedCount} / {data.subscription.limit} active agents published ({data.subscription.remaining} remaining)
                </span>
                {data.subscription.expiryDate && (
                  <span className="text-xs text-[#252525]/55">
                    · {data.subscription.isPremium ? 'Renews' : 'Expired'}{' '}
                    {new Date(data.subscription.expiryDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                )}
              </div>
              <div className="mt-2 h-2 w-full max-w-md overflow-hidden rounded-full border border-[#252525]/15 bg-[#FAFAF5]">
                <div
                  className="h-full bg-[#4788F5]"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (data.subscription.publishedCount /
                          Math.max(1, data.subscription.limit)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/dashboard/billing"
                className="inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-[#252525] bg-[#FFE58A] px-4 py-2 text-xs font-bold text-[#252525] shadow-[2px_2px_0px_#252525]"
              >
                <Crown className="h-3.5 w-3.5" />
                {data.subscription.isPremium
                  ? 'Plan, Billing & Promotions'
                  : `Upgrade to Premium (${formatINR(data.paymentSettings.premiumPrice)})`}
              </Link>
            </div>
          </div>

          {devActionError && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-700">
              <span>{devActionError}</span>
              <Link href="/dashboard/billing" className="font-bold underline">
                Manage Plan &amp; Billing →
              </Link>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252525]/12 pb-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'agents', label: `My Agents (${data.listedAgents.length})`, icon: Sparkles },
                { id: 'inquiries', label: `Client Inquiries (${data.receivedInquiries.length})`, icon: Inbox },
                { id: 'proposals', label: `My Proposals (${data.submittedProposals.length})`, icon: Send },
                { id: 'analytics', label: 'Analytics & Plan', icon: BarChart3 },
                { id: 'profile', label: 'Developer Profile & Contacts', icon: User },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = devTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDevTab(tab.id as typeof devTab)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition-colors ${
                      active
                        ? 'border-[#252525] bg-[#B9D9FF] text-[#252525]'
                        : 'border-[#252525]/15 bg-white text-[#252525]/70 hover:text-[#252525]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <Link
              href="/work"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4788F5] hover:underline"
            >
              Browse Available Tasks →
            </Link>
          </div>

          <div className="mt-6">
            {devTab === 'agents' && (
              <div className="space-y-4">
                {data.listedAgents.length === 0 ? (
                  <div className="paper-card rounded-2xl bg-white p-10 text-center">
                    <p className="text-lg font-bold text-[#252525]">
                      You haven&apos;t listed an AI agent yet
                    </p>
                    <p className="mt-1 text-sm text-[#252525]/65">
                      Use the 6-step portfolio builder to publish your agent or save a draft.
                    </p>
                    <Link
                      href="/list-agent"
                      className="mt-5 inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-[#252525] bg-[#C8EF79] px-5 py-2.5 text-xs font-bold"
                    >
                      <Sparkles className="h-4 w-4" />
                      List Your First Agent
                    </Link>
                  </div>
                ) : (
                  data.listedAgents.map((agent) => (
                    <div
                      key={agent.id}
                      className="paper-card flex flex-col justify-between gap-4 rounded-2xl bg-white p-5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-label rounded-md border border-[#252525]/15 bg-[#FAFAF5] px-2 py-0.5 text-[10px] font-semibold">
                            {agent.category}
                          </span>
                          <span
                            className={`font-mono-label rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              agent.status === 'published'
                                ? 'border-[#252525]/20 bg-[#B9E7B0]'
                                : agent.status === 'paused'
                                  ? 'border-[#252525]/20 bg-[#FFE58A]'
                                  : 'border-[#252525]/20 bg-[#FAFAF5]'
                            }`}
                          >
                            {agent.status}
                          </span>
                        </div>
                        <h3 className="mt-2 text-lg font-bold text-[#252525]">
                          <Link href={`/agents/${agent.slug}`} className="hover:text-[#4788F5]">
                            {agent.name}
                          </Link>
                        </h3>
                        <p className="mt-1 text-xs text-[#252525]/70">
                          {agent.shortDescription}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href="/dashboard/billing"
                          className="inline-flex items-center gap-1 rounded-lg border border-[#252525]/20 bg-[#FFE58A]/70 px-3 py-2 text-xs font-semibold hover:border-[#252525]"
                        >
                          <Sparkles className="h-3.5 w-3.5" /> Feature / Promote
                        </Link>
                        <Link
                          href={`/list-agent?edit=${agent.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#252525]/20 bg-white px-3 py-2 text-xs font-semibold hover:border-[#252525]"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleAgentStatus(agent.id, agent.status)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#252525]/20 bg-[#FAFAF5] px-3 py-2 text-xs font-semibold hover:border-[#252525]"
                        >
                          {agent.status === 'published' ? (
                            <>
                              <PauseCircle className="h-3.5 w-3.5" /> Pause
                            </>
                          ) : (
                            <>
                              <PlayCircle className="h-3.5 w-3.5" /> Publish
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAgent(agent.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {devTab === 'inquiries' && (
              <div className="space-y-4">
                {data.receivedInquiries.length === 0 ? (
                  <div className="paper-card rounded-2xl bg-white p-10 text-center">
                    <p className="text-lg font-bold text-[#252525]">No client inquiries yet</p>
                    <p className="mt-1 text-sm text-[#252525]/65">
                      When clients click “Contact Developer” or “Hire This Agent”, inquiries appear here.
                    </p>
                  </div>
                ) : (
                  data.receivedInquiries.map((inq) => (
                    <div key={inq.id} className="paper-card rounded-2xl bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="font-mono-label text-[10px] font-semibold uppercase text-[#4788F5]">
                            Inquiry for {inq.agentName}
                          </span>
                          <h3 className="mt-1 text-base font-bold text-[#252525]">
                            {inq.subject}
                          </h3>
                          <p className="text-xs text-[#252525]/65">
                            From <strong>{inq.clientName}</strong> · Reply to:{' '}
                            <span className="font-semibold text-[#252525]">
                              {inq.clientContact}
                            </span>
                          </p>
                        </div>

                        <select
                          aria-label="Inquiry status"
                          value={inq.status}
                          onChange={(e) =>
                            updateInquiryStatus(
                              inq.id,
                              e.target.value as 'sent' | 'viewed' | 'replied' | 'closed'
                            )
                          }
                          className="rounded-lg border border-[#252525]/20 bg-[#FAFAF5] px-3 py-1.5 text-xs font-bold"
                        >
                          <option value="sent">New / Sent</option>
                          <option value="viewed">Viewed</option>
                          <option value="replied">Replied</option>
                          <option value="closed">Closed</option>
                        </select>
                      </div>

                      <p className="mt-3 rounded-xl border border-[#252525]/10 bg-[#FAFAF5] p-3 text-sm text-[#252525]/85">
                        {inq.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {devTab === 'proposals' && (
              <div className="space-y-4">
                {data.submittedProposals.length === 0 ? (
                  <div className="paper-card rounded-2xl bg-white p-10 text-center">
                    <p className="text-lg font-bold text-[#252525]">No submitted proposals yet</p>
                    <p className="mt-1 text-sm text-[#252525]/65">
                      Browse open client briefs on Find Work and pitch your agent.
                    </p>
                    <Link
                      href="/work"
                      className="mt-5 inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-[#252525] bg-[#C8EF79] px-5 py-2.5 text-xs font-bold"
                    >
                      Browse Open Tasks
                    </Link>
                  </div>
                ) : (
                  data.submittedProposals.map((p) => (
                    <div key={p.id} className="paper-card rounded-2xl bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono-label text-[10px] font-semibold text-[#4788F5]">
                            {p.taskCategory}
                          </span>
                          <h3 className="text-base font-bold text-[#252525]">{p.taskTitle}</h3>
                          <p className="text-xs text-[#252525]/65">
                            Client: {p.clientName}
                            {p.agentName ? ` · Pitched Agent: ${p.agentName}` : ''}
                          </p>
                        </div>
                        <span className="font-mono-label rounded-full border border-[#252525]/15 bg-[#FFE58A] px-2.5 py-0.5 text-[10px] font-semibold uppercase">
                          {p.status}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[#252525]/80">{p.proposedSolution}</p>
                      <p className="mt-2 text-xs text-[#252525]/70">
                        Quote: <strong>{p.proposedPrice}</strong> · Delivery:{' '}
                        <strong>{p.estimatedDelivery}</strong>
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {devTab === 'analytics' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="paper-card rounded-2xl bg-white p-4">
                    <span className="text-xs text-[#252525]/60">Total Agents</span>
                    <p className="mt-1 text-2xl font-extrabold text-[#252525]">
                      {data.analytics.totalAgents}
                    </p>
                  </div>
                  <div className="paper-card rounded-2xl bg-white p-4">
                    <span className="text-xs text-[#252525]/60">Published</span>
                    <p className="mt-1 text-2xl font-extrabold text-[#252525]">
                      {data.analytics.publishedAgents}
                    </p>
                  </div>
                  <div className="paper-card rounded-2xl bg-white p-4">
                    <span className="text-xs text-[#252525]/60">Customer Inquiries</span>
                    <p className="mt-1 text-2xl font-extrabold text-[#252525]">
                      {data.analytics.totalInquiries}
                    </p>
                  </div>
                  <div className="paper-card rounded-2xl bg-white p-4">
                    <span className="text-xs text-[#252525]/60">Proposals Sent</span>
                    <p className="mt-1 text-2xl font-extrabold text-[#252525]">
                      {data.analytics.totalProposals}
                    </p>
                  </div>
                </div>

                {!data.analytics.advancedUnlocked ? (
                  <div className="paper-card-crisp rounded-2xl bg-[#FAFAF5] p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-bold text-[#252525]">
                          <Lock className="h-4 w-4 text-[#4788F5]" />
                          Advanced Analytics Locked (Premium Only)
                        </p>
                        <p className="mt-1 text-xs text-[#252525]/70">
                          Upgrade to Premium ({formatINR(data.paymentSettings.premiumPrice)} / {data.paymentSettings.subscriptionDuration} days) to unlock agent profile view tracking, inquiry conversion rate, and per-agent performance breakdown.
                        </p>
                      </div>
                      <Link
                        href="/dashboard/billing"
                        className="rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-4 py-2.5 text-xs font-bold text-white shadow-[2px_2px_0px_#252525]"
                      >
                        Upgrade to Premium
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="paper-card-crisp rounded-2xl bg-white p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="flex items-center gap-1.5 text-base font-bold text-[#252525]">
                        <Crown className="h-4 w-4 text-[#4788F5]" />
                        Advanced Analytics
                      </h3>
                      <div className="flex gap-4 text-xs font-bold">
                        <span>Total Views: {data.analytics.totalViews}</span>
                        <span>Conversion Rate: {data.analytics.conversionRatePct}%</span>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#252525]/15 text-[#252525]/60">
                            <th className="py-2 pr-3">Agent</th>
                            <th className="py-2 pr-3">Views</th>
                            <th className="py-2 pr-3">Inquiries</th>
                            <th className="py-2 pr-3">Verified Reviews</th>
                            <th className="py-2">Boost Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#252525]/10">
                          {data.analytics.perAgent.map((row) => (
                            <tr key={row.id}>
                              <td className="py-2.5 pr-3 font-bold">
                                <Link href={`/agents/${row.slug}`} className="hover:text-[#4788F5]">
                                  {row.name}
                                </Link>
                              </td>
                              <td className="py-2.5 pr-3">{row.viewsCount}</td>
                              <td className="py-2.5 pr-3">{row.inquiryCount}</td>
                              <td className="py-2.5 pr-3">{row.reviewCount}</td>
                              <td className="py-2.5">
                                {row.featured
                                  ? 'Featured'
                                  : row.promoted
                                    ? 'Promoted'
                                    : 'Standard'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {devTab === 'profile' && (
              <ProfileSettingsForm
                name={name}
                setName={setName}
                avatarUrl={avatarUrl}
                setAvatarUrl={setAvatarUrl}
                bio={bio}
                setBio={setBio}
                skillsRaw={skillsRaw}
                setSkillsRaw={setSkillsRaw}
                portfolioRaw={portfolioRaw}
                setPortfolioRaw={setPortfolioRaw}
                socialWebsite={socialWebsite}
                setSocialWebsite={setSocialWebsite}
                socialGithub={socialGithub}
                setSocialGithub={setSocialGithub}
                socialLinkedin={socialLinkedin}
                setSocialLinkedin={setSocialLinkedin}
                socialX={socialX}
                setSocialX={setSocialX}
                availability={availability}
                setAvailability={setAvailability}
                contactInfo={contactInfo}
                setContactInfo={setContactInfo}
                onSubmit={saveProfile}
                saving={profileSaving}
                savedMsg={profileSavedMsg}
                isDeveloperView={true}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ProfileSettingsForm({
  name,
  setName,
  avatarUrl,
  setAvatarUrl,
  bio,
  setBio,
  skillsRaw,
  setSkillsRaw,
  portfolioRaw,
  setPortfolioRaw,
  socialWebsite,
  setSocialWebsite,
  socialGithub,
  setSocialGithub,
  socialLinkedin,
  setSocialLinkedin,
  socialX,
  setSocialX,
  availability,
  setAvailability,
  contactInfo,
  setContactInfo,
  onSubmit,
  saving,
  savedMsg,
  isDeveloperView,
}: {
  name: string;
  setName: (v: string) => void;
  avatarUrl: string;
  setAvatarUrl: (v: string) => void;
  bio: string;
  setBio: (v: string) => void;
  skillsRaw: string;
  setSkillsRaw: (v: string) => void;
  portfolioRaw: string;
  setPortfolioRaw: (v: string) => void;
  socialWebsite: string;
  setSocialWebsite: (v: string) => void;
  socialGithub: string;
  setSocialGithub: (v: string) => void;
  socialLinkedin: string;
  setSocialLinkedin: (v: string) => void;
  socialX: string;
  setSocialX: (v: string) => void;
  availability: 'available' | 'limited' | 'unavailable';
  setAvailability: (v: 'available' | 'limited' | 'unavailable') => void;
  contactInfo: ContactInfo;
  setContactInfo: React.Dispatch<React.SetStateAction<ContactInfo>>;
  onSubmit: (e: React.FormEvent) => void;
  saving: boolean;
  savedMsg: string;
  isDeveloperView: boolean;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="paper-card-crisp space-y-6 rounded-3xl bg-white p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-[#252525]">
          {isDeveloperView ? 'Developer Profile & Public Contact Privacy' : 'Account Profile'}
        </h2>
        {savedMsg && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#B9E7B0] px-3 py-1 text-xs font-bold text-[#252525]">
            <CheckCircle2 className="h-3.5 w-3.5" /> {savedMsg}
          </span>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-bold text-[#252525]">Display name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-[#252525]/25 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#252525]">
            Profile photo URL
          </label>
          <input
            type="url"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-xl border border-[#252525]/25 px-3.5 py-2.5 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold text-[#252525]">
          Personal introduction
        </label>
        <textarea
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Tell clients what kind of agents or workflows you build..."
          className="w-full rounded-xl border border-[#252525]/25 px-3.5 py-2.5 text-sm"
        />
      </div>

      {isDeveloperView && (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#252525]">
                Skills (comma-separated)
              </label>
              <input
                type="text"
                value={skillsRaw}
                onChange={(e) => setSkillsRaw(e.target.value)}
                placeholder="TypeScript, Playwright, LangGraph, Notion API"
                className="w-full rounded-xl border border-[#252525]/25 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#252525]">
                Availability
              </label>
              <select
                value={availability}
                onChange={(e) =>
                  setAvailability(e.target.value as 'available' | 'limited' | 'unavailable')
                }
                className="w-full rounded-xl border border-[#252525]/25 bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="available">Available for new work</option>
                <option value="limited">Limited capacity</option>
                <option value="unavailable">Currently unavailable</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#252525]">
              Portfolio links (one URL per line)
            </label>
            <textarea
              rows={2}
              value={portfolioRaw}
              onChange={(e) => setPortfolioRaw(e.target.value)}
              placeholder="https://yoursite.dev"
              className="w-full rounded-xl border border-[#252525]/25 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#252525]">
                Personal Website
              </label>
              <input
                type="url"
                value={socialWebsite}
                onChange={(e) => setSocialWebsite(e.target.value)}
                placeholder="https://yoursite.dev"
                className="w-full rounded-xl border border-[#252525]/20 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#252525]">
                GitHub URL
              </label>
              <input
                type="url"
                value={socialGithub}
                onChange={(e) => setSocialGithub(e.target.value)}
                placeholder="https://github.com/you"
                className="w-full rounded-xl border border-[#252525]/20 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#252525]">
                LinkedIn URL
              </label>
              <input
                type="url"
                value={socialLinkedin}
                onChange={(e) => setSocialLinkedin(e.target.value)}
                placeholder="https://linkedin.com/in/you"
                className="w-full rounded-xl border border-[#252525]/20 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#252525]">
                X / Social URL
              </label>
              <input
                type="url"
                value={socialX}
                onChange={(e) => setSocialX(e.target.value)}
                placeholder="https://x.com/you"
                className="w-full rounded-xl border border-[#252525]/20 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {/* Contact Privacy Controls */}
          <div className="border-t border-[#252525]/12 pt-5">
            <h3 className="text-sm font-bold text-[#252525]">
              Contact Methods & Consent Controls
            </h3>
            <p className="mt-1 text-xs text-[#252525]/70">
              Only channels toggled to <strong>Public</strong> appear on your agent profiles. Channels set to Private are never exposed.
            </p>

            <div className="mt-4 space-y-2.5">
              {CONTACT_CHANNELS.map((ch) => {
                const value = contactInfo[ch.key] ?? '';
                const isPublic = contactInfo.publicVisibility[ch.key] === true;
                return (
                  <div
                    key={ch.key}
                    className="flex flex-col gap-2 rounded-xl border border-[#252525]/15 bg-[#FAFAF5] p-3 sm:flex-row sm:items-center"
                  >
                    <span className="text-xs font-bold text-[#252525] sm:w-36">
                      {ch.label}
                    </span>
                    <input
                      type="text"
                      value={value}
                      onChange={(e) =>
                        setContactInfo((prev) => ({ ...prev, [ch.key]: e.target.value }))
                      }
                      placeholder={ch.placeholder}
                      className="flex-1 rounded-lg border border-[#252525]/20 bg-white px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setContactInfo((prev) => ({
                          ...prev,
                          publicVisibility: {
                            ...prev.publicVisibility,
                            [ch.key]: !prev.publicVisibility[ch.key],
                          },
                        }))
                      }
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold sm:w-28 ${
                        isPublic
                          ? 'border-[#252525] bg-[#B9E7B0] text-[#252525]'
                          : 'border-[#252525]/20 bg-white text-[#252525]/65'
                      }`}
                    >
                      {isPublic ? (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Public
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Private
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[#252525] bg-[#4788F5] px-6 py-3 text-sm font-bold text-white shadow-[2px_2px_0px_#252525] disabled:opacity-60"
      >
        <ArrowLeftRight className="h-4 w-4" />
        {saving ? 'Saving...' : 'Save Profile'}
      </button>
    </form>
  );
}
